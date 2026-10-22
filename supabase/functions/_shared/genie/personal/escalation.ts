/**
 * Escalation intent detection for the Personal Genie.
 *
 * Matches on INTENT (a verb asking to reach a person + a person), never on a
 * bare noun. "lawyer", "agent" or "human" on their own must not match.
 *
 * Negation guard: if a negation appears within the 4 tokens immediately before
 * the matched phrase, the message is NOT an escalation.
 * Negations (after normalisation): EN "not, no, dont, don't, do not, never,
 * without, rather than, instead of"; ES "no, nunca, sin, en vez de, en lugar de".
 *
 * Normalisation is mandatory: lowercase → strip accents → collapse whitespace.
 * Patterns are therefore written WITHOUT accents ("pasame", "llamame").
 *
 * To extend, add one RegExp to ESCALATION_PATTERNS. Never add the `g` flag —
 * RegExp.exec()/test() is stateful with `g` and would give wrong answers.
 *
 * Unit-style examples
 * ───────────────────────────────────────────────────────────────────────
 * SHOULD MATCH
 *   "I want to speak to a human"
 *   "can I get someone to call me?"
 *   "connect me with a representative"
 *   "put me through to the team"
 *   "I need a lawyer"                      (verb + target, per spec)
 *   "how do I talk to someone about pricing?"
 *   "hablar con un abogado, por favor"
 *   "necesito hablar con alguien"
 *   "quiero que me llamen"
 *   "llámame mañana"          → normalises to "llamame manana"
 *   "pásame con una persona"  → normalises to "pasame con una persona"
 *   "I want to talk to a person"
 *   "can someone call me"
 *   "quiero hablar con un abogado"
 *
 * SHOULD NOT MATCH
 *   "will a lawyer review my documents?"   (no ask-to-reach verb)
 *   "a lawyer reviewed my papers"
 *   "I need help"                          ("help" is not a person)
 *   "I want a refund"
 *   "can I get a discount?"
 *   "the insurance agent filed a claim"
 *   "is a human reading this?"
 *   "un abogado revisó mis documentos"
 *   "¿cuánto cuesta un agente?"
 *   "please don't call me, email me instead"   (negation guard)
 *   "I don't want to talk to a person"         (negation guard)
 *   "no quiero hablar con una persona"         (negation guard)
 *   "no me llamen"                             (negation guard)
 */

/**
 * Intent patterns, one plain list. Text is normalised before testing, so the
 * patterns only need to handle single spaces and lowercase.
 */
export const ESCALATION_PATTERNS: readonly RegExp[] = [
  // EN: reach-a-person verb + a person
  /\b(?:talk\s+to|speak\s+to|speak\s+with|connect\s+me\s+with|connect\s+me\s+to|transfer\s+me\s+to|put\s+me\s+through\s+to|i\s+need|i\s+want|can\s+i\s+get)\s+(?:a\s+person|a\s+human(?:\s+being)?|a\s+real\s+person|someone|somebody|a\s+representative|an?\s+agent|an?\s+lawyer|an?\s+attorney|the\s+team|your\s+team|the\s+staff|staff)\b/,
  // EN: "call me" / "have someone call (me)"
  /\bcall\s+me\b/,
  /\bhave\s+someone\s+call(?:\s+me)?\b/,
  // ES: hablar con + a person ("quiero/necesito hablar con" included)
  /\b(?:quiero\s+|necesito\s+)?hablar\s+con\s+(?:una\s+persona|un\s+humano|alguien|un\s+representante|un\s+agente|un\s+abogado|el\s+equipo|tu\s+equipo)\b/,
  // ES: comunicarme con + a person
  /\b(?:quiero\s+|necesito\s+)?comunicarme\s+con\s+(?:una\s+persona|un\s+humano|alguien|un\s+representante|un\s+agente|un\s+abogado|el\s+equipo|tu\s+equipo)\b/,
  // ES: pasame/pasarme con + a person
  /\b(?:pasame|pasarme)\s+con\s+(?:una\s+persona|un\s+humano|alguien|un\s+representante|un\s+agente|un\s+abogado|el\s+equipo|tu\s+equipo)\b/,
  // ES: "quiero que me llamen"
  /\bquiero\s+que\s+me\s+llamen\b/,
  // ES: "llamame" / "llamenme"
  /\b(?:llamame|llamenme)\b/,
];

/** Single-token negations, after normalisation. */
const NEGATION_TOKENS = new Set([
  "not", "no", "dont", "don't", "never", "without", // EN
  "nunca", "sin", // ES
]);

/** Multi-token negations (checked as substrings of the 4-token window). */
const NEGATION_PHRASES: readonly string[] = [
  "do not", "rather than", "instead of", // EN
  "en vez de", "en lugar de", // ES
];

/**
 * True when a negation sits within the 4 tokens immediately before the match.
 * `text` must already be normalised.
 */
function isNegated(text: string, matchIndex: number): boolean {
  const before = text.slice(0, matchIndex);
  const tokens = before
    .split(/\s+/)
    .filter(Boolean)
    .slice(-4);
  if (tokens.some((token) => NEGATION_TOKENS.has(token))) return true;
  const window = tokens.join(" ");
  return NEGATION_PHRASES.some((phrase) => window.includes(phrase));
}

/**
 * Lowercase, strip accents, collapse all whitespace to single spaces, trim.
 */
export function normaliseIntentText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when the message asks to reach a person (not merely mentions one). */
export function matchesEscalationIntent(message: string): boolean {
  const text = normaliseIntentText(message);
  if (!text) return false;
  for (const pattern of ESCALATION_PATTERNS) {
    const match = pattern.exec(text);
    if (match && !isNegated(text, match.index)) return true;
  }
  return false;
}
