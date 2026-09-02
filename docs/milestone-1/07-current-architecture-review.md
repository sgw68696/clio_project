# M1 — Current Architecture Review & Gap Analysis

> **Milestone 1, Deliverable 7** — Review the current Shopify, Clio, and Make.com architecture and identify gaps for Ask the Genie implementation.

---

## 1. Current Technology Stack

| Layer | Current State | Version/Details |
|---|---|---|
| **Frontend** | React + Vite + TypeScript + Tailwind | React 19.1, Vite 8, TS 5.8, Tailwind 3.4 |
| **Routing** | React Router v7 | ~38 routes defined |
| **i18n** | i18next + browser language detector | EN + ES (genie keys only) |
| **Backend** | Supabase Edge Functions (Deno) | 2 functions: ask-the-genie, shopify-store-products |
| **Database** | Supabase Postgres | No tables, no migrations, no RLS |
| **AI** | Gemini 3.7 Flash + Groq fallback | Direct REST API calls |
| **Commerce** | Shopify Storefront API | Product catalog, cart, hosted checkout |
| **Auth** | None | No login system exists |
| **Automation** | Make.com (assumed) | Existing workflows (details needed) |
| **Legal Practice Mgmt** | Clio | Client/matter management (details needed) |
| **CRM** | HubSpot (mentioned in project doc) | Details needed |
| **Hosting** | Readdy.ai | Static site hosting |

---

## 2. What Already Exists (Working)

### 2.1 Public Genie Chatbot ✅

**Status:** Fully built and operational

**Components:**
- Frontend widget (6 React components in `src/components/feature/genie/`)
- Edge Function (`supabase/functions/ask-the-genie/index.ts`)
- Knowledge base (12 topic files in `supabase/functions/_shared/genie/kb/`)
- System prompt builder (`prompt.ts`)
- Route whitelist (`routes.ts`)
- Bilingual support (EN/ES via i18n)
- Rate limiting (20 req / 10 min per IP)
- Error handling and retry logic

**Capabilities:**
- Answers questions about services, pricing, process, policies
- Provides navigation links to relevant pages
- Refuses legal advice questions (with disclaimer)
- Escalates to Care Team when needed
- Matches visitor's language (EN or ES)

**What's Missing for M2-M3:**
- pgvector-based retrieval (currently static KB in prompt)
- AI provider abstraction (currently hardcoded Gemini/Groq)
- Structured logging
- Conversation history storage
- Client-specific context (Personal Genie)

### 2.2 Commerce Flow ✅

**Status:** Fully built and operational

**Components:**
- Store page with product grid (fetched from Shopify)
- Cart context + CartDrawer component
- Checkout flow (Shopify hosted checkout)
- Interactive assistants/quizzes (divorce, eviction, RO, small claims, business formation)
- Product lookup edge function (`shopify-store-products`)

**What's Missing for Journey Tracking:**
- No webhook from Shopify → Supabase on purchase
- No sync of order status to journey tracking
- No link between Shopify order and client matter

### 2.3 Bilingual Support ✅

**Status:** Partially built (genie keys only)

**Components:**
- i18next setup with EN + ES locale files
- `genie.ts` locale files with 25+ keys
- Browser language auto-detection

**What's Missing:**
- Auth-related i18n keys (login, signup, error messages)
- Dashboard i18n keys
- Full site translation (currently only genie widget is translated)

---

## 3. What Does NOT Exist (Gaps)

### 3.1 Authentication & Login 🔴

**Current state:** No login system. The KB explicitly states "There is no username/password login for browsing or buying."

**What needs to be built (M3):**
- Supabase Auth integration (email/password + magic link)
- Login page (`/login`)
- Signup page (`/signup`)
- Forgot password page
- Auth context provider (React)
- Protected route wrapper
- Session management (JWT in httpOnly cookie)
- Role-based access control (client/staff/admin)
- Cross-site login (EN + ES share one Supabase project)

**Effort estimate:** Medium (3-5 days)

### 3.2 Database & Schema 🔴

**Current state:** No tables, no migrations, no SQL files. The Supabase project exists but has zero database objects.

**What needs to be built (M2-M3):**
- 12+ database tables (clients, matters, journey_stages, milestones, etc.)
- pgvector extension + knowledge base table
- Row Level Security policies on all tables
- Auth helper functions
- Performance indexes
- Migration files

**Effort estimate:** High (5-7 days)

### 3.3 Journey Tracking 🔴

**Current state:** No journey tracking. No tables, no schema, no sync from external systems.

**What needs to be built (M3-M5):**
- Journey tracking schema (12 tables)
- Clio → Make.com → Supabase sync workflow
- Shopify → Supabase sync workflow
- HubSpot → Supabase sync workflow
- Journey stage management logic
- Milestone tracking logic
- Staff dashboard (React)

**Effort estimate:** High (7-10 days)

### 3.4 AI Provider Abstraction 🔴

**Current state:** Gemini and Groq hardcoded in `ask-the-genie/index.ts`. No abstraction layer. Switching to Claude requires code changes.

**What needs to be built (M2):**
- Provider interface (`AIProvider`)
- Gemini provider implementation
- Groq provider implementation
- Claude provider implementation (for production)
- Provider factory (reads env to pick provider)
- Retry/backoff logic extracted to shared module

**Effort estimate:** Medium (2-3 days)

### 3.5 RAG Pipeline 🔴

**Current state:** Entire knowledge base is embedded as a string in the system prompt. Works for ~200 FAQ items but won't scale.

**What needs to be built (M2):**
- `genie_knowledge_base` table with pgvector
- KB embedding script (reads 12 topic files → embeds → inserts)
- Retrieval function (query → embedding → similarity search → top-K)
- Updated prompt builder using retrieved context

**Effort estimate:** Medium (3-4 days)

### 3.6 Conversation Storage 🔴

**Current state:** Conversations are ephemeral. No history is stored. Client must repeat themselves if they return.

**What needs to be built (M2-M3):**
- `genie_conversations` table
- `genie_messages` table
- Conversation creation logic
- Message insertion logic
- History retrieval for context window
- Escalation summary generation

**Effort estimate:** Low-Medium (2-3 days)

### 3.7 Escalation Workflow 🔴

**Current state:** Genie has escalation logic (redirects to /contact-us) but no integration with Clio/Make.com for actual handoff.

**What needs to be built (M6):**
- `genie_escalations` table
- Make.com webhook integration
- Clio task creation on escalation
- Conversation summary generation
- Staff notification workflow
- Dashboard integration

**Effort estimate:** Medium (3-4 days)

### 3.8 Staff Dashboard 🔴

**Current state:** No dashboard. Staff currently uses Clio for everything.

**What needs to be built (M6):**
- Dashboard React app (or pages within existing app)
- Client list view
- Matter detail view
- Journey stage management
- Task management
- Escalation management
- Deep links to Clio/Shopify/HubSpot

**Effort estimate:** High (5-7 days)

### 3.9 Structured Logging 🔴

**Current state:** Basic `console.log`/`console.error` in Edge Functions. No structured logging, no log aggregation.

**What needs to be built (M2):**
- Logger module (JSON-formatted logs)
- Request logging (timestamp, IP, status, duration)
- AI provider call logging (provider, model, tokens, latency)
- Auth event logging
- Error logging with error codes

**Effort estimate:** Low (1-2 days)

### 3.10 Secrets Management 🔴

**Current state:** Secrets managed via Supabase CLI env. No validation, no documentation.

**What needs to be built (M2):**
- Secrets validation helper (checks required keys at startup)
- Environment variables documentation
- Secrets audit (no keys in source code or frontend)

**Effort estimate:** Low (0.5-1 day)

---

## 4. External System Integration Details Needed

### 4.1 Clio Integration

**Questions that need answers:**

| # | Question | Why It Matters |
|---|---|---|
| 1 | What Clio plan are you on? (Manage, Grow, etc.) | Determines API availability |
| 2 | What data fields exist in Clio for each client/matter? | Defines sync mapping |
| 3 | Does Clio have webhook support for matter status changes? | Determines sync mechanism |
| 4 | What is the current Make.com → Clio workflow? | Existing automations to reuse |
| 5 | How many matters are active at any time? | Database sizing |
| 6 | What is the matter lifecycle in Clio ( statuses)? | Maps to journey stages |
| 7 | Is there a Clio API key already configured? | Determines setup effort |

### 4.2 Make.com Integration

**Questions that need answers:**

| # | Question | Why It Matters |
|---|---|---|
| 1 | What Make.com plan are you on? | Determines operation limits |
| 2 | What existing Make.com scenarios are running? | Reuse vs. build new |
| 3 | Is Make.com already connected to Clio? | Integration complexity |
| 4 | Is Make.com already connected to Shopify? | Integration complexity |
| 5 | Is Make.com already connected to HubSpot? | Integration complexity |
| 6 | How many operations/month are currently used? | Capacity planning |
| 7 | Are there existing webhooks configured? | Sync trigger mechanism |

### 4.3 Shopify Integration

**Questions that need answers:**

| # | Question | Why It Matters |
|---|---|---|
| 1 | Is there a webhook from Shopify → Make.com on order creation? | Determines if purchase sync exists |
| 2 | What Shopify plan are you on? | Webhook availability |
| 3 | How many orders/month? | Sync volume |
| 4 | Are order statuses tracked in Shopify? | Journey stage mapping |
| 5 | Is the Shopify Storefront API token still active? | Current integration health |

### 4.4 HubSpot Integration

**Questions that need answers:**

| # | Question | Why It Matters |
|---|---|---|
| 1 | Is HubSpot currently in use? | Determines if integration is needed |
| 2 | What HubSpot plan? | API availability |
| 3 | What data is in HubSpot? (leads, contacts, deals) | Sync mapping |
| 4 | Is Make.com already connected to HubSpot? | Integration complexity |

---

## 5. Existing Codebase Architecture

### 5.1 Frontend File Structure

```
src/
  App.tsx                    → Root component (I18nextProvider, Router, Cart, Genie)
  router/config.tsx          → ~38 route definitions
  pages/                     → 35 page directories
    home/                    → Landing page
    store/                   → Product catalog (Shopify)
    checkout/                → Divorce checkout (Readdy form)
    divorce-assistant/       → Interactive quiz
    eviction-assistant/      → Service page
    eviction-quiz/           → Interactive quiz
    small-claims/            → Service + quiz
    business-formation/      → Service + quiz
    restraining-order/       → Service page
    restraining-order-quiz/  → Interactive quiz
    contact-us/              → Contact form
    faqs/                    → FAQ page
    about-us/                → Company info
    login/                   → DOES NOT EXIST
    signup/                  → DOES NOT EXIST
    dashboard/               → DOES NOT EXIST
  components/
    feature/
      genie/                 → 6 chatbot components
      Navbar/                → Navigation bar
      Footer/                → Site footer
      CartDrawer/            → Slide-out cart
      CookieConsent/         → Cookie banner
      NewsletterPopup/       → Email signup
      StickyServiceCTA/      → Floating CTA
  hooks/
    useCart.tsx               → Cart context + operations
  i18n/
    local/en/genie.ts        → English genie strings
    local/es/genie.ts        → Spanish genie strings
  lib/                        → DOES NOT EXIST (needs auth module)
```

### 5.2 Edge Function Structure

```
supabase/functions/
  ask-the-genie/
    index.ts                  → 274 lines, monolithic handler
  shopify-store-products/
    index.ts                  → 381 lines, Shopify API wrapper
  _shared/
    genie/
      prompt.ts              → System prompt builder
      knowledge.ts           → KB barrel + context builder
      routes.ts              → Route whitelist
      kb/                    → 12 topic files
    auth/                    → DOES NOT EXIST
    ai/                      → DOES NOT EXIST
  .env                       → GEMINI_API_KEY, GEMINI_MODEL
```

### 5.3 Build & Deploy

| Tool | Config | Notes |
|---|---|---|
| Vite | `vite.config.ts` | Build to `out/` directory |
| TypeScript | `tsconfig.app.json` | Strict mode loosely configured |
| ESLint | `eslint.config.ts` | Custom route-element rule |
| Tailwind | `tailwind.config.ts` | Standard config |
| Supabase CLI | `supabase/` directory | Linked to project, no migrations yet |

---

## 6. Gap Summary & Priority

| Gap | Priority | Milestone | Effort | Dependencies |
|---|---|---|---|---|
| Authentication system | CRITICAL | M3 | 3-5 days | None |
| Database schema + RLS | CRITICAL | M3 | 5-7 days | M1 architecture approval |
| AI provider abstraction | HIGH | M2 | 2-3 days | None |
| RAG pipeline (pgvector) | HIGH | M2 | 3-4 days | pgvector extension |
| Conversation storage | HIGH | M2-M3 | 2-3 days | Database schema |
| Structured logging | MEDIUM | M2 | 1-2 days | None |
| Secrets validation | MEDIUM | M2 | 0.5-1 day | None |
| Journey tracking schema | CRITICAL | M3 | 5-7 days | M1 taxonomy approval |
| Clio → Supabase sync | HIGH | M4 | 3-4 days | Clio API access, Make.com |
| Shopify → Supabase sync | MEDIUM | M4 | 2-3 days | Shopify webhooks |
| Staff dashboard | HIGH | M6 | 5-7 days | Database schema, auth |
| Escalation workflow | HIGH | M6 | 3-4 days | Make.com, Clio integration |
| Bilingual auth flows | MEDIUM | M3 | 1-2 days | Auth system |
| Personal Genie context | CRITICAL | M8 | 5-7 days | Auth, journey tracking, RAG |

---

## 7. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Clio API access not configured | Medium | High | Identify and configure API key in M1 |
| Make.com scenarios need rebuilding | Medium | Medium | Audit existing scenarios early |
| Supabase Free tier insufficient | Low | Medium | Monitor usage; plan Pro upgrade |
| Shopify webhooks not configured | Medium | Low | Configure in M4 (after M1 approval) |
| HubSpot integration not needed | Low | Low | Confirm with stakeholder |
| pgvector performance on Free tier | Low | Medium | Test with KB size; upgrade if needed |
| Auth migration breaks existing flow | Low | High | Auth is additive; no existing login to break |

---

## 8. Action Items for Stakeholder

| # | Item | Needed By | Owner |
|---|---|---|---|
| 1 | Confirm Clio API key and access level | End of Week 1 | Stakeholder |
| 2 | List existing Make.com scenarios | End of Week 1 | Stakeholder |
| 3 | Confirm Shopify webhook configuration | End of Week 1 | Stakeholder |
| 4 | Confirm if HubSpot is in use | End of Week 1 | Stakeholder |
| 5 | Provide Clio matter statuses for journey mapping | End of Week 1 | Stakeholder |
| 6 | Confirm data retention requirements | Before M4 | Stakeholder + Legal |
| 7 | Identify initial admin and staff accounts | Before M3 | Stakeholder |
| 8 | Confirm Spanish website domain/URL | Before M3 | Stakeholder |
| 9 | Provide bilingual FAQ content for review | Start of Week 1 | Content team |
| 10 | Identify third-party security reviewer | Before Week 10 | Stakeholder |

---

## 9. Sign-Off Checklist

- [ ] Current architecture reviewed and documented
- [ ] Gaps identified and prioritized
- [ ] External system integration questions submitted to stakeholder
- [ ] Action items assigned and deadlines confirmed
- [ ] Risk assessment reviewed
- [ ] Codebase architecture documented for team reference

---

**Document Status:** Draft — Pending Stakeholder Review
**Owner:** Engineering Lead
**Review By:** End of Week 1
