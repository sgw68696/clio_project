/**
 * Policy summaries — ONLY what is published on the website, each with its
 * source page. Summaries stay close to the original text.
 */

export interface PolicySummary {
  name: string;
  path: string;
  summary: string;
  keyPoints: string[];
}

export const POLICIES: PolicySummary[] = [
  {
    name: "Refund & Cancellation",
    path: "/terms-and-conditions",
    summary:
      "Cancel within 24 hours of signing your written Client Agreement for a full refund (if no work has begun) per B&P §6411. After that: partial refunds discretionary while work is incomplete; no refund once documents are delivered.",
    keyPoints: [
      "24-hour statutory cancellation window (B&P §6411)",
      "Partial refund possible at discretion based on proportion of work completed",
      "No refund after preparation complete and delivered",
      "No refunds for court rejections caused by inaccurate client info, legal outcomes, strategy changes after work began, or court delays",
    ],
  },
  {
    name: "Terms & Conditions",
    path: "/terms-and-conditions",
    summary:
      "Governs all services. Two-step agreement: checkout confirmation on Shopify plus a written Client Agreement signed in the Clio portal before work begins. Flat fees disclosed up front; sensitive data lives in the Clio portal; liability is capped at the amount paid for the specific service.",
    keyPoints: [
      "Written Client Agreement required before any work begins (B&P §6410)",
      "Client selects their own documents and is responsible for filing and deadlines",
      "No guarantee of court acceptance or outcomes (§10)",
      "California law governs; disputes in Los Angeles County courts (§15)",
    ],
  },
  {
    name: "Privacy Policy",
    path: "/privacy-policy",
    summary:
      "Explains what information is collected (contact details, case info for document prep, payment handled by Shopify), why it's used, and your CCPA/CPRA rights. We do not sell or share personal information.",
    keyPoints: [
      "Used to prepare documents, process orders, communicate, and comply with LDA rules",
      "Third-party processors: Shopify (payments), Clio (intake + sensitive data), Zapier (automation), Readdy.ai (hosting), opt-in email vendor",
      "CCPA/CPRA rights: know, delete, correct; limit use of sensitive personal information — email info@thelegaldocumentgenie.com; responses within 45 days",
      "Not directed to children under 18; data kept only as long as needed then deleted/de-identified",
    ],
  },
  {
    name: "Cookies Policy",
    path: "/cookies-policy",
    summary:
      "Describes cookie categories used on the site and how to manage consent via the banner or the 'Manage Cookie Preferences' button.",
    keyPoints: [
      "Essential cookies keep the site, cart, and secure areas working",
      "Analytics (Google Analytics _ga/_gid), Preference (ldg_cookie_consent), and Marketing (e.g., embedded YouTube) cookies are non-essential",
      "You can Accept All or Decline non-essential cookies; change your choice anytime",
      "Do Not Track browser signals are not honored at this time",
    ],
  },
  {
    name: "Disclaimer",
    path: "/disclaimer",
    summary:
      "We are not a law firm and nothing on the site is legal advice. Services are self-help document preparation at your direction under California B&P Code §6400. You are solely responsible for filing, deadlines, and decisions; documents are based solely on information you provide.",
    keyPoints: [
      "No attorney-client relationship is created",
      "We cannot select documents for you or explain legal consequences of signing",
      "No guarantee of accuracy, sufficiency, court acceptance, or outcomes",
      "Missing a filing deadline or statute of limitations can permanently bar your case",
      "Services cover California courts/agencies only; for self-represented litigants 18+",
    ],
  },
];
