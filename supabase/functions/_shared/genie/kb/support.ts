/**
 * Support & contact facts — from /contact-us, checkout FAQ footer,
 * Terms §17, and Footer.
 */

export const SUPPORT = {
  email: "info@thelegaldocumentgenie.com",
  emailResponseTime: "Within a few hours",
  contactFormPath: "/contact-us",
  contactFormFields:
    "Name, email, optional phone, which service you need, urgency (ASAP / this week / this month / just exploring), and a short message (max 500 characters).",
  // Archived service options: Divorce / Eviction / Small Claims / Mediation / Business Formation / Not Sure.
  contactFormPromise: "We respond within hours — in English or Español.",
  availability: "24/7 online store; order any time, no appointment needed",
  socialMedia: [
    { platform: "Instagram", handle: "@legaldocgenie", url: "https://www.instagram.com/legaldocgenie" },
    { platform: "TikTok", handle: "@legaldocgenie", url: "https://www.tiktok.com/@legaldocgenie" },
    { platform: "Facebook", handle: "/legaldocgenie", url: "https://www.facebook.com/legaldocgenie" },
  ],
  escalationRule:
    "If a question cannot be answered with published information (case-specific situations, disputes, custom requests), direct the visitor to /contact-us or info@thelegaldocumentgenie.com.",
} as const;
