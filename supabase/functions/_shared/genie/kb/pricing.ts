/**
 * Pricing — flat-fee structure, court fees, and where pricing lives.
 * Sources: /services package grids, Terms §5 (Fee Disclosure),
 * /faqs Pricing & Fees section.
 */

export const PRICING = {
  model:
    "One flat fee per service. No hourly billing, no retainers, no surprise charges. You know the full price before you start.",
  startingPrice: "$1,799 for currently available service packages",
  serviceAvailability:
    "Currently available services are uncontested divorce, child custody, and restraining order document preparation. Eviction, mediation, small claims, business formation, and other services are under development and are not available to purchase. Do not quote prices for services under development.",
  courtFilingFees:
    "Court filing fees are NOT included in our prices — they are paid directly to the court and vary by county and case type. If you qualify for a fee waiver, we can help you prepare that paperwork too; many clients pay $0 in court fees.",
  priceUpdates:
    "Prices may change; the pricing in effect at the time of your purchase governs your order (Terms §5).",
  bnpl:
    "Buy Now Pay Later options may be available at checkout: Klarna, Shop Pay Installments, and Affirm (subject to each provider's terms).",
  serviceStartingPrices: [
    { service: "Uncontested Divorce", from: "$1,799", path: "/divorces" },
    { service: "Child Custody", from: "$1,799", path: "/child-custody" },
    { service: "Restraining Order", from: "$1,997", path: "/restraining-order" },
  ],
  /* Archived pricing reference only; do not include in active chatbot answers:
  { service: "Eviction", from: "$399", path: "/evictions" },
  { service: "Mediation", from: "$499", path: "/mediations" },
  { service: "Small Claims", from: "$199", path: "/small-claims" },
  { service: "Business Formation", from: "$399 packages (previously marketed from $149)", path: "/business-formation" },
  */
  phaseOnePlansAuthoritative: [
    "Uncontested Divorce: Genie, Let's Get Started — $1,799; Genie Take This Off My Hands — $2,600; Genie VIP — $3,400",
    "Child Custody: Genie, Let's Get Started — $1,799; Genie Take This Off My Hands — $2,600; Genie VIP — $3,400",
    "Restraining Order: Genie, Let's Get Started — $1,997; Genie Take This Off My Hands — $2,997; Genie VIP — $3,997",
  ],
  phaseOnePlansSpanish: [
    "Divorcio de mutuo acuerdo: Genie, Let's Get Started — $1,799; Genie Take This Off My Hands — $2,600; Genie VIP — $3,400",
    "Custodia de menores: Genie, Let's Get Started — $1,799; Genie Take This Off My Hands — $2,600; Genie VIP — $3,400",
    "Orden de restricción: Genie, Let's Get Started — $1,997; Genie Take This Off My Hands — $2,997; Genie VIP — $3,997",
  ],
  whereToFindPricing: [
    "/divorces, /child-custody, /restraining-order — currently available service pages and package prices",
  ],
  // CURRENT SERVICE SCOPE: only the three family-law services above are available.
} as const;
