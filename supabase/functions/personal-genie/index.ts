/**
 * Personal Genie — authenticated private chat for signed-in clients.
 *
 * Mirrors ask-the-genie's serve/import/extension conventions. Handles its own
 * auth (Bearer JWT + aal claim), scopes every read to the caller via an
 * anon-key client (RLS), and uses a service-role client for exactly three
 * writes: assistant-row INSERTs and conversation status/escalation_reason
 * UPDATEs — only after ownership was verified through the user client.
 *
 * No supabase/config.toml. Env: SUPABASE_URL, SUPABASE_ANON_KEY,
 * SUPABASE_SERVICE_ROLE_KEY, ALLOWED_ORIGINS (or PERSONAL_GENIE_ALLOWED_ORIGINS),
 * PERSONAL_GENIE_GEMINI_API_KEY (falls back to GEMINI_API_KEY, then GOOGLE_API_KEY),
 * GEMINI_MODEL (optional).
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { buildPersonalSystemPrompt, type PersonalGenieContext } from "../_shared/genie/personal/prompt.ts";
import { matchesEscalationIntent } from "../_shared/genie/personal/escalation.ts";
import { parseReply, PERSONAL_REPLY_SCHEMA } from "../_shared/genie/personal/reply.ts";

// ─── Tunables ────────────────────────────────────────────────────────────────
const MAX_MESSAGE_LENGTH = 1000;
const TITLE_MAX_LENGTH = 60;
const HISTORY_MESSAGE_COUNT = 10;
const HISTORY_MESSAGE_CAP = 2000;
const REPLY_MAX_LENGTH = 4000;
const RATE_LIMIT_10_MIN = 20;
const RATE_LIMIT_10_MIN_MS = 10 * 60 * 1000;
const RATE_LIMIT_24H = 200;
const RATE_LIMIT_24H_MS = 24 * 60 * 60 * 1000;
const RATE_LIMIT_RETRY_SECONDS_10_MIN = 60;
const RATE_LIMIT_RETRY_SECONDS_24H = 900;
const GEMINI_TIMEOUT_MS = 25_000;
const GEMINI_TEMPERATURE = 0.3;
// gemini-3.7-flash is a thinking model; thinking tokens count toward
// maxOutputTokens, so a tight budget can be consumed before any reply text is
// written. 4096 leaves plenty of room above the 4000-char reply cap.
const GEMINI_MAX_OUTPUT_TOKENS = 4096;
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_GEMINI_MODEL = "gemini-3.7-flash";

// ─── Escalation acknowledgement (fixed strings; no response-time promises) ───
const ESCALATED_NOTICE_EN =
  "The Care Team has been notified about your case and will follow up with you. " +
  "If you prefer, you can also request a callback from your dashboard.";
const ESCALATED_NOTICE_ES =
  "Nuestro equipo de atención ya fue notificado sobre su caso y se comunicará con usted. " +
  "Si lo prefiere, también puede solicitar un callback desde su panel.";

// ─── Error codes → statuses and friendly client-facing messages ──────────────
const ERROR_HTTP_STATUS: Record<string, number> = {
  method_not_allowed: 405,
  unauthenticated: 401,
  mfa_required: 403,
  no_access: 403,
  invalid_request: 400,
  message_too_long: 400,
  conversation_not_found: 404,
  conversation_closed: 409,
  rate_limited: 429,
  ai_unavailable: 502,
  server_error: 500,
};

const ERROR_MESSAGES: Record<string, string> = {
  method_not_allowed: "That request method isn't supported.",
  unauthenticated: "Please sign in to continue.",
  mfa_required: "Two-step verification is required. Please complete it in your account settings.",
  no_access: "We couldn't find your client profile. Please contact support.",
  invalid_request: "That request isn't valid. Please try again.",
  message_too_long: "That message is too long. Please keep it to 1000 characters or fewer.",
  conversation_not_found: "That conversation couldn't be found.",
  conversation_closed: "This conversation has been closed. Please start a new one.",
  rate_limited: "You're sending messages too quickly. Please wait a moment and try again.",
  ai_unavailable: "I couldn't reach the assistant service just now. Please try again in a moment.",
  server_error: "Something went wrong on our side. Please try again.",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class ProviderError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

// ─── CORS: one helper for preflight AND real responses ───────────────────────
function allowedOrigin(req: Request): string | null {
  const env =
    Deno.env.get("PERSONAL_GENIE_ALLOWED_ORIGINS") ||
    Deno.env.get("ALLOWED_ORIGINS");                        // personal first, shared fallback
  if (!env) return null;                                    // unchanged closed default
  const origins = env.split(",").map((o) => o.trim()).filter(Boolean);
  const origin = req.headers.get("origin") ?? "";
  if (!origin || !origins.includes(origin)) return null;
  return origin;
}

function corsHeaders(req: Request): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "OPTIONS, POST",
    "Vary": "Origin",
  };
  const origin = allowedOrigin(req);
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function json(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}

function errorJson(code: string) {
  return { error: { code, message: ERROR_MESSAGES[code] ?? "Something went wrong." } };
}

// ─── JWT helper (base64url decode of the payload) ────────────────────────────
function jwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const segment = parts[1];
    const padded = segment + "=".repeat((4 - (segment.length % 4)) % 4);
    const json = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
    const value: unknown = JSON.parse(json);
    return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  } catch (_err) {
    return null;
  }
}

// ─── Gemini history shaping (mirrors ask-the-genie's toGeminiContents) ───────
interface HistoryMessage {
  role: "user" | "assistant";
  content: string;
}

interface GeminiContent {
  role: "user" | "model";
  parts: { text: string }[];
}

function toGeminiContents(messages: HistoryMessage[]): GeminiContent[] {
  const contents: GeminiContent[] = [];
  for (const message of messages) {
    const role: GeminiContent["role"] = message.role === "assistant" ? "model" : "user";
    const last = contents[contents.length - 1];
    if (last && last.role === role) {
      last.parts.push({ text: message.content });
    } else {
      contents.push({ role, parts: [{ text: message.content }] });
    }
  }
  return contents;
}

interface GeminiReplyResult {
  reply: string;
  finishReason: string | null;
}

/** Gemini structured-output call. No Groq, no _shared/ai/provider.ts. */
async function callGemini(systemPrompt: string, history: HistoryMessage[]): Promise<GeminiReplyResult> {
  const apiKey =
    Deno.env.get("PERSONAL_GENIE_GEMINI_API_KEY") ??
    Deno.env.get("GEMINI_API_KEY") ??
    Deno.env.get("GOOGLE_API_KEY");
  if (!apiKey) throw new ProviderError("missing_key");

  const model = Deno.env.get("GEMINI_MODEL") ?? DEFAULT_GEMINI_MODEL;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const res = await fetch(`${GEMINI_API_BASE}/${model}:generateContent`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: toGeminiContents(history),
        generationConfig: {
          temperature: GEMINI_TEMPERATURE,
          maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
          responseMimeType: "application/json",
          responseSchema: PERSONAL_REPLY_SCHEMA,
          // Thinking level "low": a thinking model's internal tokens otherwise
          // compete with the reply for maxOutputTokens. "minimal" errors on
          // gemini-3.7-flash, so it is deliberately never used.
          thinkingConfig: { thinkingLevel: "low" },
        },
      }),
    });

    if (!res.ok) throw new ProviderError(`http_${res.status}`);

    const data = await res.json();
    if (data?.promptFeedback?.blockReason) throw new ProviderError("blocked");

    const finishReason: string | null = data?.candidates?.[0]?.finishReason ?? null;
    if (finishReason !== null && finishReason !== "STOP") throw new ProviderError(`finish_${finishReason}`);

    const parts: unknown = data?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts)) throw new ProviderError("empty_reply");
    const reply = parts
      .map((part) =>
        typeof (part as { text?: unknown }).text === "string" ? (part as { text: string }).text : ""
      )
      .join("")
      .trim();
    if (!reply) throw new ProviderError("empty_reply");

    return { reply, finishReason };
  } catch (err) {
    if (err instanceof ProviderError) throw err;
    if ((err as Error)?.name === "AbortError") throw new ProviderError("timeout");
    throw new ProviderError("upstream_error");
  } finally {
    clearTimeout(timer);
  }
}

// ─── Request handler ─────────────────────────────────────────────────────────
serve(async (req) => {
  const startedAt = Date.now();
  const headers = corsHeaders(req);
  const trace: Record<string, unknown> = { event: "request" };

  const finish = (
    status: number,
    body: unknown,
    add: Record<string, unknown> = {},
    extraHeaders: Record<string, string> = {},
  ): Response => {
    trace["http_status"] = status;
    Object.assign(trace, add);
    trace["duration_ms"] = Date.now() - startedAt;
    console.log(JSON.stringify(trace));
    return json(body, status, { ...headers, ...extraHeaders });
  };

  if (req.method === "OPTIONS") {
    trace["http_status"] = 204;
    trace["duration_ms"] = Date.now() - startedAt;
    console.log(JSON.stringify(trace));
    return new Response(null, { status: 204, headers });
  }
  if (req.method !== "POST") {
    return finish(ERROR_HTTP_STATUS.method_not_allowed, errorJson("method_not_allowed"), {
      error_code: "method_not_allowed",
    });
  }

  try {
    // 2. Bearer token required.
    const authorization = req.headers.get("authorization") ?? "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice("Bearer ".length).trim() : "";
    if (!token) {
      return finish(ERROR_HTTP_STATUS.unauthenticated, errorJson("unauthenticated"), { error_code: "unauthenticated" });
    }

    // 3. User-scoped client: every read goes through this and RLS. No writes yet.
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !supabaseAnonKey || !serviceKey) {
      return finish(ERROR_HTTP_STATUS.server_error, errorJson("server_error"), { error_code: "server_error" });
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData?.user) {
      return finish(ERROR_HTTP_STATUS.unauthenticated, errorJson("unauthenticated"), { error_code: "unauthenticated" });
    }

    const claims = jwtPayload(token);
    if (!claims || claims.aal !== "aal2") {
      return finish(ERROR_HTTP_STATUS.mfa_required, errorJson("mfa_required"), { error_code: "mfa_required" });
    }

    // 4. Body validation.
    let body: { message?: unknown; conversation_id?: unknown };
    try {
      body = await req.json();
    } catch (_err) {
      return finish(ERROR_HTTP_STATUS.invalid_request, errorJson("invalid_request"), { error_code: "invalid_request" });
    }
    if (typeof body.message !== "string") {
      return finish(ERROR_HTTP_STATUS.invalid_request, errorJson("invalid_request"), { error_code: "invalid_request" });
    }
    const message = body.message.trim();
    if (message.length === 0) {
      return finish(ERROR_HTTP_STATUS.invalid_request, errorJson("invalid_request"), { error_code: "invalid_request" });
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      return finish(ERROR_HTTP_STATUS.message_too_long, errorJson("message_too_long"), {
        error_code: "message_too_long",
      });
    }
    let providedConversationId: string | null = null;
    if (body.conversation_id !== null && body.conversation_id !== undefined) {
      if (typeof body.conversation_id !== "string" || !UUID_RE.test(body.conversation_id)) {
        return finish(ERROR_HTTP_STATUS.invalid_request, errorJson("invalid_request"), { error_code: "invalid_request" });
      }
      providedConversationId = body.conversation_id;
    }

    // 5. Context BEFORE any write.
    const { data: contextData, error: contextError } = await userClient.rpc("get_genie_context");
    if (
      contextError ||
      contextData === null ||
      typeof contextData !== "object" ||
      !Array.isArray((contextData as PersonalGenieContext).matters)
    ) {
      return finish(ERROR_HTTP_STATUS.no_access, errorJson("no_access"), { error_code: "no_access" });
    }
    const context = contextData as PersonalGenieContext;
    const language = context.language === "es" ? "es" : "en";

    // 6. Rate limit via the user client (RLS scopes the count to the caller).
    const window10mStart = new Date(Date.now() - RATE_LIMIT_10_MIN_MS).toISOString();
    const window24hStart = new Date(Date.now() - RATE_LIMIT_24H_MS).toISOString();
    const count10m = await userClient
      .from("genie_messages")
      .select("id", { count: "exact", head: true })
      .eq("role", "user")
      .gte("created_at", window10mStart);
    const count24h = await userClient
      .from("genie_messages")
      .select("id", { count: "exact", head: true })
      .eq("role", "user")
      .gte("created_at", window24hStart);
    if (count10m.error || count24h.error) {
      return finish(ERROR_HTTP_STATUS.server_error, errorJson("server_error"), { error_code: "server_error" });
    }
    if ((count10m.count ?? 0) >= RATE_LIMIT_10_MIN) {
      return finish(
        ERROR_HTTP_STATUS.rate_limited,
        errorJson("rate_limited"),
        { error_code: "rate_limited" },
        { "Retry-After": String(RATE_LIMIT_RETRY_SECONDS_10_MIN) },
      );
    }
    if ((count24h.count ?? 0) >= RATE_LIMIT_24H) {
      return finish(
        ERROR_HTTP_STATUS.rate_limited,
        errorJson("rate_limited"),
        { error_code: "rate_limited" },
        { "Retry-After": String(RATE_LIMIT_RETRY_SECONDS_24H) },
      );
    }

    // 7. Resolve the conversation.
    let conversationId: string;
    let conversationStatus: string | null = null;
    if (providedConversationId) {
      const { data: existing, error: selectError } = await userClient
        .from("genie_conversations")
        .select("id, status")
        .eq("id", providedConversationId)
        .maybeSingle();
      if (selectError || !existing) {
        return finish(ERROR_HTTP_STATUS.conversation_not_found, errorJson("conversation_not_found"), {
          error_code: "conversation_not_found",
        });
      }
      if (existing.status === "closed") {
        return finish(ERROR_HTTP_STATUS.conversation_closed, errorJson("conversation_closed"), {
          error_code: "conversation_closed",
        });
      }
      conversationId = existing.id;
      conversationStatus = existing.status;
    } else {
      // Never accept matter_id from the request. Derive it server-side.
      let matterId: string | null = null;
      const { data: matters, error: mattersError } = await userClient
        .from("matters")
        .select("id")
        .limit(2);
      if (mattersError) {
        return finish(ERROR_HTTP_STATUS.server_error, errorJson("server_error"), { error_code: "server_error" });
      }
      if (matters && matters.length === 1) matterId = matters[0].id;

      const title = message.split(/\s+/).join(" ").slice(0, TITLE_MAX_LENGTH);
      const { data: created, error: createError } = await userClient
        .from("genie_conversations")
        .insert({ client_id: userData.user.id, title, language, matter_id: matterId })
        .select("id, status")
        .single();
      if (createError || !created) {
        return finish(ERROR_HTTP_STATUS.server_error, errorJson("server_error"), { error_code: "server_error" });
      }
      conversationId = created.id;
      conversationStatus = created.status;
    }
    trace["conversation_id"] = conversationId;

    // 8. Save the user message.
    const { error: insertUserError } = await userClient
      .from("genie_messages")
      .insert({ conversation_id: conversationId, role: "user", content: message });
    if (insertUserError) {
      return finish(ERROR_HTTP_STATUS.server_error, { ...errorJson("server_error"), conversation_id: conversationId }, { error_code: "server_error" });
    }

    // 9. Already-escalated conversation: fixed acknowledgement, no model call.
    if (conversationStatus === "escalated") {
      const ack = language === "es" ? ESCALATED_NOTICE_ES : ESCALATED_NOTICE_EN;
      const serviceClient = createClient(supabaseUrl, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { error: insertAckError } = await serviceClient
        .from("genie_messages")
        .insert({ conversation_id: conversationId, role: "assistant", content: ack });
      if (insertAckError) {
        return finish(ERROR_HTTP_STATUS.server_error, { ...errorJson("server_error"), conversation_id: conversationId }, { error_code: "server_error" });
      }
      return finish(200, { conversation_id: conversationId, reply: ack, escalated: true }, {
        escalated: true,
        escalation_source: "already_escalated",
      });
    }

    // 10. Escalation phrase check. No model call.
    if (matchesEscalationIntent(message)) {
      const serviceClient = createClient(supabaseUrl, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { error: updateError } = await serviceClient
        .from("genie_conversations")
        .update({ status: "escalated", escalation_reason: "user_requested_human" })
        .eq("id", conversationId)
        .eq("status", "open");
      if (updateError) {
        return finish(ERROR_HTTP_STATUS.server_error, { ...errorJson("server_error"), conversation_id: conversationId }, { error_code: "server_error" });
      }
      const ack = language === "es" ? ESCALATED_NOTICE_ES : ESCALATED_NOTICE_EN;
      const { error: insertAckError } = await serviceClient
        .from("genie_messages")
        .insert({ conversation_id: conversationId, role: "assistant", content: ack });
      if (insertAckError) {
        return finish(ERROR_HTTP_STATUS.server_error, { ...errorJson("server_error"), conversation_id: conversationId }, { error_code: "server_error" });
      }
      return finish(200, { conversation_id: conversationId, reply: ack, escalated: true }, {
        escalated: true,
        escalation_source: "user_requested_human",
      });
    }

    // 11. History (newest first, then reversed to oldest-first). Includes the
    //     message just saved, so it is not appended again.
    const { data: historyRows, error: historyError } = await userClient
      .from("genie_messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(HISTORY_MESSAGE_COUNT);
    if (historyError) {
      return finish(ERROR_HTTP_STATUS.server_error, { ...errorJson("server_error"), conversation_id: conversationId }, { error_code: "server_error" });
    }
    const history: HistoryMessage[] = (historyRows ?? [])
      .slice()
      .reverse()
      .map((row: { role: string; content: unknown }) => ({
        role: row.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: typeof row.content === "string" ? row.content.slice(0, HISTORY_MESSAGE_CAP) : "",
      }));
    trace["history_count"] = history.length;

    // 12. Build the prompt. A null latest_stage already reads as "Genie
    //     Welcome" (order received) in the DATA block — never "no stage".
    const systemPrompt = buildPersonalSystemPrompt(context, new Date());

    // 13-14. Gemini structured call.
    let gemini: GeminiReplyResult;
    try {
      gemini = await callGemini(systemPrompt, history);
    } catch (err) {
      const code = err instanceof ProviderError ? err.code : "unknown";
      trace["error_name"] = err instanceof Error ? err.name : typeof err;
      trace["provider_code"] = code;
      trace["error_code"] = "ai_unavailable";
      return finish(ERROR_HTTP_STATUS.ai_unavailable, { ...errorJson("ai_unavailable"), conversation_id: conversationId }, {
        error_code: "ai_unavailable",
      });
    }
    trace["finish_reason"] = gemini.finishReason;

    const parsed = parseReply(gemini.reply);
    const fellBack = parsed.reply === gemini.reply;
    const looksBrokenJson =
      gemini.reply.startsWith("{") || gemini.reply.startsWith("[") || gemini.reply.includes('"reply"');
    if (fellBack && looksBrokenJson) {
      trace["error_code"] = "ai_unavailable";
      return finish(ERROR_HTTP_STATUS.ai_unavailable, { ...errorJson("ai_unavailable"), conversation_id: conversationId }, {
        error_code: "ai_unavailable",
      });
    }

    // 15. Validate + cap the reply, save the assistant row via service role.
    let reply = parsed.reply;
    if (typeof reply !== "string" || reply.trim().length === 0) {
      trace["error_code"] = "ai_unavailable";
      return finish(ERROR_HTTP_STATUS.ai_unavailable, { ...errorJson("ai_unavailable"), conversation_id: conversationId }, {
        error_code: "ai_unavailable",
      });
    }
    reply = reply.trim().slice(0, REPLY_MAX_LENGTH);

    const serviceClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: insertAssistantError } = await serviceClient
      .from("genie_messages")
      .insert({ conversation_id: conversationId, role: "assistant", content: reply });
    if (insertAssistantError) {
      return finish(ERROR_HTTP_STATUS.server_error, { ...errorJson("server_error"), conversation_id: conversationId }, { error_code: "server_error" });
    }

    // 16. Model-flagged escalation.
    if (parsed.escalate === true) {
      const { error: updateEscalatedError } = await serviceClient
        .from("genie_conversations")
        .update({ status: "escalated", escalation_reason: "model_flagged" })
        .eq("id", conversationId)
        .eq("status", "open");
      if (updateEscalatedError) {
        return finish(ERROR_HTTP_STATUS.server_error, { ...errorJson("server_error"), conversation_id: conversationId }, { error_code: "server_error" });
      }
      return finish(200, { conversation_id: conversationId, reply, escalated: true }, {
        escalated: true,
        escalation_source: "model_flagged",
      });
    }

    // 17. Normal reply.
    return finish(200, { conversation_id: conversationId, reply, escalated: false }, { escalated: false });
  } catch (err) {
    const name = err instanceof Error ? err.name : typeof err;
    trace["error_code"] = "server_error";
    trace["error_name"] = name;
    return finish(ERROR_HTTP_STATUS.server_error, errorJson("server_error"), { error_code: "server_error" });
  }
});
