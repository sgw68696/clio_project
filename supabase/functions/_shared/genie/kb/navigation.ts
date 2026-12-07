/**
 * Website navigation map — which page answers which kind of question.
 * Mirrors GENIE_ROUTES in ../routes.ts.
 */

export const NAVIGATION = [
  { questionType: "Currently available services", paths: ["/divorces", "/child-custody", "/restraining-order"] },
  /* Archived service navigation; do not direct visitors to these offers while under development:
  { questionType: "Eviction help (landlords & tenants)", paths: ["/evictions", "/eviction-assistant", "/eviction-quiz"] },
  { questionType: "Mediation / settlement agreements", paths: ["/mediations"] },
  { questionType: "Small claims filing & collection", paths: ["/small-claims"] },
  { questionType: "LLC / S-Corp / DBA formation", paths: ["/business-formation"] },
  { questionType: "Full list of document services", paths: ["/other-legal-services"] },
  */
  { questionType: "Divorce services, packages, pricing", paths: ["/divorces"] },
  { questionType: "Find out which divorce forms you need", paths: ["/divorce-assistant"] },
  { questionType: "Restraining orders", paths: ["/restraining-order", "/restraining-order-quiz"] },
  { questionType: "Browse/buy document products", paths: ["/store"] },
  { questionType: "Frequently asked questions", paths: ["/faqs"] },
  { questionType: "How the process works step by step", paths: ["/services", "/what-to-expect"] },
  { questionType: "Why choose us vs an attorney", paths: ["/why-us"] },
  { questionType: "Company story and credentials", paths: ["/about-us"] },
  { questionType: "Contact support / get a quote", paths: ["/contact-us"] },
  { questionType: "Upcoming services", paths: ["/coming-soon"] },
  { questionType: "Refunds, cancellations, terms", paths: ["/terms-and-conditions"] },
  { questionType: "Privacy and data handling", paths: ["/privacy-policy"] },
  { questionType: "Cookie usage", paths: ["/cookies-policy"] },
  { questionType: "Scope limits and no-legal-advice disclosure", paths: ["/disclaimer"] },
] as const;
