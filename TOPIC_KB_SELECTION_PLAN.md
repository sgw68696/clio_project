# Implementation Plan — Topic-Based KB Selection (Token Reduction)

**Goal:** Cut the ~7,200-token system prompt down to ~1,500-2,000 tokens by sending only the relevant knowledge-base sections — solving the Groq/Gemini TPM-429 on the **free tier** (no plan upgrade).

**Single deploy:** This change + the earlier model/timeout fix get pushed together.

---

## Current Problem (from your logs)

```
Request = ~7,231 tokens (full 12 KB sections)
Groq compound-mini  70K TPM → ~9 req/min  (BEFORE, worse with gpt-oss-120b's 8K)
Gemini free tier    ~8-15K TPM → ~1-2 req/min ← trips gemini_429
```

Sending the **whole** KB every request is the root cause. Topic selection fixes it.

---

## Design Overview

```
                     ┌─────────────────────────────┐
  user query ──────> │ ask-the-genie/index.ts      │
                     │  1. Detect topic(s)         │
                     │  2. Select relevant KB secs │
                     │  3. Build REDUCED prompt    │
                     └──────────────┬──────────────┘
                                    │  ~1.5-2K tokens (instead of 7.2K)
                                    ▼
                     ┌─────────────────────────────┐
                     │  AI provider (Groq→Gemini)  │
                     └─────────────────────────────┘
```

---

## Files to Change (all server-side, no DB, no plan)

| # | File | Change |
|---|---|---|
| 1 | `_shared/genie/knowledge.ts` | Split KB into named, individually-selectable sections; add `buildKnowledgeContext(selectedTopics)` |
| 2 | `_shared/genie/prompt.ts` | Accept a `userQuery`; detect topic(s); call KB builder with only matching sections |
| 3 | `ask-the-genie/index.ts` | (already done) pass `userQuery` to prompt builder |

---

## Step 1 — `knowledge.ts`: Section-based KB

**Current:** `buildKnowledgeContext(): string` returns one big string of all sections.

**New:** Return a map `{ topicName: string }`, and let the caller pick sections.

```typescript
// knowledge.ts (new structure)
type KBSection = { topic: string; body: string };
const SECTIONS: KBSection[] = []; // built ONCE (cached) at module load

// Keyed access — includes ONLY the requested topics
export function buildKnowledgeContext(
  topics: string[] = ALL_TOPICS   // default: all (fallback)
): string {
  return SECTIONS
    .filter(s => topics.includes(s.topic))
    .map(s => s.body)
    .join("\n");
}

// Public list of available topics for the detector
export const KB_TOPICS = ["company","services","products","pricing","faq",
  "purchase_flow","payments","accounts","support","policies","navigation"] as const;
```

Each section's body is the existing `section(...)` output, tagged with its topic.

---

## Step 2 — `prompt.ts`: Topic detection + reduced prompt

Add a lightweight keyword matcher (no AI, no DB — pure string matching):

```typescript
// prompt.ts
import { buildKnowledgeContext, KB_TOPICS } from "./knowledge.ts";

const TOPIC_KEYWORDS: Record<string, string[]> = {
  pricing:   ["price","cost","how much","package","fee","charge","pay","$"],
  services:  ["service","divorce","eviction","mediation","small claim",
              "business formation","restraining order","what do you offer"],
  purchase_flow: ["buy","purchase","order","checkout","cart","how do i start","process"],
  payments:  ["payment","pay","card","stripe","affirm","klarna","refund","cancel"],
  support:   ["contact","support","email","phone","reach","hours","help"],
  account:   ["account","login","sign","register","password"],
  policies:  ["policy","refund policy","privacy","terms","disclaimer","cookie"],
  faq:       ["faq","question"],
  navigation:["where","page","find","link","navigate"],
  company:   ["company", "about","who","mission","what is this"],
  products:  ["product","store","buy","document product"],
};

// Determine which topics match the user query
function detectTopics(query: string): string[] {
  const q = query.toLowerCase();
  const hits = KB_TOPICS.filter(topic =>
    (TOPIC_KEYWORDS[topic] ?? []).some(kw => q.includes(kw.toLowerCase()))
  );
  // Always include core essentials + anything matched
  return hits.length ? hits : ["services","pricing","faq","support"];
}

export function buildSystemPrompt(now: Date, userQuery?: string): string {
  // Base sections that should ALWAYS be present (identify + refuse scope)
  const baseTopics = ["company"];  // company has identity; keep it small
  const selected = userQuery
    ? Array.from(new Set([...baseTopics, ...detectTopics(userQuery)]))
    : [...ALL_TOPICS];             // no query → full KB (safe fallback)

  const knowledge = buildKnowledgeContext(selected);
  const routes = getRoutesPrompt();
  // ... same template as now, but `${knowledge}` is now reduced
}
```

---

## Step 3 — `index.ts`: pass the query

Already partially done earlier; wire the query through:

```typescript
// ask-the-genie/index.ts (refactor)
const userQuery = messages[messages.length - 1]?.content ?? "";
const systemPrompt = buildSystemPrompt(new Date(), userQuery);
```

---

## Token Savings Estimate

| Section | Est. tokens | Selected? |
|---|---|---|
| company | ~100 | ✅ always |
| services | ~1,200 | ✅ when services asked |
| pricing | ~400 | ✅ when pricing asked |
| faq | ~700 | ✅ when faq asked |
| purchase_flow | ~300 | only when process asked |
| payments | ~250 | only when payment asked |
| policies | ~300 | only when policy asked |
| navigation | ~150 | only when nav asked |
| ... | | |

**Typical question ("How much does a divorce cost?")** → hits `pricing` + `services` + `company` ≈ **1,700 tokens** vs. **7,200 now** → **~76% reduction**.

| Metric | After (compound-mini, 70K TPM) | After (Gemini free ~12K TPM) |
|---|---|---|
| Requests/min | ~40/min | **~7/min** ✅ (no more gemini_429 for normal usage) |
| Tokens/request | ~1,700 | ~1,700 |

---

## Testing Plan (no deploy needed to test locally)

| # | Query | Expected selected topics | Prompt size |
|---|---|---|---|
| 1 | "How much does a divorce cost?" | pricing, services, company | ~1.7K |
| 2 | "Do you offer mediation?" | services, company | ~1.3K |
| 3 | "What's your refund policy?" | policies, payments, company | ~700 |
| 4 | "How do I contact you?" | support, company | ~250 |
| 5 | "Hello" | company (base) | ~150 |
| 6 | "Legal advice?" | company (refusal) | ~150 |

Write a small local Deno script to print `buildSystemPrompt(new Date(), query).length` and verify sizes.

---

## Deployment (single push, includes model+timeout+this)

```bash
# sync this machine's final files (knowledge.ts, prompt.ts, index.ts) to the other machine
# then, on that machine:
cd <path-to-clio_project>
supabase functions deploy ask-the-genie
```

Dashboard deploy (if you prefer) → Edge Functions → ask-the-genie → Deploy (upload the local file).

---

## Safety / Free-tier Guarantee

- **No** DB, **no** plan upgrade, **no** external service.
- Pure string matching — deterministic, no AI involved in detection.
- Fallback: if no topic matches, returns core sections (never empty) so the bot still refuses gracefully for off-topic/legal queries.
