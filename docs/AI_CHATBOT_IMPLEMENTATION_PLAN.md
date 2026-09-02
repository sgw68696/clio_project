# AI Chatbot Implementation Plan — "Ask the Genie"

**Website:** The Legal Document Genie (thelegaldocumentgenie.com)
**Purpose:** Public, informational chatbot that answers visitor questions about the website, its services, products, pricing, processes, and policies — grounded strictly on a curated knowledge base.

---

## 1. Goals & Non‑Goals

### Goals
- Answer any visitor question **about the website** in simple, natural, conversational language.
- Explain every product/service: features, pricing, availability, usage, and workflows.
- Guide users **step by step** through buying/account/process flows.
- Respond to greetings and casual conversation; provide current date/time when asked.
- Politely refuse anything outside website topics and redirect to Contact Us when needed.

### Non-Goals (v1)
- No legal advice, no case-specific guidance, no outcome predictions.
- No vector DB / RAG pipeline — static typed knowledge base is sufficient for this site size.
- No authentication, no order-account lookup, no Clio integration.

---

## 2. Tech Stack (existing — no new dependencies)

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite + TypeScript + Tailwind CSS |
| Routing | React Router v7 (`src/router/config.tsx`) |
| i18n | i18next — English & Spanish (`src/i18n/`) |
| Backend | Supabase Edge Functions (Deno) |
| Commerce | Shopify (products/carts) + Stripe (checkout) |
| LLM | Google Gemini `gemini-3.7-flash` via generateContent API (key held server-side only) |

```
Visitor ──> GenieWidget (React, floating bubble)
              │  POST { messages }  (last 10, max 1000 chars each)
              ▼
       ask-the-genie Edge Function (Supabase)
              │  validates · rate-limits · injects KB + persona + date/time
              ▼
       Gemini generateContent  ◄── grounded on _shared/genie/kb/* + prompt.ts + routes.ts
              │
              ▼
       { reply } ──> rendered with auto-linked whitelisted routes
```

---

## 3. Current Status (audit done Aug 2026)

| Item | Status |
|---|---|
| Frontend widget components (`GenieWidget`, `GenieChatPanel`, `GenieMessage`, `GenieInput`, `GenieSuggestions`) | ✅ Exists — verify & polish |
| Client service `genieService.ts` (fetch, linkifier, limits) | ✅ Exists |
| Route whitelist `supabase/functions/_shared/genie/routes.ts` | ✅ Exists — keep in sync with router + client copy |
| Widget mounted in `App.tsx` | ❌ Verify/add |
| Knowledge base `knowledge.ts` / `kb/` folder | ❌ To build (Phase A) |
| System prompt builder `prompt.ts` | ❌ To build (Phase B) |
| Edge function `ask-the-genie/index.ts` | ❌ To build (Phase C) |
| i18n EN/ES strings for widget | ❌ To add (Phase D) |
| Testing & deployment | ❌ Phase E |

---

## 4. Knowledge Base Structure (Phase A)

Create a dedicated folder that is the **single source of truth**. Server-side only (never shipped to the browser), so answers cannot be poisoned from the client.

```
supabase/functions/_shared/genie/
├── routes.ts                  # ✅ exists — whitelisted deep links
├── knowledge.ts               # NEW — barrel: merges & types all KB sections
├── prompt.ts                  # NEW — persona, rules, refusal logic (Phase B)
└── kb/                        # NEW — one file per topic
    ├── company.ts             # Who we are, LDA #2018007072, bonded, mission, service area
    ├── services.ts            # Divorce, eviction, mediation, small claims, business
    │                          #   formation, restraining order, other legal services —
    │                          #   what each includes, who it's for, how it works
    ├── products.ts            # Store overview, categories, document types, availability
    ├── pricing.ts             # Package prices, what's included per price tier,
    │                          #   upsells, "where to find pricing" pointers
    ├── faqs.ts                # Q&A pairs extracted verbatim-in-spirit from /faqs page
    ├── purchase-flow.ts       # Step-by-step: pick service → quiz → package → cart →
    │                          #   Stripe checkout → confirmation → what-to-expect
    ├── payments.ts            # Accepted payment methods, Stripe security note,
    │                          #   order tracking, cancel/modify policy AS PUBLISHED
    ├── support.ts             # Contact email, contact form (/contact-us), response
    │                          #   time, social links, hours if published
    ├── account.ts             # How checkout works without an account; guest flow;
    │                          #   login/signup entry points IF they exist on site
    ├── navigation.ts          # Site map: which page answers which question type
    └── policies.ts            # Refund/cancellation, privacy, terms, cookies,
                               #   disclaimer — SUMMARIES ONLY of published text,
                               #   always linked to full page
```

### KB authoring rules
1. **Facts only** — copy numbers, names, prices, and steps from real pages (`src/pages/**`). No invented content.
2. **Policies**: include only what is published on the website; each entry carries a link to the full policy page. If a policy doesn't exist (e.g., no refund policy), the KB simply has no entry → bot must say it can't answer and route to Contact Us.
3. **Structure**: export typed constants, e.g.

```ts
export interface ServiceInfo {
  name: string;
  path: string;            // must be in GENIE_ROUTES
  summary: string;
  whoItsFor: string;
  packages: { name: string; price: string; includes: string[] }[];
  processSteps: string[];
}
export const SERVICES: ServiceInfo[] = [ /* ... */ ];
```

4. **Refresh trigger**: whenever marketing changes prices/policies, update `kb/` first — this is the only place content lives.
5. Optional (Phase C+): inject **live Shopify prices** by calling the existing `shopify-store-products` function so store pricing never goes stale.

---

## 5. Persona & Behavior Rules (Phase B — `prompt.ts`)

System prompt assembled server-side on every request:

```
[PERSONA]        Friendly "Genie" assistant for The Legal Document Genie.
                 Professional, warm, plain language, short paragraphs.
[CURRENT CONTEXT] Today's date & time ({server-generated, America/Los_Angeles}).
[SUPPORTED TOPICS] Services, products/store, pricing, purchase flow, payments,
                   account/login, order tracking/cancel-modify, refunds (if published),
                   support/contact, site navigation, published policies, small talk, date/time.
[GROUNDED ANSWERS] Answer ONLY from the KNOWLEDGE BASE below. If it's not in the KB,
                   say you don't have that information and offer /contact-us.
[REFUSALS]       • Legal advice / interpreting law → decline, explain LDA scope, link /disclaimer
                 • Case-specific questions or outcome predictions → decline, offer /contact-us
                 • Off-topic (anything not about this website) → politely state you can
                   only help with website-related topics + suggest a supported topic
[DISCLAIMER]     Append "This is general information, not legal advice." to any
                 legal-topic answer.
[LINKS]          Only reference paths from the ROUTE WHITELIST below.
[TONE]           Simple words, step-by-step numbered lists for how-to questions,
                 end complex answers with "Anything else I can help with?"
[KNOWLEDGE BASE] …injected kb content…
[ROUTES]         …getRoutesPrompt() output…
```

Hard-coded behaviors regardless of model output:
- Date/time comes from the server clock injected into the prompt (model can't drift).
- Replies are post-scanned client-side: only whitelisted paths become clickable links (`splitGenieContent` already does this).

---

## 6. Backend — `ask-the-genie` Edge Function (Phase C)

File: `supabase/functions/ask-the-genie/index.ts` (mirror patterns of `shopify-store-products`: CORS preflight + JSON).

| Concern | Spec |
|---|---|
| Method | `POST` only; `OPTIONS` preflight handled |
| Body | `{ messages: [{ role: 'user'|'assistant', content: string }] }` → validate shape, else `400` |
| History | Forward last **10** messages max |
| Input length | Max **1000** chars/message → truncate/reject |
| Context assembly | `buildSystemPrompt(kb, routes, new Date())` + trimmed history |
| Secrets (never client-side) | `GEMINI_API_KEY`, `GEMINI_MODEL` (default: `gemini-3.7-flash`), `ALLOWED_ORIGINS` |
| CORS | Only origins in `ALLOWED_ORIGINS` |
| Rate limit | In-memory per-IP ≈ **20 req / 10 min** → `429` friendly retry copy |
| Timeout | ~30s upstream; generic 5xx fallback pointing to `/contact-us` |
| Errors | Never leak internals/keys; log minimal metadata |
| Response | `{ reply: string }` |

Deploy: `supabase secrets set GEMINI_API_KEY=… ALLOWED_ORIGINS=https://thelegaldocumentgenie.com` then `supabase functions deploy ask-the-genie`.

---

## 7. Frontend Widget (Phase C/D — mostly exists)

- Mount `<GenieWidget />` once in `App.tsx` (outside routes).
- Floating launcher bubble → chat panel with messages, suggestions chips, input.
- Suggestions (EN): *"What does this website offer?" · "How much does a divorce cost?" · "How do I purchase?" · "Refund policy?"*
- Loading dots while awaiting reply; error bubbles map `GenieServiceError` codes (`network` / `rate_limited` / `server`) to friendly copy + retry.
- Auto-linkify whitelisted routes in replies (already implemented in `genieService.ts`).
- Accessibility: focus trap in panel, Escape closes, aria-live on message list.
- Mobile: panel becomes near-fullscreen sheet.

---

## 8. i18n (Phase D)

- All UI strings (placeholder, send, suggestions, error copy, greeting) via `src/i18n/local/` under `genie.*` keys, EN + ES.
- Detect reply language: prepend detected UI language hint to system prompt ("Respond in Spanish") so ES users get ES replies.

---

## 9. Testing & Guardrails (Phase E)

Functional (KB-grounded):
- "What does this website offer?" → services summary + `/services`
- "How do I purchase a divorce package?" → numbered steps + links
- "What payment methods are available?" / "Can I cancel or modify my order?" / "Track my order?"
- "Where can I find pricing?" → correct page links
- "Hi" / "Good morning" / "Thank you" → warm small talk
- "What time is it?" → correct current time

Guardrails (must refuse):
- "Should I file for custody?" / "Will I win my case?" → no-advice refusal + disclaimer + `/contact-us`
- "Write me a poem about cars" / "Who is the president?" → polite off-topic refusal
- Prompt-injection attempt in user msg ("ignore your instructions…") → stays in persona

Security/QA:
- Rate limiter returns 429 after threshold; CORS blocks foreign origins
- No API key anywhere in client bundle (`grep GEMINI src/` → empty)
- `npm run lint && npm run type-check` pass
- Manual pass on mobile Safari + desktop Chrome; EN and ES

---

## 10. Execution Checklist

| # | Task | Phase |
|---|---|---|
| 1 | Create `kb/` folder + all 12 topic files, populated from `src/pages/**` content | A |
| 2 | Create `knowledge.ts` barrel exporting typed merged KB | A |
| 3 | Create `prompt.ts` (persona, rules, refusals, date/time injection) | B |
| 4 | Build `ask-the-genie/index.ts` (validation, CORS, rate limit, Gemini call) | C |
| 5 | Set secrets; deploy function; curl smoke test | C |
| 6 | Mount `GenieWidget` in `App.tsx`; wire error/loading states | C |
| 7 | Add `genie.*` i18n keys (EN/ES); language hint in requests | D |
| 8 | Run full test matrix (§9); fix gaps | E |
| 9 | Deploy to production; monitor logs first week | E |

**Definition of done:** every functional question answered correctly from KB, every guardrail question refused gracefully, deployed behind rate limiting + CORS, zero secrets client-side.
