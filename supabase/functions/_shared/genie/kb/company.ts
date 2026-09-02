/**
 * Company facts — extracted verbatim-in-spirit from /about-us, /why-us,
 * /terms-and-conditions §1–2, and src/components/feature/Footer.tsx.
 * Keep every number/name traceable to a published page.
 */

export const COMPANY = {
  name: "The Legal Document Genie",
  legalEntity: "Los Angeles Legal Lab, Inc.",
  website: "thelegaldocumentgenie.com",
  whatItIs:
    "A legal document preparation company that assists self-represented litigants with divorce, eviction, small claims, mediation, restraining order, and business formation documents — online, flat fee, California only.",
  ldaRegistration: "LDA #2018007072",
  registeredWith: "Los Angeles County, California",
  bonding: [
    "Travelers Casualty and Surety Company of America — LDA Bond No. E926492",
    "Travelers Casualty and Surety Company of America — Unlawful Detainer Bond No. 108101294",
  ],
  compliance:
    "Registered Legal Document Assistant under California Business & Professions Code §6400 et seq. Not attorneys; no legal advice; clients represent themselves.",
  serviceArea: "All 58 California counties — 100% remote, no office visits",
  experience: "5+ years running, 10,000+ documents prepared",
  keyStats: [
    { value: "48hrs", label: "Average turnaround" },
    { value: "$149", label: "Starting price" },
    { value: "$0/hr", label: "Hourly billing" },
    { value: "24/7", label: "Availability" },
  ],
  languages: "English & Español — bilingual team at no extra charge",
  notAttorneys:
    "We are NOT attorneys. We cannot give legal advice, represent you in court, or select your documents for you. We prepare documents based solely on the information you provide.",
  vsAttorneys: {
    attorneyHourlyRate: "$250–$500/hr (site cites ~$350/hr average)",
    attorneyDivorceAverage: "$8,500 average divorce attorney cost; typical attorney totals $3,000–$15,000+",
    genieTotalRange: "$149–$1,299+ flat fees depending on service",
    turnaround: "48 hours vs attorneys' typical 2–6 weeks",
    retainer: "No retainer required (attorneys often require $1,500–$5,000)",
    keyDifference:
      "Attorneys can represent you in court; we cannot. That is the only thing attorneys do that we don't. For contested cases or trials, hire an attorney.",
  },
} as const;
