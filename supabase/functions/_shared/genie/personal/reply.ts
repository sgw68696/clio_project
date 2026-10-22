/**
 * Structured-reply contract for the Personal Genie's Gemini call.
 *
 * Gemini runs in JSON mode with PERSONAL_REPLY_SCHEMA as responseSchema, so a
 * well-formed response parses to { reply, escalate }. When the model returns
 * anything else (plain text, truncated JSON, markdown fences), parseReply()
 * falls back to the raw text as the reply with escalate=false — the chat keeps
 * working and no escalation is triggered by a parse failure.
 *
 * The calling function (Phase D) owns: model/secret names, temperature, the
 * 10,000-char reply truncation, and what escalate=true does.
 */

export interface PersonalGenieReply {
  /** Reply text to show the client (already trimmed). */
  reply: string;
  /** True only when the model explicitly returned escalate: true. */
  escalate: boolean;
}

/** Gemini responseSchema for JSON mode. Property order matches generation. */
export const PERSONAL_REPLY_SCHEMA = {
  type: "OBJECT",
  properties: {
    reply: {
      type: "STRING",
      description: "The reply to send to the client, in their language.",
    },
    escalate: {
      type: "BOOLEAN",
      description:
        "True when a human should take over: the client asks to reach a person, " +
        "or the assistant cannot help from the supplied data.",
    },
  },
  required: ["reply", "escalate"],
  propertyOrdering: ["reply", "escalate"],
} as const;

function readReply(value: unknown): PersonalGenieReply | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as { reply?: unknown; escalate?: unknown };
  if (typeof candidate.reply !== "string") return null;
  return { reply: candidate.reply, escalate: candidate.escalate === true };
}

/**
 * Parse a model response into a reply.
 *   valid JSON object with a string `reply` → that reply (+ escalate flag);
 *   anything else                            → the raw text, escalate=false.
 */
export function parseReply(raw: string): PersonalGenieReply {
  const text = (raw ?? "").trim();
  if (!text) return { reply: "", escalate: false };

  const candidates: string[] = [text];

  const unfenced = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  if (unfenced !== text) candidates.push(unfenced);

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end > start) candidates.push(text.slice(start, end + 1));

  for (const candidate of candidates) {
    try {
      const parsed = readReply(JSON.parse(candidate));
      if (parsed) return parsed;
    } catch {
      // not JSON — keep trying the other candidates
    }
  }

  return { reply: text, escalate: false };
}
