/**
 * Payments, order tracking, cancellation & refunds.
 * Sources: Terms §4 (Right to Cancel), §5 (Fees/BNPL), §9 (Refund Policy),
 * checkout FAQ, /contact-us.
 */

export const PAYMENTS = {
  processor:
    "Payments are processed securely through Shopify checkout. Card details go to Shopify — we never store card numbers on our website.",
  methods:
    "Major credit/debit cards via Shopify. Buy Now Pay Later may be available at checkout: Klarna, Shop Pay Installments, and Affirm.",
  security:
    "Checkout is encrypted end-to-end. Case information is entered by you into the secure client portal and is not stored on our own servers.",
} as const;

export const ORDER_TRACKING = {
  afterOrder:
    "You receive a confirmation email immediately after checkout. Within 1 business day your dedicated case coordinator contacts you with your intake form.",
  progressUpdates: "Your coordinator keeps you updated on progress along the way.",
  portal: "Clients work through the secure Genie client portal (thelegaldocumentgenie.com/client/login) for intake, agreements, and document delivery.",
} as const;

export const CANCELLATION = {
  statutory24Hour:
    "Under California Business & Professions Code §6411 you may cancel within 24 hours of signing your written Client Agreement for a FULL refund, provided no work has begun. To cancel, email info@thelegaldocumentgenie.com immediately.",
  modifyOrChangeMind:
    "Yes — documents can be changed before filing. Nothing is filed without your explicit approval; you have a full review period to request edits, ask questions, or adjust details.",
} as const;

export const REFUNDS = {
  authoritativePolicy: {
    fullRefund:
      "Full refund if you cancel within 24 hours of signing your written Client Agreement AND before any work has begun (B&P Code §6411).",
    partialRefund:
      "Partial refund may be considered at our discretion if work has begun but is not complete, based on the proportion of work completed.",
    noRefund:
      "No refund once document preparation is complete and documents have been delivered.",
    excludedFromRefunds: [
      "Court rejection of documents due to inaccurate or incomplete information you provided",
      "Legal outcomes or court decisions",
      "Changing legal strategy after work has begun",
      "Delays caused by court processing times",
    ],
  },
  howToRequest: "Email info@thelegaldocumentgenie.com within the applicable window.",
  satisfactionGuaranteeNote:
    "The divorce checkout page also advertises a '7-day money-back guarantee'. Where these differ, treat the Terms of Service (/terms-and-conditions §9) as authoritative and suggest contacting support to confirm what applies to a specific order.",
  sourcePath: "/terms-and-conditions",
} as const;
