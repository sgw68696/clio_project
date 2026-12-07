# FinalWorkflow.md

**Project:** The Legal Document Genie (`thelegaldocumentgenie.com`)
**Purpose of this document:** authoritative handoff for the next Claude session, focused on designing and building the **Personal Genie** chatbot.
**Last verified:** against `Updated_Workflow/ALL_TABLE.sql` (current live schema), current source tree, and current SQL migration files.

---

## 1. How to read this document

This file is the single place that separates **what is true right now** from **what was planned**. The repository has accumulated a large amount of historical Markdown that contradicts itself and the live database.

**Trust order — highest to lowest:**

1. **Owner clarifications** (stated verbally, restated in §2). These override every file on disk.
2. **`Updated_Workflow/ALL_TABLE.sql`** — the current live database schema.
3. **Actual source code** in `src/` and `supabase/functions/`.
4. **Applied SQL** in `SUPABASE_*.sql`, `migrations/`, `supabase/migrations/`.
5. **`Updated_Workflow/GENIE_JOURNEY_UPDATED_FLOW.md`** and `UPDATED_GENIE_JOURNEY_IMPLEMENTATION_PLAN.md` — latest intent.
6. **`doc/` and `docs/`** — specifications, many superseded. Historical reference only.
7. **`SUPABASE_EXISTING_SCHEMA.sql`** — older baseline. **Stale. Do not use.**

Never write code against a table, column, or enum that is not in §6 of this document without confirming it exists in `ALL_TABLE.sql`.

---

## 2. Confirmed current status (owner statements — authoritative)

| Topic | Confirmed state |
|---|---|
| Roles | **Only `admin` and `client`.** There is **no Staff role.** |
| Authentication | **Complete.** Sign-up, sign-in, password reset, email change, profile, delete account. |
| MFA | **Complete and enforced** for both clients and admins. |
| Genie Journey completion | **~80%**, measured **excluding** the Personal Genie chatbot. |
| Remaining journey work | **Cleanup and enhancement only.** No structural rework. |
| UI/UX | **Explicitly deferred.** Out of scope for the current phase. Do not restyle. |
| Current focus | Design and implement the **Personal Genie**. |

> **Critical warning about `staff`.** A `public.staff` **table still exists** in the live database, and a SQL helper is still named `is_staff_mfa()`. Neither means a Staff role exists. See §5. The table is a legacy concierge-directory artifact. Treat any doc describing a Staff *role*, *login*, or *portal* as obsolete.

---

## 3. Tech stack

**Frontend**
- React 19, Vite, TypeScript, React Router
- Tailwind CSS
- i18next — English (`en`) and Spanish (`es`); `clients.preferred_language` is constrained to `en | es`

**Backend**
- Supabase Auth (email/password, JWT, AAL)
- Supabase Postgres with Row Level Security
- Supabase Edge Functions (Deno)

**Integrations**
- **Shopify** Storefront API — cart, product pages, cart attributes carrying `genie_id`
- **Make.com** — order → matter ingestion
- **Clio** — document drafting; forms completed outside this app
- **SendGrid** — `send-journey-email` Edge Function exists but is **deferred**
- **Gemini** — LLM provider behind an abstraction layer

**Environment:** `.env` contains only `VITE_PUBLIC_SUPABASE_URL` and `VITE_PUBLIC_SUPABASE_ANON_KEY`. No secrets are committed.

---

## 4. Architecture overview

```
Public marketing site  ──▶  ask-the-genie Edge Function (public, unauthenticated)
                                        │
                                        ▼
                              Gemini via _shared/ai provider
                                        │
                          static KB: _shared/genie/knowledge.ts

Authenticated client  ──▶  Supabase session (aal2 required)
                                        │
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
              client journey      documents           ask-the-genie
              pages                pages               (currently still
                  │                   │                 the PUBLIC bot)
                  ▼                   ▼
              RLS-scoped reads/writes on journey_stages, matters,
              documents, missing_information, consumer_status,
              genie_conversations, genie_messages, callback_requests

Admin (aal2)  ──▶  admin journey workbench ──▶  recordStage, correctIntakeLink,
                                                   updateMatterType, addMissingItem,
                                                   resolve/reopen/remove
                                        │
                                        ▼
                              sync_consumer_status() trigger
```

**Two important structural facts:**

1. **Database triggers own denormalized state.** `journey_stages` writes drive `consumer_status` via `sync_consumer_status()`. `missing_information` writes drive `consumer_status.missing_items_count` via `sync_missing_count()`. Matter inserts auto-create a `consumer_status` row via `init_consumer_status()`. `make_order_tracking` writes propagate to matters via `sync_make_order_to_matter()`. Application code must **not** duplicate this logic.

2. **The client Genie page is a scaffold, not the Personal Genie.** `src/pages/client/genie/page.tsx` calls the **public, unauthenticated** `ask-the-genie` function. See §9.

---

## 5. Authentication, roles, and MFA

### Role resolution
`public.get_user_role()` reads **`raw_app_meta_data.role`**, defaulting to `'client'`. Set via Supabase Admin API, never from client input.

**Exactly two roles exist:** `client`, `admin`.

### Helper functions (`SUPABASE_RLS_JOURNEY.sql`)

| Function | Purpose |
|---|---|
| `public.get_user_role()` | Returns `'client'` or `'admin'` from `raw_app_meta_data.role`. Default `'client'`. |
| `public.is_admin()` | `get_user_role() = 'admin'`. **Preferred** new helper. |
| `public.is_staff_or_admin()` | **Legacy name.** Returns true only for `admin`. Do not use in new code — use `is_admin()`. |
| `public.is_staff_mfa()` | **Legacy name.** Admin check **plus** `auth.jwt() ->> 'aal' = 'aal2'`. Still the function referenced by existing RLS policies. |
| `public.get_client_id_for_user()` | Maps `auth.uid()` → `clients.user_id`. |

### MFA
- Enforced at three layers: **RLS** (`is_staff_mfa()` requires `aal2`), **route guards** (`src/lib/aal-guard.ts`, `RequireAdmin`, `RequireClient`), and **commerce guard** (`checkoutGenieIdGuard`).
- `src/lib/auth.ts` exposes the full TOTP lifecycle: `getMFAGateState()`, `enrollTOTP()`, `verifyTOTP()`, `challengeAndVerify()`, `listMFAMethods()`, `unenrollMFA()`, plus recovery-code handling.
- `getMFAGateState()` returns `'none' | 'setup' | 'verify' | 'ok'`. **This is the canonical MFA check — always use it.**
- `checkoutGenieIdGuard()` correctly halts on `gate !== 'ok'` before ever reading `genie_id`. This was a real vulnerability earlier and is now fixed; do not regress it.

---

## 6. Live database schema

Source: `Updated_Workflow/ALL_TABLE.sql`. **12 tables.** This section is the contract.

### 6.1 `clients`
Primary key is `user_id` (FK → `auth.users`, `ON DELETE CASCADE`). This is the identity bridge.

| Column | Type | Notes |
|---|---|---|
| `user_id` | `uuid` | **PK**, FK → `auth.users` |
| `email` | `text` | nullable |
| `display_name` | `text` | nullable |
| `status` | `text` | default `'active'` |
| `created_at` / `updated_at` | `timestamptz` | `updated_at` trigger |
| `external_id` | `text` | nullable, partial unique index |
| `first_name` / `last_name` | `text` | nullable |
| `preferred_language` | `text` | **CHECK `in ('en','es')`**, default `'en'` |
| `phone` | `text` | nullable |
| `shopify_email` | `text` | nullable |
| `shopify_customer_id` | `text` | nullable |
| `genie_id` | `text` | **NOT NULL**, default `gen_random_uuid()::text`, unique. **Immutable** — protected by trigger `clients_genie_id_immutable`. |
| `clio_contact_id` | `text` | nullable, partial unique index |
| `last_login_at` | `timestamptz` | nullable |

`genie_id` is the Shopify↔Clio↔app correlation key. It is **write-once, never rotated**. Any Personal Genie design must treat it as a stable public identifier.

### 6.2 `matters`
The core legal case record. **This table has been deliberately slimmed — several columns referenced in older docs no longer exist.**

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `client_id` | `uuid` | FK → `clients.user_id`, `ON DELETE CASCADE` |
| `matter_type` | `text` | NOT NULL, **editable by admin** |
| `service_tier` | `text` | Nullable; **CHECK `in ('Basic','Essential','Signature')`** when non-null. Derived from recognized `service_name` package labels by `supabase/migrations/20261028100000_derive_matter_service_tier.sql`; unknown labels remain unclassified. |
| `intake_status` | `text` | **CHECK `in ('not_started','in_progress','completed')`**, default `'not_started'` |
| `status` | `text` | default `'pending'` (no CHECK constraint) |
| `created_at` / `updated_at` | `timestamptz` | `updated_at` trigger |
| `service_name` | `text` | nullable, display label |
| `intake_url` | `text` | nullable, **CHECK `~* '^https://'`**, `NOT VALID` |
| `intake_submitted_at` | `timestamptz` | nullable, written only by `mark_intake_submitted()` |
| `completed_at` | `timestamptz` | nullable |
| `clio_matter_created_at` | `timestamptz` | nullable |

**Columns that NO LONGER EXIST** (do not reference them): `matter_number`, `clio_matter_id`, `clio_grow_id`, `shopify_order_id`, `shopify_order_at`, `shopify_product_id`, `assigned_staff_id`. Any doc or code mentioning these is stale. The `src/lib/intake-submissions.ts` comments confirm the `matter_number` drop.

### 6.3 `journey_stages`
The heart of the journey.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `matter_id` | `uuid` | FK → `matters.id`, `ON DELETE CASCADE` |
| `stage` | `text` | **CHECK: one of the nine stage names** (§7) |
| `status` | `text` | **CHECK `in ('current','completed','upcoming')`**, default `'current'` |
| `details` | `jsonb` | default `'{}'` |
| `entered_at` | `timestamptz` | default `now()` |
| `exited_at` | `timestamptz` | nullable |
| `notes` | `text` | nullable |
| `updated_by` | `text` | default `auth.uid()::text`, set by trigger |

Triggers: `journey_stages_set_updated_by()` (BEFORE INSERT) and `sync_consumer_status()` (AFTER INSERT / UPDATE OF stage, status, details).

### 6.4 `consumer_status`
Denormalized read model, kept in sync by trigger. **Read-optimized; do not write directly from the app.**

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `client_id` | `uuid` | FK → `clients.user_id`, CASCADE |
| `matter_id` | `uuid` | FK → `matters.id`, `SET NULL`, **partial unique index** when non-null |
| `current_stage` | `text` | **CHECK: same nine stage names**, nullable |
| `service_tier` | `text` | nullable |
| `preferred_language` | `text` | default `'en'` |
| `last_status` | `text` | nullable |
| `next_step` | `text` | nullable |
| `next_step_due` | `timestamptz` | nullable |
| `missing_items_count` | `integer` | default `0`, trigger-maintained |
| `details` | `jsonb` | default `'{}'` |
| `last_contact_at` | `timestamptz` | nullable |
| `assigned_concierge` | `text` | nullable |
| `created_at` / `updated_at` | `timestamptz` | |

### 6.5 `missing_information`
Admin-requested items from the client.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `matter_id` | `uuid` | FK → `matters.id`, CASCADE |
| `item` | `text` | NOT NULL, the request text |
| `status` | `text` | **CHECK `in ('pending','submitted','received','waived')`**, default `'pending'` |
| `requested_at` | `timestamptz` | default `now()` |
| `received_at` | `timestamptz` | nullable |
| `notes` | `text` | nullable |
| `client_response` | `text` | nullable |
| `submitted_at` | `timestamptz` | nullable |
| `attachment_url` / `attachment_name` / `attachment_type` | `text` | nullable |

Trigger `sync_missing_count()` maintains `consumer_status.missing_items_count`.

### 6.6 `documents`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `matter_id` | `uuid` | FK → `matters.id`, CASCADE |
| `name` | `text` | NOT NULL |
| `status` | `text` | **CHECK `in ('not_started','in_progress','info_needed','prepared')`**, default `'not_started'` |
| `last_updated` | `timestamptz` | nullable, default `now()` |
| `created_at` / `updated_at` | `timestamptz` | |

**No file storage columns.** Documents are tracked as status rows only. There is **no `storage` bucket integration** in the current schema — do not assume Supabase Storage is wired up.

### 6.7 `genie_conversations`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `client_id` | `uuid` | FK → `clients.user_id`, CASCADE |
| `matter_id` | `uuid` | FK → `matters.id`, `SET NULL`, nullable |
| `title` | `text` | nullable |
| `status` | `text` | **CHECK `in ('open','closed','escalated')`**, default `'open'` |
| `language` | `text` | default `'en'` (no CHECK) |
| `created_at` / `updated_at` | `timestamptz` | |

Note `matter_id` is **nullable** — a conversation can exist without a matter. `status = 'escalated'` already exists in the enum, which is the intended Personal Genie escalation signal.

### 6.8 `genie_messages`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `conversation_id` | `uuid` | FK → `genie_conversations.id`, CASCADE |
| `role` | `text` | **CHECK `in ('user','assistant')`** — **no `'system'` role allowed** |
| `content` | `text` | **CHECK `char_length <= 10000`** |
| `created_at` | `timestamptz` | default `now()` |

**Two hard constraints for the Personal Genie design:** the role CHECK forbids storing system/tool messages, and the 10,000-character cap is a database constraint, not just an application one. Tool calls, retrieval results, and reasoning traces must **not** be persisted here. Use a separate table or the logs if you need them.

### 6.9 `callback_requests`
Newest table. Client-initiated callback from the portal.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `client_id` | `uuid` | FK → `clients.user_id`, CASCADE |
| `matter_id` | `uuid` | FK → `matters.id`, `SET NULL`, nullable |
| `phone` | `text` | NOT NULL |
| `preferred_date` | `date` | nullable |
| `preferred_time` | `text` | nullable |
| `summary` | `text` | NOT NULL |
| `status` | `text` | **CHECK `in ('open','in_progress','completed')`**, default `'open'` |
| `created_at` / `updated_at` | `timestamptz` | |
| `resolved_at` | `timestamptz` | nullable |
| `resolved_by` | `uuid` | FK → `auth.users`, `SET NULL`, nullable |

Fully implemented: `src/lib/admin-requests.ts`, `src/pages/client/callback/`, `src/pages/admin/callbacks/`. This is the **closest existing analogue** to a Personal Genie escalation path — follow its pattern.

### 6.10 `make_order_tracking`
Make.com webhook landing table. Note the deliberate mix of `text` IDs from Make and `uuid` FKs to the app schema.

| Column | Type | Notes |
|---|---|---|
| `id` | `text` | **PK**, default `gen_random_uuid()::text` |
| `order_id` | `text` | NOT NULL, **unique** |
| `processed_at` | `timestamptz` | nullable |
| `matter_id` | `text` | nullable (Make-side ID) |
| `contact_id` | `text` | nullable (Make-side ID) |
| `status` | `text` | default `'received'` (no CHECK) |
| `customer_name` / `customer_email` / `package_name` | `text` | nullable |
| `failed_module` / `error_message` | `text` | nullable, Make diagnostics |
| `supabase_matter_id` | `uuid` | FK → `matters.id`, `SET NULL`, nullable |
| `created_at` / `updated_at` | `timestamptz` | |
| `genie_id` | `text` | FK → `clients.genie_id`, `SET NULL`, nullable |

Trigger `sync_make_order_to_matter()` on INSERT / UPDATE OF `genie_id`, status.

### 6.11 `communications`
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `matter_id` | `uuid` | FK → `matters.id`, `SET NULL`, nullable |
| `client_id` | `uuid` | FK → `clients.user_id`, `SET NULL`, nullable |
| `type` | `text` | **CHECK `in ('email','phone','chat','callback')`** |
| `direction` | `text` | **CHECK `in ('inbound','outbound')`**, default `'outbound'` |
| `subject` / `summary` | `text` | nullable |
| `staff_member` | `text` | nullable |
| `sent_at` | `timestamptz` | nullable, default `now()` |

**RLS enabled with ZERO policies — deliberate deny-all.** No `src/` code reads or writes it. `SUPABASE_RLS_JOURNEY.sql` §11 contains a commented-out policy that would open it. **This table is the most obvious candidate for the Personal Genie message audit trail** — see §10.

### 6.12 `staff` — legacy table, not a role
| Column | Type | Notes |
|---|---|---|
| `id` | `text` | **PK** |
| `full_name` | `text` | NOT NULL |
| `role` | `text` | default `'Genie Concierge'` (a job title, **not** an auth role) |
| `phone` / `email` | `text` | nullable |
| `languages` | `text[]` | default `'{}'` |
| `active` | `boolean` | default `true` |
| `created_at` / `updated_at` | `timestamptz` | |

This is a concierge directory. **It is not an auth role and grants no access.** RLS enabled with no policies. Consider dropping it in cleanup, but nothing depends on it today.

---

## 7. The nine-stage journey

The stage vocabulary is a **closed enum**, enforced by CHECK constraints on both `journey_stages.stage` and `consumer_status.current_stage`. The exact strings are:

1. `Genie Welcome`
2. `Genie Discovery`
3. `Genie Received`
4. `Genie Gold Review`
5. `Genie Follow-Up`
6. `Genie Workshop`
7. `Genie Final Check`
8. `Genie Portal`
9. `Wish Granted`

**These strings are data.** They contain spaces, not slugs. Translations live in i18next via `stageLabelKey()` / `stageDescriptionKey()` in `src/lib/journey-status.ts`. Never hardcode a stage name in a component.

**There are no separate status keys.** Earlier designs used `link_sent`, `form_submitted`, `document_generated` as statuses. **That model was removed.** The only status values are `current`, `completed`, `upcoming`. Sub-state belongs in `journey_stages.details` (jsonb) or in the dedicated columns (`intake_status`, `documents.status`, `missing_information.status`).

### Central helper: `src/lib/journey-status.ts`
This module owns all derived journey logic. Reuse it; do not re-derive.

| Export | Purpose |
|---|---|
| `JOURNEY_SEQUENCE` | Ordered stage array |
| `STAGE_SLUG` | stage → URL slug |
| `stageLabelKey()` / `stageDescriptionKey()` | i18n keys |
| `latestPerStage()` | Collapse rows to latest per stage |
| `reachedCount()` | Progress count |
| `furthestReached()` | Furthest stage reached |
| `recordableStages()` | Which stages admin may record |
| `STAGE_REQUIRES_LINK` | Stages needing an intake link |
| `PREPARATION_BAND` | Preparation-stage grouping |
| `deriveTimeline()` | Full timeline model |
| `currentTimelineStep()` | Current step |
| `clientNextStepKey()` | Client-facing next-step copy |
| `needsQuestionnaire()` / `intakeStatusKey()` | Intake helpers |
| `STAGE_BADGE` | Badge styling |

### Intake and Clio reality
- Intake forms are completed **in Clio Draft**, outside this app. The app cannot observe completion.
- The client's only signal is `mark_intake_submitted(matter_id)` — a `SECURITY DEFINER` RPC that writes **only** `matters.intake_submitted_at` for the caller's own matter. It touches nothing else. Returns `{ ok, already_submitted, error }`.
- Intake links must be **HTTPS** (CHECK constraint).

---

## 8. Frontend route map

`src/router/config.tsx`. All routes exist and are wired.

### Public
`/`, `/store`, `/store/product/:id`, `/store/:category`, `/contact-us`, `/faqs`, `/about-us`, `/divorces`, `/evictions`, `/mediations`, `/services`, `/coming-soon`, `/small-claims`, `/business-formation`, `/why-us`, `/what-to-expect`, `/what-we-do`, `/small-claims/checkout`, `/small-claims/upsell`, `/small-claims/confirmation`, `/business-formation-checkout`, `/divorce-assistant`, `/checkout`, `/other-legal-services`, `/eviction-assistant`, `/eviction-quiz`, `/eviction-quiz/confirmation`, `/divorce-assistant/confirmation`, `/restraining-order`, `/restraining-order/confirmation`, `/restraining-order-quiz`, `/restraining-order-quiz/confirmation`, `/privacy-policy`, `/terms-and-conditions`, `/disclaimer`, `/cookies-policy`

### Client (`/client/*`)
`login`, `signup`, `forgot-password`, `reset-password`, `mfa/setup`, `mfa/verify`, `mfa/recovery`, then authenticated: `dashboard`, `journey`, `documents`, `genie`, `messages`, `callback`, `settings`

### Admin (`/admin/*`)
`login`, `mfa/setup`, `mfa/verify`, `mfa/recovery`, then authenticated: `dashboard`, `chat`, `conversations`, `analytics`, `escalations`, `clients`, `callbacks`, `journey`, `settings`. Plus `/admin/manage/kb`.

### Real vs placeholder pages

| Page | State | Data source |
|---|---|---|
| `client/journey` | **Real** | `useClientJourney`, `client-journey`, `journey-status`, `intake-url` |
| `client/dashboard` | **Real** | `useClientJourney`, `journey-status`, `intake-url` |
| `client/documents` | **Real** | `useClientJourney`, `client-journey`, `journey-status` |
| `client/callback` | **Real** | `useClientJourney`, `client-journey` |
| `client/settings` | **Real** | `useAuth`, `useClientJourney` |
| `client/genie` | **Partial** | Persists conversations, but calls the public bot |
| `client/messages` | **Placeholder** | ~28 lines, no data |
| `admin/journey` | **Real — the workbench** | `admin-journey-actions`, `journey-status`, `client-journey` |
| `admin/dashboard` | **Real** | `admin-journey-actions`, `journey-status` |
| `admin/clients` | **Real** | `admin-journey-actions`, `journey-status` |
| `admin/conversations` | **Real** | `admin-journey-actions` (`loadAdminConversations`, `fetchAdminMessages`) |
| `admin/callbacks` | **Real** | `admin-requests` |
| `admin/chat` | **Partial** | 268 lines, not wired to live data |
| `admin/analytics` | **Placeholder** | ~24 lines |
| `admin/escalations` | **Placeholder** | ~46 lines |
| `admin/settings` | **Thin** | ~77 lines |
| `admin/manage/kb` | **Placeholder** | ~53 lines |

---

## 9. The current Genie: public bot (implemented)

### Edge Function
`supabase/functions/ask-the-genie/index.ts`

| Guard | Value |
|---|---|
| History messages sent | 10 |
| Max input length | 1,000 characters |
| Rate limit | 20 requests / 10 minutes |
| Upstream timeout | 30 seconds |
| Provider retries | 3 attempts |

- **Unauthenticated and public.** Anyone can call it. No JWT verification.
- Route allowlist enforced in `src/components/feature/genie/genieService.ts`.
- `ALLOWED_ORIGINS` env var drives CORS via `getAllowedOrigin()`.
- Provider abstraction: `supabase/functions/_shared/ai/provider.ts`.
- **Knowledge is static and curated**, in `_shared/genie/knowledge.ts` — `KB_TOPICS`, `buildKnowledgeContext()`. `detectTopics()` keyword-maps a query to topics; `BASE_TOPICS = ['company']`.
- Prompt: `_shared/genie/prompt.ts` — `buildSystemPrompt(now, userQuery)`, timezone `America/Los_Angeles`, plus hard `RULES` block.

### Storage
Conversations and messages persist to `genie_conversations` / `genie_messages` **from the client**, using the user's Supabase session and RLS. The public bot itself does not write.

### i18n
`src/i18n/local/{en,es}/genie.ts`.

### Safety posture
The Genie is explicitly positioned as an **informational assistant for self-represented people in California**. It is **not** a lawyer and must not give legal advice. This framing is enforced in the prompt `RULES`. Preserve it verbatim in any Personal Genie prompt.

---

## 10. Personal Genie — recommended approach

This is the next phase. Below is the recommended design, reconciled against the live schema in §6.

### 10.1 Do not build a new schema from the specs
Two documents describe the Personal Genie:
- `doc/PERSONAL_GENIE_CONNECTION_SPEC.md` — newer; admin/care-team tracking and connection panel.
- `docs/PERSONAL_GENIE_CONNECTION_SPEC.md` — complementary; the authenticated chatbot itself.

**These assume tables that do not exist.** They propose `genie_knowledge_base`, `ai_prompts`, `genie_escalations`, and `genie_escalation_snapshots`. **None of these are in the live database.** Treat every table in those specs as **proposed, not real**.

### 10.2 Reuse what already exists
You can build a large part of the Personal Genie on the current schema with **zero migrations**:

| Capability | Existing table |
|---|---|
| Conversation persistence | `genie_conversations`, `genie_messages` |
| Escalation signal | `genie_conversations.status = 'escalated'` — **already in the CHECK** |
| Matter linkage | `genie_conversations.matter_id` — already nullable FK |
| Journey context | `journey_stages` (latest per stage) |
| Current stage summary | `consumer_status` — one row, read-optimized |
| Pending client asks | `missing_information` — **the natural "what the Genie needs from you" source** |
| Document status | `documents` |
| Human handoff | `callback_requests` — proven end-to-end pattern |

`consumer_status` + `missing_information` + `journey_stages` give you a complete, live picture of where the client is. **Context assembly should be a single RPC** that returns exactly the fields the prompt needs — not a fan-out of client-side queries.

### 10.3 Create a new Edge Function
Do **not** extend the public `ask-the-genie`. It is deliberately unauthenticated; adding personalization there would put client data behind a public endpoint.

Create `supabase/functions/personal-genie/index.ts` that:

1. **Requires a JWT.** Verify it and extract `client_id` from `raw_app_meta_data`/token claims. **Reject anonymous requests outright.**
2. **Enforces AAL2**, matching the rest of the app: require `aal = 'aal2'` before returning any client data. Reuse the logic in `src/lib/auth.ts` → `getMFAGateState()`.
3. **Loads context server-side only.** Build the context payload inside the function from an RPC. Never accept client-supplied `client_id`/`matter_id` as authoritative.
4. **Reuses `_shared/genie/prompt.ts` and `_shared/ai/provider.ts`.** Do not fork the provider layer.
5. **Routes through `src/lib/genieService.ts`** with an explicit, separate allowlist entry.

### 10.4 Constraint: `genie_messages.role` forbids `'system'`
The CHECK constraint allows only `'user'` and `'assistant'`. System prompts, retrieved context, and tool calls **cannot** be persisted into this table. If the design needs an audit trail, write to `communications` (type `'chat'`, direction `'inbound'`/`'outbound'`) — it exists and is deny-all awaiting exactly this kind of use.

Also respect the `char_length <= 10000` cap on `content`.

### 10.5 Suggested escalation path
1. Genie detects it cannot proceed → sets `genie_conversations.status = 'escalated'`.
2. Optionally offer a callback, reusing the existing `callback_requests` insert path from `src/pages/client/callback/`.
3. Admin sees it on `/admin/escalations` (currently a placeholder — needs wiring).

### 10.6 Privacy constraints (non-negotiable)
- **Minimize PII sent to Gemini.** Send journey state and status, not names, addresses, phone numbers, or case facts.
- **Spanish support is required.** `clients.preferred_language` and `genie_conversations.language` both exist. The prompt builder must respond in the client's language.
- **No legal advice.** Carry the existing `RULES` block from `_shared/genie/prompt.ts` forward unchanged.
- **RLS is already correct.** Existing policies scope `genie_conversations`/`genie_messages` by `get_client_id_for_user()`. Do not weaken them; prefer `SECURITY DEFINER` RPCs for context assembly so policies are never bypassed.

---

## 11. Build and verification status

| Command | Result |
|---|---|
| `npm run type-check` | **Passes** — clean. |
| `npm run build` | **Passes** — 12.4s. Warns that some chunks exceed 500 kB. |
| `npm run lint` | **FAILS** — 2 warnings, and the script sets `--max-warnings 0`. |
| Tests | **None.** No test runner in `package.json`. |

**The two lint warnings blocking CI:**
- `src/hooks/useCart.tsx:124` — `react-refresh/only-export-components`
- `src/lib/auth-context.tsx:289` — `react-refresh/only-export-components`

Fix by moving non-component exports into separate files. This is trivial cleanup and should be done early so `npm run lint` is usable as a gate.

---

## 12. Known gaps and cleanup list

**Schema / SQL**
1. `SUPABASE_RLS_JOURNEY.sql:400` runs `ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;` but **the `tasks` table does not exist** anywhere in the repo. This file **will fail** at that statement if re-run. Remove the line.
2. `intake_submissions` is queried by `src/lib/intake-submissions.ts` and `src/pages/client/MarkIntakeDone.tsx`, and is defined in `SUPABASE_INTAKE_SUBMISSIONS.sql`, but is **absent from `ALL_TABLE.sql`**. `SUPABASE_EXISTING_SCHEMA.sql:15` even notes it was "defined in repo SQL but NOT live". **Verify whether this table exists in production** — if it does not, questionnaire saving is silently broken. This is the highest-priority item on this list.
3. `matters.intake_url` CHECK is `NOT VALID`, so existing rows were never verified. Consider `VALIDATE CONSTRAINT`.
4. `communications` and `staff` are deny-all orphans. Decide whether to wire up `communications` (useful for a Genie audit trail) or drop `staff`.

**Application**
5. `npm run lint` fails — see §11.
6. `client/messages`, `admin/analytics`, `admin/escalations`, `admin/manage/kb` are placeholders.
7. `admin/chat` and `client/genie` exist but are not backed by live data.
8. `SendGrid` `send-journey-email` is deferred.
9. Make.com phase cleanup was never completed.

**Do not do**
- Do not add a Staff role. The system has two roles.
- Do not reintroduce `link_sent` / `form_submitted` / `document_generated` statuses.
- Do not write to `consumer_status` from application code.
- Do not use `is_staff_or_admin()` / `is_staff_mfa()` in new code — use `is_admin()`.
- Do not reference dropped `matters` columns.
- Do not restyle the UI; UI/UX is deferred by explicit owner decision.

---

## 13. Reference: key files

### Authoritative
- `Updated_Workflow/ALL_TABLE.sql` — **live schema, 12 tables**
- `Updated_Workflow/GENIE_JOURNEY_UPDATED_FLOW.md` — latest journey flow
- `Updated_Workflow/UPDATED_GENIE_JOURNEY_IMPLEMENTATION_PLAN.md` — latest plan

### SQL
- `SUPABASE_RLS_JOURNEY.sql` — helper functions + RLS policies (**has the `tasks` bug**)
- `SUPABASE_JOURNEY_HARDENING.sql` — function grants, role/MFA hardening
- `SUPABASE_INTAKE_SUBMISSIONS.sql` — `intake_submissions` table (**not in live dump — verify**)
- `migrations/20251001_matter_type_and_intake_actions.sql` — `mark_intake_submitted` RPC
- `migrations/20251001_make_order_tracking_cleanup.sql`
- `migrations/20261003_missing_info_client_response.sql`
- `supabase/migrations/002_m3_journey_tracking.sql`
- `SUPABASE_EXISTING_SCHEMA.sql` — **stale baseline, do not use**

### Frontend
- `src/lib/journey-status.ts` — all derived journey logic
- `src/lib/client-journey.ts` — client data access
- `src/lib/admin-journey-actions.ts` — admin write path
- `src/lib/admin-requests.ts` — callback requests
- `src/lib/intake-submissions.ts` — intake questionnaire access
- `src/lib/auth.ts` — **canonical MFA implementation**
- `src/lib/auth-context.tsx`, `src/hooks/useAuth.ts`, `src/hooks/useClientJourney.ts`
- `src/lib/aal-guard.ts` — AAL route guard
- `src/lib/genie-checkout.ts` — Shopify cart + `genie_id` + MFA gate
- `src/pages/admin/journey/` — the admin workbench
- `src/pages/client/genie/page.tsx` — Personal Genie scaffold

### Edge Functions
- `supabase/functions/ask-the-genie/index.ts` — public bot
- `supabase/functions/_shared/ai/provider.ts` — provider abstraction
- `supabase/functions/_shared/genie/prompt.ts` — system prompt + safety rules
- `supabase/functions/_shared/genie/knowledge.ts` — curated KB

### Specs (proposed, not implemented)
- `doc/PERSONAL_GENIE_CONNECTION_SPEC.md` — newer, admin/care tracking
- `docs/PERSONAL_GENIE_CONNECTION_SPEC.md` — complementary, chatbot
- `docs/ask-the-genie/` — public bot phases
- `docs/milestone-1/`, `docs/milestone-2/`, `docs/milestone-3/`
- `TOPIC_KB_SELECTION_PLAN.md`
- `Ask_the_Genie_Project_Recommendation_Updated.md`

---

## 14. Recommended first actions for the next session

1. Fix the two lint warnings so `npm run lint` is a usable gate.
2. Remove `SUPABASE_RLS_JOURNEY.sql:400` (`ALTER TABLE public.tasks`).
3. **Confirm whether `intake_submissions` exists in production.** If not, that is a live data-loss bug in the questionnaire flow.
4. Decide: extend the existing schema, or add the `genie_escalations` table proposed in the spec. Recommendation: **extend** — `genie_conversations.status = 'escalated'` already carries the signal.
5. Write the context-assembly RPC (single server-side call returning journey + consumer status + pending asks).
6. Scaffold `personal-genie` Edge Function with mandatory JWT + AAL2.
7. Wire `client/genie/page.tsx` to it and flip the admin escalation view.

UI/UX work stays deferred until the Personal Genie is functionally complete.