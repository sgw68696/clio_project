/**
 * Knowledge base barrel — merges all kb/ topics and renders them as a
 * single grounded context string for the Genie system prompt.
 * This is the ONLY content the chatbot may answer from.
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

export function buildKnowledgeContext(): string {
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
    section("COMPANY", json(COMPANY)),
    section("SERVICES", servicesText),
    section(
      "OTHER SERVICES & COMING SOON",
      `${OTHER_SERVICES.description}\nComing soon (${COMING_SOON.path}): ${COMING_SOON.items
        .map((i) => `${i.name} (${i.eta})`)
        .join(", ")}. ${COMING_SOON.perks}`
    ),
    section("STORE & PRODUCTS", json(STORE)),
    section("PRICING RULES", json(PRICING)),
    section("FAQ", FAQS.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join("\n\n")),
    section("PURCHASE FLOW", json(PURCHASE_FLOW)),
    section("PAYMENTS, TRACKING, CANCELLATION & REFUNDS", json({ ...PAYMENTS, ...ORDER_TRACKING, cancellation: CANCELLATION, refunds: REFUNDS })),
    section("ACCOUNTS & LOGIN", json(ACCOUNTS)),
    section("SUPPORT & CONTACT", json(SUPPORT)),
    section(
      "POLICIES (published summaries — always link the page)",
      POLICIES.map((p) => `${p.name} (${p.path}): ${p.summary} Key points: ${p.keyPoints.join("; ")}.`).join("\n\n")
    ),
    section("SITE NAVIGATION MAP", NAVIGATION.map((n) => `${n.questionType}: ${n.paths.join(", ")}`).join("\n")),
  ].join("\n");
}
