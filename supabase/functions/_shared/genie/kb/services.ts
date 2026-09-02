/**
 * Services — packages, inclusions, and process steps extracted from
 * /services, /divorces, /evictions, /eviction-assistant, /mediations,
 * /small-claims, /business-formation, /restraining-order,
 * /other-legal-services and /what-we-do.
 */

export interface ServicePackage {
  name: string;
  price: string;
  includes: string;
}

export interface Service {
  name: string;
  path: string;
  assistantPath?: string;
  priceFrom: string;
  attorneyComparison: string;
  summary: string;
  whoItsFor: string;
  documentsIncluded: string[];
  packages: ServicePackage[];
  bulkPricing?: string[];
  upsell?: string;
  howItWorks: string[];
}

export const SERVICES: Service[] = [
  {
    name: "Divorce",
    path: "/divorces",
    assistantPath: "/divorce-assistant",
    priceFrom: "$1,299",
    attorneyComparison: "Attorneys typically charge $3,000–$15,000+",
    summary:
      "Flat-fee uncontested divorce document preparation. A short quiz at /divorce-assistant identifies your forms and recommends the right package.",
    whoItsFor: "Self-represented spouses filing for divorce in California.",
    documentsIncluded: [
      "Divorce Petition & Summons (FL-100, FL-110)",
      "Marital Settlement Agreement",
      "Parenting Plan & Custody Agreement",
      "Financial Disclosure Forms (preliminary/final)",
    ],
    packages: [
      { name: "Starter", price: "$1,299", includes: "Core divorce documents, no kids" },
      { name: "Confident", price: "$1,799", includes: "Full support plus property division" },
      { name: "VIP", price: "$2,499", includes: "White-glove support plus court filing" },
    ],
    howItWorks: [
      "Pick a plan on the checkout page",
      "Submit the intake form",
      "Your case coordinator reaches out within 1 business day",
      "Documents prepared for your review; nothing is filed without your approval",
    ],
  },
  {
    name: "Eviction",
    path: "/evictions",
    assistantPath: "/eviction-assistant",
    priceFrom: "$399",
    attorneyComparison: "Attorneys typically charge $2,000–$5,000",
    summary:
      "Eviction (unlawful detainer) document packages for both landlords and tenants, including notices, complaints, and answers.",
    whoItsFor:
      "Landlords removing a non-paying or violating tenant, and tenants responding to an unlawful detainer.",
    documentsIncluded: [
      "3-Day / 30-Day / 60-Day Notices",
      "Unlawful Detainer Complaint",
      "Summons & Civil Case Cover Sheet",
      "Tenant Answer & Defense Documents",
    ],
    packages: [
      { name: "Landlord Standard", price: "$499", includes: "Core landlord eviction package (flat rate)" },
      { name: "Landlord Plus", price: "$899", includes: "Expanded landlord support" },
      { name: "Landlord Full Service", price: "$1,499", includes: "End-to-end landlord eviction support" },
      { name: "The Response", price: "$399", includes: "Tenant: respond to an unlawful detainer" },
      { name: "The Defense", price: "$699", includes: "Tenant: fight with confidence" },
      { name: "The Full Shield", price: "$999", includes: "Tenant: maximum support" },
    ],
    bulkPricing: [
      "3 cases — $2,400 ($800 per case)",
      "5 cases — $3,750 ($750 per case)",
    ],
    howItWorks: [
      "Choose landlord or tenant package",
      "Complete purchase and intake",
      "Notices and court documents are prepared within 48 hours of completed intake",
      "Receive filing-ready paperwork with instructions",
    ],
  },
  {
    name: "Mediation",
    path: "/mediations",
    priceFrom: "$499",
    attorneyComparison: "Attorneys typically charge $3,000–$10,000",
    summary:
      "Settlement and mediation agreement packages that help resolve disputes without going to court.",
    whoItsFor: "Parties who have agreed (or nearly agreed) on terms and need enforceable written agreements.",
    documentsIncluded: [
      "Mediation Settlement Agreement",
      "Confidentiality Agreement",
      "Parenting Plans & Asset Division",
      "Stipulated Judgment Preparation",
    ],
    packages: [
      { name: "The Agreement", price: "$499", includes: "Core settlement documents" },
      { name: "Guided Mediation", price: "$799", includes: "Full mediation package" },
      { name: "Full Resolution Support", price: "$1,297", includes: "Everything plus court filing" },
    ],
    howItWorks: [
      "Choose the package matching where you are in your negotiation",
      "Pay flat fee and complete intake",
      "Agreements drafted from the terms both parties accept",
      "Stipulated judgment prep available when court sign-off is needed",
    ],
  },
  {
    name: "Small Claims",
    path: "/small-claims",
    priceFrom: "$199",
    attorneyComparison: "Attorneys typically charge $1,500–$3,000",
    summary:
      "Small claims filing and collection packages for claims up to $12,500, from demand letter through judgment enforcement.",
    whoItsFor: "Anyone suing (or owed money from) a small claims judgment in California.",
    documentsIncluded: [
      "Plaintiff's Claim (SC-100)",
      "Proof of Service (POS-020)",
      "Pre-filing Demand Letter",
      "Judgment Enforcement Documents",
    ],
    packages: [
      { name: "The Claim", price: "$199", includes: "SC-100 plus demand letter" },
      { name: "The Full Case", price: "$349", includes: "Everything plus court filing" },
      { name: "The Judgment", price: "$449", includes: "Full case plus enforcement documents" },
    ],
    upsell:
      "After The Full Case, a 'Get Paid' collection add-on ($449) can be added during checkout.",
    howItWorks: [
      "Take the quick quiz on /small-claims if unsure which package fits",
      "Checkout on /small-claims/checkout",
      "Demand letter and claim prepared after intake",
      "Optional collection add-on offered before confirmation",
    ],
  },
  {
    name: "Business Formation",
    path: "/business-formation",
    priceFrom: "$149",
    attorneyComparison: "Attorneys typically charge $1,500–$3,000",
    summary:
      "LLC, S-Corp, C-Corp, and DBA formation document packages, guided by an entity-selection quiz.",
    whoItsFor: "Entrepreneurs forming or formalizing a California business.",
    documentsIncluded: [
      "Articles of Organization (LLC-1)",
      "Operating Agreement or Corporate Bylaws",
      "IRS Form 2553 S-Corp Election",
      "DBA / Fictitious Business Name statement",
    ],
    packages: [
      { name: "Foundation", price: "$399", includes: "LLC formation" },
      { name: "Full Build", price: "$649", includes: "LLC plus filing service" },
      { name: "Empire", price: "$999", includes: "S-Corp plus full package" },
    ],
    howItWorks: [
      "Take the entity quiz on /business-formation (LLC vs S-Corp vs DBA)",
      "Pick the recommended package",
      "Formation documents prepared after intake",
      "Filed-ready documents delivered with instructions",
    ],
  },
  {
    name: "Restraining Order",
    path: "/restraining-order",
    assistantPath: "/restraining-order-quiz",
    priceFrom: "$699",
    attorneyComparison: "",
    summary:
      "Domestic violence and civil harassment restraining order document packages at three urgency levels.",
    whoItsFor: "People seeking protective orders in California courts.",
    documentsIncluded: [
      "Requesting party declaration and request forms (DV-100 series / CH-100 series)",
      "Notice of court hearing preparation",
      "Service-of-process instruction sheet",
      "Supporting attachments organized per court requirements",
    ],
    packages: [
      { name: "Basic Protection", price: "$699", includes: "Standard-preparation protective order documents" },
      { name: "Urgent Protection", price: "$1,299", includes: "Priority preparation for urgent hearings" },
      { name: "Emergency Protection", price: "$1,999", includes: "Fastest turnaround for emergency situations" },
    ],
    howItWorks: [
      "Choose your level of protection (package)",
      "Complete your purchase — secure flat-fee checkout",
      "We guide you through intake and prepare your restraining order documents",
      "Receive hearing-ready documents quickly",
    ],
  },
];

export const OTHER_SERVICES = {
  path: "/other-legal-services",
  description:
    "Beyond the core services, we prepare many other California legal documents on request: Name Changes, Power of Attorney, Living Trusts, Guardianship, Estate Planning. If it requires a form, we can usually prepare it.",
} as const;

export const COMING_SOON = {
  path: "/coming-soon",
  items: [
    { name: "Name Changes", eta: "Q4 2026" },
    { name: "Power of Attorney", eta: "Q4 2026" },
    { name: "Guardianship & Conservatorship", eta: "Q1 2027" },
    { name: "Living Trusts & Wills", eta: "Q1 2027" },
  ],
  perks:
    "Early-access list members get launch notifications, early pricing up to 20% off, and priority scheduling — no commitment.",
} as const;

export function findService(name: string): Service | undefined {
  return SERVICES.find((s) => s.name.toLowerCase() === name.toLowerCase());
}
