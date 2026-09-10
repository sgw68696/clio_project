import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { buildSystemPrompt } from "../_shared/genie/prompt.ts";

const MAX_HISTORY_MESSAGES = 10;
const MAX_MESSAGE_LENGTH = 1000;
const RATE_LIMIT_REQUESTS = 20;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const UPSTREAM_TIMEOUT_MS = 30_000;
const GEMINI_MAX_ATTEMPTS = 3;
const NON_RETRYABLE_ERRORS = new Set(["missing_key", "blocked", "empty_reply", "gemini_400", "gemini_404"]);

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function getAllowedOrigin(req: Request): string {
  const allowed = Deno.env.get("ALLOWED_ORIGINS");
  if (!allowed) return "*";
  const origins = allowed.split(",").map((o) => o.trim()).filter(Boolean);
  const origin = req.headers.get("origin") ?? "";
  return origins.includes(origin) ? origin : origins[0] ?? "*";
}

function json(body: unknown, status: number, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...extraHeaders, "Content-Type": "application/json" },
  });
}

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

function validateMessages(raw: unknown): IncomingMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const messages: IncomingMessage[] = [];
  for (const item of raw.slice(-MAX_HISTORY_MESSAGES)) {
    if (
      !item ||
      typeof item !== "object" ||
      ((item as { role?: unknown }).role !== "user" && (item as { role?: unknown }).role !== "assistant") ||
      typeof (item as { content?: unknown }).content !== "string"
    ) {
      return null;
    }
    const role = (item as { role: "user" | "assistant" }).role;
    const content = (item as { content: string }).content.slice(0, MAX_MESSAGE_LENGTH);
    if (content.trim().length === 0 && role === "user") return null;
    messages.push({ role, content });
  }
  if (messages[messages.length - 1]?.role !== "user") return null;
  return messages;
}

const rateBuckets = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const hits = (rateBuckets.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (hits.length >= RATE_LIMIT_REQUESTS) {
    rateBuckets.set(ip, hits);
    return true;
  }
  hits.push(now);
  rateBuckets.set(ip, hits);
  if (rateBuckets.size > 5_000) {
    for (const [key, times] of rateBuckets) {
      if (times.every((t) => now - t >= RATE_LIMIT_WINDOW_MS)) rateBuckets.delete(key);
    }
  }
  return false;
}

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_GEMINI_MODEL = "gemini-3.7-flash";

interface GeminiContent {
  role: "user" | "model";
  parts: { text: string }[];
}

function toGeminiContents(messages: IncomingMessage[]): GeminiContent[] {
  const contents: GeminiContent[] = [];
  for (const m of messages) {
    const role: GeminiContent["role"] = m.role === "assistant" ? "model" : "user";
    const last = contents[contents.length - 1];
    if (last && last.role === role) {
      last.parts.push({ text: m.content });
    } else {
      contents.push({ role, parts: [{ text: m.content }] });
    }
  }
  return contents;
}

async function attemptGemini(systemPrompt: string, messages: IncomingMessage[]): Promise<string> {
  const apiKey = Deno.env.get("GEMINI_API_KEY") ?? Deno.env.get("GOOGLE_API_KEY");
  if (!apiKey) throw new Error("missing_key");

  const model = Deno.env.get("GEMINI_MODEL") ?? DEFAULT_GEMINI_MODEL;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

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
        contents: toGeminiContents(messages),
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 1024,
        },
      }),
    });

    if (!res.ok) throw new Error(`gemini_${res.status}`);

    const data = await res.json();
    if (data?.promptFeedback?.blockReason) throw new Error("blocked");

    const parts: unknown = data?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts)) throw new Error("empty_reply");
    const reply = parts
      .map((p) => (typeof (p as { text?: unknown }).text === "string" ? (p as { text: string }).text : ""))
      .join("")
      .trim();
    if (!reply) throw new Error("empty_reply");
    return reply;
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(systemPrompt: string, messages: IncomingMessage[]): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= GEMINI_MAX_ATTEMPTS; attempt++) {
    try {
      return await attemptGemini(systemPrompt, messages);
    } catch (err) {
      lastError = err;
      const code = err instanceof Error ? err.message : "unknown";
      if (NON_RETRYABLE_ERRORS.has(code) || attempt === GEMINI_MAX_ATTEMPTS) {
        console.error(`ask-the-genie: gemini attempt ${attempt} failed: ${code}`);
        throw err;
      }
      console.warn(`ask-the-genie: gemini attempt ${attempt} failed (${code}), retrying`);
      await new Promise((r) => setTimeout(r, 250 * attempt));
    }
  }
  throw lastError;
}

const GROQ_API_BASE = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "groq/compound-mini";

async function callGroq(systemPrompt: string, messages: IncomingMessage[]): Promise<string> {
  const apiKey = Deno.env.get("GROQ_API_KEY");
  if (!apiKey) throw new Error("missing_key");

  const model = Deno.env.get("GROQ_MODEL") ?? DEFAULT_GROQ_MODEL;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const res = await fetch(GROQ_API_BASE, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        temperature: 0.3,
        max_tokens: 900,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error(`ask-the-genie: groq ${res.status}: ${errBody.slice(0, 250)}`);
      throw new Error(`groq_${res.status}`);
    }

    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || reply.trim().length === 0) throw new Error("empty_reply");
    return reply.trim();
  } finally {
    clearTimeout(timer);
  }
}

async function callLLM(systemPrompt: string, messages: IncomingMessage[]): Promise<string> {
  if (Deno.env.get("GROQ_API_KEY")) {
    try {
      return await callGroq(systemPrompt, messages);
    } catch (err) {
      const code = err instanceof Error ? err.message : "unknown";
      console.error(`ask-the-genie: groq failed, falling back to gemini: ${code}`);
      // If Groq hit rate limit, wait before Gemini gets the same large prompt
      if (code.startsWith("groq_429")) {
        console.warn("ask-the-genie: waiting 5s after groq 429 before gemini fallback");
        await new Promise((r) => setTimeout(r, 5_000));
      }
    }
  }
  return callGemini(systemPrompt, messages);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const origin = getAllowedOrigin(req);
  const headers = { ...corsHeaders, "Access-Control-Allow-Origin": origin };
  try {
    if (req.method !== "POST") {
      return json({ error: "Method not allowed" }, 405, headers);
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      req.headers.get("cf-connecting-ip") ??
      "unknown";
    if (isRateLimited(ip)) {
      return json(
        { error: "You're chatting up a storm! Please wait a few minutes and try again." },
        429,
        headers
      );
    }

    let body: { messages?: unknown };
    try {
      body = await req.json();
    } catch {
      return json({ error: "Invalid JSON body" }, 400, headers);
    }

    const messages = validateMessages(body.messages);
    if (!messages) {
      return json({ error: "Invalid messages format" }, 400, headers);
    }

    const userQuery = messages[messages.length - 1]?.content ?? "";
    const systemPrompt = buildSystemPrompt(new Date(), userQuery);
    const reply = await callLLM(systemPrompt, messages);

    return json({ reply }, 200, headers);
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "missing_key") {
      console.error("ask-the-genie: GEMINI_API_KEY not configured");
    } else {
      console.error(`ask-the-genie error: ${message || "unknown"}`);
    }
    return json(
      {
        reply:
          "Sorry — something went wrong on my end. Please try again in a moment, or reach us at /contact-us.",
      },
      200,
      headers
    );
  }
});
