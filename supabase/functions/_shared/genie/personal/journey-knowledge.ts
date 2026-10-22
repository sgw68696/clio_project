/**
 * Journey stage knowledge for the Personal Genie (signed-in client chat).
 *
 * Loaded ONLY by personal/prompt.ts — the public website Genie keeps using
 * _shared/genie/knowledge.ts and never sees this topic.
 *
 * Wording rules (owner-approved):
 *   - plain language, no promises, no time estimates, no legal advice;
 *   - nothing beyond what _shared/genie/knowledge.ts already says about how
 *     the process works (order received → intake questionnaire → review →
 *     more information if needed → documents prepared → final check →
 *     portal → complete);
 *   - one short client action per stage, only where there is one.
 *
 * All editable wording lives in the two COPY constants below.
 */

/** The nine journey stages, in order. Same names as public.journey_stages. */
export const JOURNEY_STAGE_ORDER = [
  "Genie Welcome",
  "Genie Discovery",
  "Genie Received",
  "Genie Gold Review",
  "Genie Follow-Up",
  "Genie Workshop",
  "Genie Final Check",
  "Genie Portal",
  "Wish Granted",
] as const;

export type JourneyStageName = (typeof JOURNEY_STAGE_ORDER)[number];

export interface JourneyStageCopy {
  /** Plain-language description of what this stage means. */
  description: string;
  /** One-line action the client should take, or null when there is none. */
  clientAction: string | null;
}

// ═══════════════════════ ENGLISH WORDING (edit here) ═══════════════════════
export const JOURNEY_STAGE_COPY_EN: Record<JourneyStageName, JourneyStageCopy> = {
  "Genie Welcome": {
    description: "Your order has been received and your case has been opened.",
    clientAction: null,
  },
  "Genie Discovery": {
    description: "We have sent you an intake questionnaire so we can collect the details we need for your case.",
    clientAction: "Complete the intake questionnaire we sent you.",
  },
  "Genie Received": {
    description: "Your questionnaire answers have been received and are waiting to be reviewed.",
    clientAction: null,
  },
  "Genie Gold Review": {
    description: "A team member is reviewing the information and documents you sent us.",
    clientAction: null,
  },
  "Genie Follow-Up": {
    description: "We need a little more information from you before work on your case can continue.",
    clientAction: "Answer any open request for more information.",
  },
  "Genie Workshop": {
    description: "Your documents are being prepared from the information you gave us.",
    clientAction: null,
  },
  "Genie Final Check": {
    description: "Your documents are going through a final quality check.",
    clientAction: null,
  },
  "Genie Portal": {
    description: "Your documents are ready to view and download in your client portal.",
    clientAction: "Open your client portal to review your documents.",
  },
  "Wish Granted": {
    description: "Work on this matter is complete.",
    clientAction: null,
  },
};

// ═══════════════════════ SPANISH WORDING (edit here) ═══════════════════════
export const JOURNEY_STAGE_COPY_ES: Record<JourneyStageName, JourneyStageCopy> = {
  "Genie Welcome": {
    description: "Se recibió su pedido y se abrió su caso.",
    clientAction: null,
  },
  "Genie Discovery": {
    description: "Le hemos enviado un cuestionario de admisión para recopilar los datos que necesitamos de su caso.",
    clientAction: "Complete el cuestionario de admisión que le enviamos.",
  },
  "Genie Received": {
    description: "Sus respuestas al cuestionario fueron recibidas y están pendientes de revisión.",
    clientAction: null,
  },
  "Genie Gold Review": {
    description: "Un miembro del equipo está revisando la información y los documentos que nos envió.",
    clientAction: null,
  },
  "Genie Follow-Up": {
    description: "Necesitamos un poco más de información suya para poder continuar con su caso.",
    clientAction: "Responda a cualquier solicitud de información pendiente.",
  },
  "Genie Workshop": {
    description: "Sus documentos se están preparando con la información que nos proporcionó.",
    clientAction: null,
  },
  "Genie Final Check": {
    description: "Sus documentos están pasando por una revisión final de calidad.",
    clientAction: null,
  },
  "Genie Portal": {
    description: "Sus documentos están listos para ver y descargar en su portal de cliente.",
    clientAction: "Abra su portal de cliente para revisar sus documentos.",
  },
  "Wish Granted": {
    description: "El trabajo en este asunto está completo.",
    clientAction: null,
  },
};

/** Pick the editable wording block for a language; falls back to English. */
export function journeyStageCopy(language: string): Record<JourneyStageName, JourneyStageCopy> {
  return language === "es" ? JOURNEY_STAGE_COPY_ES : JOURNEY_STAGE_COPY_EN;
}

/**
 * Render the stage reference block for the system prompt:
 *
 *   - Genie Discovery: <description> Client action: <action>
 */
export function buildJourneyKnowledge(language: string): string {
  const copy = journeyStageCopy(language);
  return JOURNEY_STAGE_ORDER.map((stage) => {
    const entry = copy[stage];
    const action = entry.clientAction ? ` Client action: ${entry.clientAction}` : "";
    return `- ${stage}: ${entry.description}${action}`;
  }).join("\n");
}

/**
 * The next stage for a matter, computed here from the ordered list (Phase D
 * step 10 — never derived from a prompt string).
 *
 *  - "Wish Granted" is the last stage → null.
 *  - Nothing logged yet → "Genie Discovery": a matter existing already passes
 *    Genie Welcome, so the next actionable step is Discovery. This mirrors
 *    deriveTimeline() in src/lib/journey-status.ts, which flags Genie
 *    Discovery as `isNext` for a matter with an empty journey_stages log.
 *  - An unrecognised label → null (never guess a stage we do not know).
 */
export function nextStageName(latestStage: string | null | undefined): JourneyStageName | null {
  if (!latestStage) return "Genie Discovery";
  if (latestStage === "Wish Granted") return null;
  const index = JOURNEY_STAGE_ORDER.indexOf(latestStage as JourneyStageName);
  if (index === -1) return null;
  return JOURNEY_STAGE_ORDER[index + 1] ?? null;
}
