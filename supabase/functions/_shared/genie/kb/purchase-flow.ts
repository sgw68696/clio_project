/**
 * Purchase flow — end-to-end buying journeys assembled from /what-to-expect,
 * checkout pages, quiz flows, useCart.tsx and CartDrawer.tsx.
 */

export const PURCHASE_FLOW = {
  genericSteps: [
    "Choose your service and pay the flat fee",
    "Complete our intake form — takes about 10 minutes",
    "We prepare your documents within 48 hours of a completed intake",
    "You receive your completed paperwork, ready to file",
  ],
  afterCheckout: [
    "Right after checkout you receive a confirmation email",
    "Within 1 business day your dedicated case coordinator reaches out with a short intake form",
    "Once you submit the intake, we prepare your documents",
    "You review everything before anything is filed — nothing is filed without your explicit approval",
  ],
  twoStepContract: [
    "Step 1 — Checkout agreement on our Shopify store: placing the order confirms you agree to the Terms of Service and understand this is document preparation, not legal advice",
    "Step 2 — Written Client Agreement in the secure client portal: required by California Business & Professions Code §6410 before any work begins; includes itemized fees, LDA disclosure, your 24-hour cancellation rights, and bond disclosure",
  ],
  turnaround:
    "Standard turnaround is 48 hours from completed intake. Some service flows quote 3–5 business days standard with VIP plans including priority 24–48 hour turnaround. The 48-hour promise is 'or we rush it for free'.",
  serviceFlows: {
    uncontestedDivorce: "/divorces → choose a package → select documents → review the agreement → secure Shopify checkout",
    childCustody: "/child-custody → choose a package → select documents → review the agreement → secure Shopify checkout",
    restrainingOrder: "/restraining-order → choose a package → complete the intake flow → secure Shopify checkout",
    otherServices:
      "Eviction, mediation, small claims, business formation, and other services are under development and are not currently available to purchase. Do not direct visitors to an old checkout or quote old prices.",
    /* Archived flows retained for future reactivation; not current offers:
    evictionLandlord: "/evictions or /eviction-assistant → choose package ($499/$899/$1,499) or request bulk pricing → Shopify checkout",
    evictionTenant: "/store/evictions or services page tenant packages ($399/$699/$999) → Shopify checkout",
    smallClaims: "/small-claims → quick quiz → /small-claims/checkout → optional Get Paid add-on → confirmation",
    mediation: "/mediations → choose package → Shopify checkout",
    businessFormation: "/business-formation → entity quiz → pick package → /business-formation-checkout",
    */
  },
  whatToExpectGuarantees: [
    "48-Hour Turnaround — or we rush it for free",
    "Flat Fee Pricing — no surprise bills ever",
    "Secure Portal — 256-bit encrypted client portal",
    "Ongoing Support — we stay until it's done",
  ],
} as const;
