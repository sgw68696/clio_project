/**
 * Services currently available to public website visitors.
 * Other services are under development and must not be presented as available.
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
    priceFrom: "$1,799",
    attorneyComparison: "Attorneys typically charge $3,000–$15,000+",
    summary:
      "Flat-fee uncontested divorce document preparation. Visitors choose a support package and the documents they want prepared.",
    whoItsFor: "Self-represented spouses filing for divorce in California.",
    documentsIncluded: [
      "Divorce Petition & Summons (FL-100, FL-110)",
      "Marital Settlement Agreement",
      "Parenting Plan & Custody Agreement",
      "Financial Disclosure Forms (preliminary/final)",
    ],
    packages: [
      { name: "Genie, Let's Get Started", price: "$1,799", includes: "Document preparation with standard support" },
      { name: "Genie Take This Off My Hands", price: "$2,600", includes: "Document preparation with personalized human support" },
      { name: "Genie VIP", price: "$3,400", includes: "Document preparation with dedicated priority support" },
    ],
    howItWorks: [
      "Pick a plan on the checkout page",
      "Submit the intake form",
      "Your case coordinator reaches out within 1 business day",
      "Documents prepared for your review; nothing is filed without your approval",
    ],
  },
  {
    name: "Child Custody",
    path: "/child-custody",
    priceFrom: "$1,799",
    attorneyComparison: "",
    summary:
      "Customer-directed California child custody and visitation document preparation with human quality review and filing assistance.",
    whoItsFor: "Self-represented parents preparing California child custody documents.",
    documentsIncluded: [
      "Custody and visitation request documents",
      "Parenting schedule attachments",
      "Support-related forms when included in the selected scope",
    ],
    packages: [
      { name: "Genie, Let's Get Started", price: "$1,799", includes: "Document preparation with standard support" },
      { name: "Genie Take This Off My Hands", price: "$2,600", includes: "Document preparation with personalized human support" },
      { name: "Genie VIP", price: "$3,400", includes: "Document preparation with dedicated priority support" },
    ],
    howItWorks: [
      "Choose the documents you want prepared",
      "Complete the client intake",
      "Review your prepared documents before filing",
    ],
  },
  {
    name: "Restraining Order",
    path: "/restraining-order",
    assistantPath: "/restraining-order-quiz",
    priceFrom: "$1,997",
    attorneyComparison: "",
    summary:
      "Domestic violence restraining order document preparation with three levels of personalized support.",
    whoItsFor: "People seeking a California domestic violence restraining order.",
    documentsIncluded: [
      "Requesting party declaration and request forms (DV-100 series / CH-100 series)",
      "Notice of court hearing preparation",
      "Service-of-process instruction sheet",
      "Supporting attachments organized per court requirements",
    ],
    packages: [
      { name: "Genie, Let's Get Started", price: "$1,997", includes: "Document preparation with standard support" },
      { name: "Genie Take This Off My Hands", price: "$2,997", includes: "Document preparation with personalized human support" },
      { name: "Genie VIP", price: "$3,997", includes: "Document preparation with dedicated priority support" },
    ],
    howItWorks: [
      "Choose your level of protection (package)",
      "Complete your purchase — secure flat-fee checkout",
      "We guide you through intake and prepare your restraining order documents",
      "Receive hearing-ready documents quickly",
    ],
  },
];

/*
FUTURE SERVICE REFERENCE — retained for possible reactivation; not included in
the active SERVICES array or sent to the public chatbot:

Eviction (/evictions): landlord and tenant unlawful-detainer document packages,
including notices, complaints, summons, and tenant answers. Landlord tiers were
Standard $499, Plus $899, Full Service $1,499; tenant tiers were Response $399,
Defense $699, Full Shield $999. Bulk: 3 cases $2,400; 5 cases $3,750.
Mediation (/mediations): settlement agreements, confidentiality agreements,
parenting plans, asset division, and stipulated judgments. The Agreement $499;
Guided Mediation $799; Full Resolution Support $1,297.
Small Claims (/small-claims): demand letters, SC-100 claims, proof of service,
and judgment enforcement. The Claim $199; The Full Case $349; The Judgment
$449; optional Get Paid collection add-on $449.
Business Formation (/business-formation): LLC, S-Corp, C-Corp, and DBA packages.
Foundation $399; Full Build $649; Empire $999. Earlier marketing also
referenced a $149 starting price.
Earlier roadmap copy listed Name Changes and Power of Attorney for Q4 2026,
Guardianship & Conservatorship and Living Trusts & Wills for Q1 2027, plus
early-access pricing up to 20% off. Those dates and promotions are historical
reference only and are not current availability or pricing commitments.

These are archived reference details only. Do not quote them or imply that
these services are currently available unless restored to SERVICES.
*/

export const CURRENT_SERVICE_SCOPE =
  "Currently available services: uncontested divorce, child custody, and restraining order document preparation. All other services are under development and are not currently available to purchase.";

export const OTHER_SERVICES = {
  path: "/coming-soon",
  description: CURRENT_SERVICE_SCOPE,
} as const;

export const COMING_SOON = {
  path: "/coming-soon",
  items: [
    { name: "Eviction document preparation", eta: "Under development" },
    { name: "Mediation document preparation", eta: "Under development" },
    { name: "Small claims document preparation", eta: "Under development" },
    { name: "Business formation document preparation", eta: "Under development" },
    { name: "Other legal document services", eta: "Under development" },
  ],
  perks:
    "Availability and pricing for these services have not been announced. Do not quote prices or offer checkout for services under development.",
} as const;

export function findService(name: string): Service | undefined {
  return SERVICES.find((s) => s.name.toLowerCase() === name.toLowerCase());
}
