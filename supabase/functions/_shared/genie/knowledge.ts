/**
 * Knowledge base barrel — merges all kb/ topics and renders them as a
 * single grounded context string for the Genie system prompt.
 * This is the ONLY content the chatbot may answer from.
 *
 * Supports topic-based filtering: pass an array of topic names to
 * buildKnowledgeContext() to include only relevant sections, reducing
 * the system prompt from ~7,200 tokens to ~1,500-2,000 tokens.
 */

import { COMPANY } from "./kb/company.ts";
import { SERVICES, OTHER_SERVICES, COMING_SOON } from "./kb/services.ts";
import { STORE } from "./kb/products.ts";
import { PRICING } from "./kb/pricing.ts";
import { FAQS } from "./kb/faqs.ts";
import { PURCHASE_FLOW } from "./kb/purchase-flow.ts";
import { PAYMENTS, ORDER_TRACKING, CANCELLATION, REFUNDS } from "./kb/payments.ts";
import { ACCOUNTS } from "./kb/account.ts";
import { SUPPORT } from "./kb/support.ts";
import { POLICIES } from "./kb/policies.ts";
import { NAVIGATION } from "./kb/navigation.ts";

export {
  COMPANY,
  SERVICES,
  OTHER_SERVICES,
  COMING_SOON,
  STORE,
  PRICING,
  FAQS,
  PURCHASE_FLOW,
  PAYMENTS,
  ORDER_TRACKING,
  CANCELLATION,
  REFUNDS,
  ACCOUNTS,
  SUPPORT,
  POLICIES,
  NAVIGATION,
};

function section(title: string, body: string): string {
  return `\n### ${title}\n${body.trim()}\n`;
}

function json(value: unknown): string {
  return JSON.stringify(value);
}

type KBSection = { topic: string; body: string };

function buildAllSections(): KBSection[] {
  const servicesText = SERVICES.map(
    (s) =>
      [
        `## ${s.name} (${s.priceFrom} starting; ${s.attorneyComparison})`,
        `Page: ${s.path}${s.assistantPath ? ` · Helper quiz: ${s.assistantPath}` : ""}`,
        `${s.summary}`,
        `Who it's for: ${s.whoItsFor}`,
        `Documents included: ${s.documentsIncluded.join("; ")}`,
        `Packages: ${s.packages.map((p) => `${p.name} ${p.price} (${p.includes})`).join(" | ")}`,
        s.bulkPricing ? `Bulk pricing: ${s.bulkPricing.join("; ")}` : "",
        s.upsell ? `Upsell: ${s.upsell}` : "",
        "howItWorks" in s && Array.isArray((s as { howItWorks?: string[] }).howItWorks)
          ? `How it works: ${(s as { howItWorks: string[] }).howItWorks.join(" → ")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n")
  ).join("\n\n");

  return [
    {
      topic: "company",
      body: section("COMPANY", json(COMPANY)),
    },
    {
      topic: "services",
      body: section("SERVICES", servicesText) +
        section(
          "OTHER SERVICES & COMING SOON",
          `${OTHER_SERVICES.description}\nComing soon (${COMING_SOON.path}): ${COMING_SOON.items
            .map((i) => `${i.name} (${i.eta})`)
            .join(", ")}. ${COMING_SOON.perks}`
        ),
    },
    {
      topic: "products",
      body: section("STORE & PRODUCTS", json(STORE)),
    },
    {
      topic: "pricing",
      body: section("PRICING RULES", json(PRICING)),
    },
    {
      topic: "faq",
      body: section("FAQ", FAQS.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join("\n\n")),
    },
    {
      topic: "purchase_flow",
      body: section("PURCHASE FLOW", json(PURCHASE_FLOW)),
    },
    {
      topic: "payments",
      body: section("PAYMENTS, TRACKING, CANCELLATION & REFUNDS", json({ ...PAYMENTS, ...ORDER_TRACKING, cancellation: CANCELLATION, refunds: REFUNDS })),
    },
    {
      topic: "accounts",
      body: section("ACCOUNTS & LOGIN", json(ACCOUNTS)),
    },
    {
      topic: "support",
      body: section("SUPPORT & CONTACT", json(SUPPORT)),
    },
    {
      topic: "policies",
      body: section(
        "POLICIES (published summaries — always link the page)",
        POLICIES.map((p) => `${p.name} (${p.path}): ${p.summary} Key points: ${p.keyPoints.join("; ")}.`).join("\n\n")
      ),
    },
    {
      topic: "navigation",
      body: section("SITE NAVIGATION MAP", NAVIGATION.map((n) => `${n.questionType}: ${n.paths.join(", ")}`).join("\n")),
    },
  ];
}

let cachedSections: KBSection[] | null = null;

function getSections(): KBSection[] {
  if (!cachedSections) cachedSections = buildAllSections();
  return cachedSections;
}

/** All available topic keys — use for topic detection and validation. */
export const KB_TOPICS = [
  "company", "services", "products", "pricing", "faq",
  "purchase_flow", "payments", "accounts", "support", "policies", "navigation",
] as const;

export type KBTopic = (typeof KB_TOPICS)[number];

/**
 * Build the grounded knowledge context string.
 * @param topics - Array of topic names to include. Defaults to ALL_TOPICS
 *                 (full KB) when omitted — safe fallback.
 */
export function buildKnowledgeContext(
  topics: readonly string[] = KB_TOPICS,
): string {
  const topicSet = new Set(topics);
  return getSections()
    .filter((s) => topicSet.has(s.topic))
    .map((s) => s.body)
    .join("\n");
}
