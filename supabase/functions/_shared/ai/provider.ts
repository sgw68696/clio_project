// AI Provider Abstraction Layer
// Switch providers by changing AI_PROVIDER env var — no code changes needed.
//
// Supported providers:
//   AI_PROVIDER=gemini  (default, reads GEMINI_API_KEY)
//   AI_PROVIDER=groq    (reads GROQ_API_KEY)
//   AI_PROVIDER=claude  (reads CLAUDE_API_KEY)

export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface AIProvider {
  readonly name: string;
  generate(systemPrompt: string, messages: Message[]): Promise<string>;
}

// ─── Gemini ─────────────────────────────────────────────────────────────────

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const GEMINI_DEFAULT_MODEL = "gemini-3.7-flash";
const GEMINI_MAX_ATTEMPTS = 3;
const GEMINI_TIMEOUT_MS = 30_000;
const GEMINI_NON_RETRYABLE = new Set(["missing_key", "blocked", "empty_reply", "gemini_400", "gemini_404"]);

interface GeminiContent {
  role: "user" | "model";
  parts: { text: string }[];
}

function toGeminiContents(messages: Message[]): GeminiContent[] {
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

async function attemptGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: Message[],
): Promise<string> {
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

export class GeminiProvider implements AIProvider {
  readonly name = "gemini";
  private apiKey: string;
  private model: string;

  constructor() {
    this.apiKey = Deno.env.get("GEMINI_API_KEY") ?? Deno.env.get("GOOGLE_API_KEY") ?? "";
    this.model = Deno.env.get("GEMINI_MODEL") ?? GEMINI_DEFAULT_MODEL;
    if (!this.apiKey) throw new Error("missing_key: GEMINI_API_KEY or GOOGLE_API_KEY not set");
  }

  async generate(systemPrompt: string, messages: Message[]): Promise<string> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= GEMINI_MAX_ATTEMPTS; attempt++) {
      try {
        return await attemptGemini(this.apiKey, this.model, systemPrompt, messages);
      } catch (err) {
        lastError = err;
        const code = err instanceof Error ? err.message : "unknown";
        if (GEMINI_NON_RETRYABLE.has(code) || attempt === GEMINI_MAX_ATTEMPTS) {
          console.error(`provider[gemini]: attempt ${attempt} failed: ${code}`);
          throw err;
        }
        console.warn(`provider[gemini]: attempt ${attempt} failed (${code}), retrying`);
        await new Promise((r) => setTimeout(r, 250 * attempt));
      }
    }
    throw lastError;
  }
}

// ─── Groq ───────────────────────────────────────────────────────────────────

const GROQ_API_BASE = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_DEFAULT_MODEL = "groq/compound-mini";
const GROQ_TIMEOUT_MS = 30_000;

export class GroqProvider implements AIProvider {
  readonly name = "groq";
  private apiKey: string;
  private model: string;

  constructor() {
    this.apiKey = Deno.env.get("GROQ_API_KEY") ?? "";
    this.model = Deno.env.get("GROQ_MODEL") ?? GROQ_DEFAULT_MODEL;
    if (!this.apiKey) throw new Error("missing_key: GROQ_API_KEY not set");
  }

  async generate(systemPrompt: string, messages: Message[]): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), GROQ_TIMEOUT_MS);

    try {
      const res = await fetch(GROQ_API_BASE, {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          messages: [{ role: "system", content: systemPrompt }, ...messages],
          temperature: 0.3,
          max_tokens: 900,
        }),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        console.error(`provider[groq]: ${res.status}: ${errBody.slice(0, 250)}`);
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
}

// ─── Claude (Anthropic) ────────────────────────────────────────────────────

const CLAUDE_API_BASE = "https://api.anthropic.com/v1/messages";
const CLAUDE_DEFAULT_MODEL = "claude-sonnet-4-20250514";
const CLAUDE_TIMEOUT_MS = 60_000;
const CLAUDE_MAX_ATTEMPTS = 3;
const CLAUDE_NON_RETRYABLE = new Set(["missing_key", "blocked", "empty_reply", "claude_400", "claude_404"]);

export class ClaudeProvider implements AIProvider {
  readonly name = "claude";
  private apiKey: string;
  private model: string;

  constructor() {
    this.apiKey = Deno.env.get("CLAUDE_API_KEY") ?? "";
    this.model = Deno.env.get("CLAUDE_MODEL") ?? CLAUDE_DEFAULT_MODEL;
    if (!this.apiKey) throw new Error("missing_key: CLAUDE_API_KEY not set");
  }

  async generate(systemPrompt: string, messages: Message[]): Promise<string> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= CLAUDE_MAX_ATTEMPTS; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), CLAUDE_TIMEOUT_MS);

      try {
        const userMessages = messages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch(CLAUDE_API_BASE, {
          method: "POST",
          signal: controller.signal,
          headers: {
            "x-api-key": this.apiKey,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: this.model,
            max_tokens: 1024,
            system: systemPrompt,
            messages: userMessages,
          }),
        });

        if (!res.ok) throw new Error(`claude_${res.status}`);

        const data = await res.json();
        const reply = data?.content?.[0]?.text;
        if (typeof reply !== "string" || reply.trim().length === 0) throw new Error("empty_reply");
        return reply.trim();
      } catch (err) {
        lastError = err;
        const code = err instanceof Error ? err.message : "unknown";
        if (CLAUDE_NON_RETRYABLE.has(code) || attempt === CLAUDE_MAX_ATTEMPTS) {
          console.error(`provider[claude]: attempt ${attempt} failed: ${code}`);
          throw err;
        }
        console.warn(`provider[claude]: attempt ${attempt} failed (${code}), retrying`);
        await new Promise((r) => setTimeout(r, 250 * attempt));
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastError;
  }
}

// ─── Factory ────────────────────────────────────────────────────────────────

let cachedProvider: AIProvider | null = null;

export function getAIProvider(): AIProvider {
  if (cachedProvider) return cachedProvider;

  const provider = (Deno.env.get("AI_PROVIDER") ?? "gemini").toLowerCase().trim();

  switch (provider) {
    case "gemini":
      cachedProvider = new GeminiProvider();
      break;
    case "groq":
      cachedProvider = new GroqProvider();
      break;
    case "claude":
      cachedProvider = new ClaudeProvider();
      break;
    default:
      throw new Error(
        `Unknown AI_PROVIDER "${provider}". Supported: gemini, groq, claude`,
      );
  }

  console.log(`provider: initialized ${cachedProvider.name}`);
  return cachedProvider;
}
