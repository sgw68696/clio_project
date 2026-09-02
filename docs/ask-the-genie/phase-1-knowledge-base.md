# Phase 1 — Knowledge Base & Genie Rules

## Objective

Create a server-side single source of truth that grounds all chatbot answers: public website knowledge, the "Genie" persona and rules, and the whitelisted routes it may link to.

## Files to Create

| File | Purpose |
|---|---|
| `supabase/functions/_shared/genie/knowledge.ts` | Structured public knowledge: services (divorce, eviction, mediation, small claims, business formation, restraining order, other legal services), process flows, quiz/assistant flows, store overview, FAQ content (from `/faqs`), policy summaries (privacy, terms, disclaimer, cookies), LDA registration/bond facts, contact info (email, socials) |
| `supabase/functions/_shared/genie/prompt.ts` | System-prompt builder: "Genie" persona, supported-topics list, refusal rules, mandatory legal disclaimer, redirect-to-Contact-Us rule, tone/length constraints |
| `supabase/functions/_shared/genie/routes.ts` | Whitelisted deep links with labels/descriptions so replies cite valid URLs only |

## Files to Modify

- None

## Main Tasks

1. **Knowledge extraction** — Extract and normalize public content from existing pages (`src/pages/**`) into `knowledge.ts`:
   - Services: divorces, evictions, mediations, small claims, business formation, restraining order, other legal services
   - Process flows: assistant/quiz journeys and what users should expect
   - Store overview and product categories
   - FAQ content from `src/pages/faqs`
   - Policy summaries: privacy policy, terms & conditions, disclaimer, cookies policy
   - Business facts: LDA #2018007072, bonded status, contact email, social links
   - Keep all content factual, public, and non-advisory
2. **Persona & rules** (`prompt.ts`):
   - Persona: friendly "Genie" assistant for The Legal Document Genie
   - Supported topics: services, pricing, process, FAQs, store/products, policies, contact info
   - Refusal rules:
     - No legal advice or interpretation of law
     - No case-specific guidance or outcome predictions
     - No off-topic answers
   - Mandatory disclaimer on legal-topic answers: "Not legal advice — LDA #2018007072"
   - Escalation: redirect to `/contact-us` or `info@thelegaldocumentgenie.com` when a request cannot be answered
   - Response style: concise, plain language, include relevant deep links
3. **Route whitelist** (`routes.ts`) — Match `src/router/config.tsx` exactly; include at minimum:
   `/`, `/services`, `/divorces`, `/evictions`, `/mediations`, `/small-claims`, `/business-formation`, `/restraining-order`, `/store`, `/faqs`, `/contact-us`, `/about-us`, `/what-we-do`, `/why-us`

## Expected Result

Static, typed knowledge modules importable by the edge function with zero runtime dependencies. All grounding content lives in one place and can be updated without touching backend logic.
