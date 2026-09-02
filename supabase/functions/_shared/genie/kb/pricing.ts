/**
 * Pricing — flat-fee structure, court fees, and where pricing lives.
 * Sources: /services package grids, Terms §5 (Fee Disclosure),
 * /faqs Pricing & Fees section.
 */

export const PRICING = {
  model:
    "One flat fee per service. No hourly billing, no retainers, no surprise charges. You know the full price before you start.",
  startingPrice: "$149 (site-wide advertised starting price)",
  courtFilingFees:
    "Court filing fees are NOT included in our prices — they are paid directly to the court and vary by county and case type. If you qualify for a fee waiver, we can help you prepare that paperwork too; many clients pay $0 in court fees.",
  priceUpdates:
    "Prices may change; the pricing in effect at the time of your purchase governs your order (Terms §5).",
  bnpl:
    "Buy Now Pay Later options may be available at checkout: Klarna, Shop Pay Installments, and Affirm (subject to each provider's terms).",
  serviceStartingPrices: [
    { service: "Divorce", from: "$1,299", path: "/divorces" },
    { service: "Eviction", from: "$399", path: "/evictions" },
    { service: "Mediation", from: "$499", path: "/mediations" },
    { service: "Small Claims", from: "$199", path: "/small-claims" },
    { service: "Business Formation", from: "$399 packages (marketed from $149)", path: "/business-formation" },
    { service: "Restraining Order", from: "$699", path: "/restraining-order" },
  ],
  divorcePlansAuthoritative: [
    "Starter Divorce — $1,299",
    "Confident Divorce — $1,799",
    "VIP Divorce Support — $2,499",
  ],
  whereToFindPricing: [
    "/services — every service with package grids side by side",
    "/divorces, /evictions, /mediations, /small-claims, /business-formation, /restraining-order — per-service pages",
    "/store — live Shopify store prices for document products",
  ],
} as const;
