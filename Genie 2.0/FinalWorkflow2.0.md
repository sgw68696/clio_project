# FinalWorkflow.md

**Project:** The Legal Document Genie (`thelegaldocumentgenie.com`)
**Purpose of this document:** authoritative handoff for Genie 2.0 — the Clio-free, Claude-powered intake, document-generation, review and filing workflow.
**Last updated:** 2026-10-23, against the client's revised direction and the current repository/schema snapshots.

> **Two layers, never mixed.** This document contains **what is true today (as-built)** and **what we are building (target)**. Every section is labelled. Do not read a target design as an existing feature, and do not read an as-built limitation as an approved constraint.

---

## 1. How to read this document

The repository still contains historical Markdown that contradicts itself and the live database. Direction has now changed materially: **Clio leaves the workflow**.

**Trust order — highest to lowest:**

1. **Client direction** — the client message and `Updated_Workflow/CLIENT_EMAIL_REVISED.md` (our confirmed restatement).
2. **`Updated_Workflow/ALL_TABLE.sql`** — the current live database schema.
3. **Actual source code** in `src/` and `supabase/functions/`.
4. **Applied SQL** in `SUPABASE_*.sql`, `migrations/`, `supabase/migrations/`.
5. **`Updated_Workflow/NEW_WORKFLOW_CHANGE_IMPACT_OPENCODE.md`** — technical baseline for the Timeline & Milestone document.
6. **`Updated_Workflow/OPENCODE_FINDINGS_FOR_CLAUDE.md`** — verified data-access/Edge-Function audit.
7. **Older journey/plan docs** — historical only. `GENIE_JOURNEY_UPDATED_FLOW.md` and `UPDATED_GENIE_JOURNEY_IMPLEMENTATION_PLAN.md` were removed from the working tree; do not rely on them.
8. **`SUPABASE_EXISTING_SCHEMA.sql`** — older baseline. **Stale. Do not use.**

**Operating rules for an AI agent in this repo** (from `PERSONAL_GENIE_PLAN.md`):

- Never execute SQL, apply migrations, or hit Supabase REST/RPC endpoints. Write SQL to files for the owner to run manually.
- Never deploy, set secrets, commit, push, or create branches unless explicitly told.
- Do not edit existing migrations or existing SQL files; add new files only.
- Never invent schema. Verify every table/column against `ALL_TABLE.sql`; stop and report if a name does not exist.
- Never log or store message contents in function logs. No secrets in code or output.
- Stop at the end of each phase and wait for the owner.

Never write code against a table, column, or enum that is not in §7 without confirming it exists in `ALL_TABLE.sql`.

---

## 2. Genie 2.0 direction (client — authoritative)

The client has decided to **discontinue Clio** and build a proprietary, AI-powered legal document preparation platform on the existing Genie foundation. He does not want to start over, and does not want temporary Clio workflows that will be replaced.

### 2.1 Settled client decisions

| Topic | Decision |
|---|---|
| Clio | **Removed from the launch workflow.** No Clio Draft questionnaires, no Clio portal handoff, no Clio-based document preparation. |
| Document engine | **Own Genie engine** that populates official California Judicial Council forms. |
| AI layer | **Claude via the Anthropic commercial API** (not Enterprise subscriptions), behind the existing portal and employee dashboard. |
| Form-filling approach | **Conversational intake → structured answers as JSON → court form populated from that JSON.** No separate deterministic field-mapping layer. |
| System of record | **Supabase retained** as the primary client-data platform. Send Claude only the information necessary for each task. |
| Dashboards | **Preserve and enhance** the existing client portal and employee dashboard. Do not rebuild or restyle. |
| Staffing model | Employees verify extracted answers; an independent reviewer performs quality control; approved documents enter an **employee Filing Queue** for final verification and authorised court submission. Genie tracks submissions and notifies clients of acceptance or rejection. |
| Services | Divorce, child custody, domestic violence restraining orders (California family law). |
| Sequencing | **Divorce first**, validated with a fictional client, then custody and DV. |
| First acceptance test | A fictional California divorce case, end-to-end: intake → filing-ready document package. |
| Existing Clio data | Sample data. **No migration required.** |
| Claude API billing | Client supplies the API for his own usage. **Not a line item in our cost estimate.** |
| Positioning | Strictly legal document preparation and administrative assistance — **not legal advice, not attorney representation.** |

### 2.2 Service packages

| Package | Price | Intake | Human assistance |
|---|---|---|---|
| **Essential** | $999 | Secure, mobile-friendly online questionnaire. Claude identifies missing information and organises answers. | Document preparation, human QC, unlimited corrections within scope, optional fee-waiver prep, client approval, filing coordination. |
| **Plus** | $1,499 | Conversational AI interview through Ask the Genie, with factual follow-up questions. | As above, plus concierge assistance including up to two scheduled calls. |
| **Signature** | $1,999 | 45-minute telephone intake with a human concierge; Claude assists behind the scenes; sensitive sections may be completed privately through the portal. Personalised preparation checklist before the call. | As above, plus named primary concierge, priority administrative support, unlimited reasonable administrative calls/chat during staffed hours, proactive milestone updates. |

**Stated service levels:** Signature appointments within 24 hours of purchase (subject to availability; evening/weekend when staffed); initial draft within 48 business hours after intake information is complete, subject to complexity. Court fees and third-party charges are separate.

**Post-filing (later phase):** optional Genie Care memberships at $49 and $79 per month for continued administrative support and document organisation.

### 2.3 The client's eight-step journey

> Purchase → Agreement → AI-Assisted Intake → Genie Document Generation → Quality Review → Client Approval → Filing → Court Acceptance

### 2.4 Settled vs proposed vs open

Do not present our proposals as client decisions. This distinction matters for the Timeline & Milestone document.

| Item | Status |
|---|---|
| Clio-free workflow, own document engine, Claude intelligence layer, three services, three packages, eight-step journey, Supabase retained, commercial Claude API, privacy requirements, fictional-divorce test, divorce → custody/DV sequencing | **Client direction** |
| Conversational intake → structured JSON → form population; no separate mapping layer | **Settled** |
| Staff submission through an employee Filing Queue; Genie tracks and notifies | **Settled** — only outcome capture is open |
| Node.js custom backend | **We proposed** (client email Q7) — awaiting confirmation |
| DocuSign for prepared-document signing (beyond the service agreement) | **We inferred** — awaiting confirmation (Q3) |
| Removing Make.com | **We proposed** — awaiting confirmation (Q2) |
| Storing documents in Genie/Supabase | **We proposed** — awaiting confirmation (Q1) |
| Phase 1 divorce form set, document storage, signing pattern, Claude data boundary, staffing/SLAs, fee-waiver scope, checklist content, email provider, Genie Care timing | **Open** — see §13 |

---

## 3. Confirmed current status (as-built)

| Topic | Confirmed state |
|---|---|
| Roles | **Only `admin` and `client`.** There is **no Staff role.** |
| Authentication | **Complete.** Sign-up, sign-in, password reset, email change, profile, delete account. |
| MFA | **Complete and enforced** for both clients and admins. |
| Journey | Nine-stage journey machinery exists and is largely built. The original ~80% completion figure measured the old Clio-based journey, **not** Genie 2.0. |
| UI/UX | **Do not restyle.** Preserve the existing design; enhance behaviour and add screens. |
| Current focus | **Genie 2.0:** AI-assisted intake, the Genie document engine, review/approval, and the filing queue. |
| In-app questionnaire | **Does not exist.** The page and route were deleted when intake moved to Clio Draft. Intake is greenfield. |

> **Critical warning about `staff`.** A `public.staff` **table still exists**, and a SQL helper is named `is_staff_mfa()`. Neither means a Staff role exists. See §6. The table is a legacy concierge-directory artifact. The client's "employee dashboard", "independent reviewer" and "Filing Queue" surfaces imply an access model that does not exist yet — decide it explicitly; do not silently invent a third role.

---

## 4. Tech stack

### 4.1 As-built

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
- **Make.com** — order → matter ingestion (external; no repo code calls it)
- **Clio** — document drafting, external questionnaire and portal links only (being retired)
- **SendGrid** — `send-journey-email` exists in plans but is not implemented
- **Gemini** — live LLM provider for both assistants (`gemini-3.7-flash`); Groq is a secondary in `ask-the-genie`
- **Claude** — adapter exists in `_shared/ai/provider.ts` but has **zero importers**; not in production

**Environment:** `.env` contains only `VITE_PUBLIC_SUPABASE_URL` and `VITE_PUBLIC_SUPABASE_ANON_KEY`. No secrets are committed. No service-role key appears in `src/`.

### 4.2 Target (Genie 2.0)

- **Claude commercial API** as the intelligence layer (intake understanding, extraction, gap detection, organisation).
- **Genie document engine** for official California Judicial Council forms.
- **Private document storage and lifecycle** (not yet chosen; Supabase Storage is a candidate).
- **DocuSign** for the service agreement, and probably prepared-document review/signature (pattern open).
- **Backend:** Supabase retained for Auth/Postgres; a Node.js service is **proposed** for intake, AI orchestration, generation, storage, DocuSign and filing APIs (pending confirmation).
- **Make.com:** proposed removal; the replacement must cover purchase capture, client/matter provisioning, notifications and operational actions before retirement.
- **Clio:** retired from the workflow; remaining references are cleanup debt, not integrations.

---

## 5. Architecture

### 5.1 As-built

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
              client journey      documents           personal-genie
              pages                pages               (currently Gemini)
                    │                   │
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

### 5.2 Target (Genie 2.0)

```
Shopify purchase ──▶ verified webhook ──▶ provision client + matter
                                                   │
                                                   ▼
Client portal  ──▶ Agreement (DocuSign) ──▶ AI-assisted intake
                                                   │
                     ┌─────────────────────────────┼─────────────────────────────┐
                     ▼                             ▼                             ▼
             Essential questionnaire       Plus conversational AI        Signature concierge call
                     └─────────────────────────────┼─────────────────────────────┘
                                                   ▼
                              Claude structures verified answers as JSON
                                                   │
                                     schema validation + gap detection
                                                   ▼
                                   Genie document engine populates
                                   official Judicial Council forms
                                                   │
                                                   ▼
                         Employee verification ──▶ Independent QC review
                                                   │
                                                   ▼
                         Client review / corrections / approval / signature
                                                   │
                                                   ▼
                         Employee Filing Queue ──▶ court submission
                                                   │
                                                   ▼
                         Record outcome ──▶ notify client (accepted / rejected)
```

**Structural facts that still hold**

1. **Database triggers own denormalised state.** `journey_stages` writes drive `consumer_status` via `sync_consumer_status()`; `missing_information` writes drive `missing_items_count`; matter inserts create `consumer_status`; `make_order_tracking` propagates via `sync_make_order_to_matter()`. Application code must not duplicate this logic.
2. **The client Genie page is not the Personal Genie scaffold it once was.** `personal-genie` is now JWT + AAL2 protected and Gemini-backed; it is a support/journey assistant, not a document engine.
3. **Nothing in the repo calls Clio or Make.** Both are external. Removing them is a workflow and cleanup change, not an API decommission.

---

## 6. Authentication, roles, and MFA

### Role resolution
`public.get_user_role()` reads **`raw_app_meta_data.role`**, defaulting to `'client'`. Set via Supabase Admin API, never from client input.

**Exactly two roles exist:** `client`, `admin`.

### Helper functions (`SUPABASE_RLS_JOURNEY.sql`)

| Function | Purpose |
|---|---|
| `public.get_user_role()` | Returns `'client'` or `'admin'` from `raw_app_meta_data.role`. Default `'client'`. |
| `public.is_admin()` | `get_user_role() = 'admin'`. **Preferred** new helper. |
| `public.is_staff_or_admin()` | **Legacy name.** Returns true only for `admin`. Do not use in new code — use `is_admin()`. |
| `public.is_staff_mfa()` | **Legacy name.** Admin check **plus** `auth.jwt() ->> 'aal' = 'aal2'`. Still referenced by existing RLS policies. |
| `public.get_client_id_for_user()` | Maps `auth.uid()` → `clients.user_id`. |

### MFA
- Enforced at three layers: **RLS** (`is_staff_mfa()` requires `aal2`), **route guards** (`src/lib/aal-guard.ts`, `RequireAdmin`, `RequireClient`), and **commerce guard** (`checkoutGenieIdGuard`).
- `src/lib/auth.ts` exposes the full TOTP lifecycle: `getMFAGateState()`, `enrollTOTP()`, `verifyTOTP()`, `challengeAndVerify()`, `listMFAMethods()`, `unenrollMFA()`, plus recovery-code handling.
- `getMFAGateState()` returns `'none' | 'setup' | 'verify' | 'ok'`. **This is the canonical MFA check — always use it.**
- `checkoutGenieIdGuard()` halts on `gate !== 'ok'` before reading `genie_id`. Do not regress this.

### Genie 2.0 access gap
The client describes employee, independent-reviewer and filing roles, but the system has only `admin` and `client`. Today every employee surface is effectively `admin` + `aal2`. **Do not add a `Staff` role as a side effect.** Treat the role model as an explicit decision (audit separation, least privilege, QC independence) before building the new screens.

---

## 7. Live database schema (as-built contract)

Source: `Updated_Workflow/ALL_TABLE.sql`. **12 tables.** This section is the contract for what exists today.

**Target requires additions/remaps.** The client workflow needs lifecycle values that exceed every current enum (generated draft, staff verified, quality reviewed, client review, correction requested, approved, signed, filing ready, filed, court accepted, court rejected). Stage names are database-constrained. See §11.10.

### 7.1 `clients`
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
| `genie_id` | `text` | **NOT NULL**, default `gen_random_uuid()::text`, unique. **Immutable** — protected by trigger. |
| `clio_contact_id` | `text` | nullable, partial unique index (legacy; retire from the new workflow) |
| `last_login_at` | `timestamptz` | nullable |

`genie_id` is the Shopify↔app correlation key. It is write-once and must be treated as a stable public identifier.

### 7.2 `matters`
The core legal case record. The table has been deliberately slimmed.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `client_id` | `uuid` | FK → `clients.user_id`, `ON DELETE CASCADE` |
| `matter_type` | `text` | NOT NULL, editable by admin (free text, not enumerated) |
| `service_tier` | `text` | **CHECK `in ('Standard','Mid-Tier','Concierge')`**, default `'Standard'` **(does not match Essential/Plus/Signature)** |
| `intake_status` | `text` | **CHECK `in ('not_started','in_progress','completed')`**, default `'not_started'` |
| `status` | `text` | default `'pending'` (no CHECK) |
| `created_at` / `updated_at` | `timestamptz` | `updated_at` trigger |
| `service_name` | `text` | nullable, display label |
| `intake_url` | `text` | nullable, **CHECK `~* '^https://'`**, `NOT VALID` (Clio-specific; retire in the new workflow) |
| `intake_submitted_at` | `timestamptz` | nullable, written by `mark_intake_submitted()` / `record_journey_stage()` |
| `completed_at` | `timestamptz` | nullable |
| `clio_matter_created_at` | `timestamptz` | nullable (legacy) |

**Columns that NO LONGER EXIST** (do not reference them): `matter_number`, `clio_matter_id`, `clio_grow_id`, `shopify_order_id`, `shopify_order_at`, `shopify_product_id`, `assigned_staff_id`.

### 7.3 `journey_stages`
Append-only event log and source of truth for a client's stage.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `matter_id` | `uuid` | FK → `matters.id`, `ON DELETE CASCADE` |
| `stage` | `text` | **CHECK: one of the nine stage names** (§8) |
| `status` | `text` | **CHECK `in ('current','completed','upcoming')`**, default `'current'` |
| `details` | `jsonb` | default `'{}'` |
| `entered_at` | `timestamptz` | default `now()` |
| `exited_at` | `timestamptz` | nullable |
| `notes` | `text` | nullable |
| `updated_by` | `text` | default `auth.uid()::text`, set by trigger |

`public.record_journey_stage()` always inserts `status = 'completed'`; `journey_stages.status` is vestigial. The effective stage is the furthest recorded row.

### 7.4 `consumer_status`
Denormalised read model, kept in sync by trigger. **Read-optimised; do not write directly from the app.**

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `client_id` | `uuid` | FK → `clients.user_id`, CASCADE |
| `matter_id` | `uuid` | FK → `matters.id`, `SET NULL`, partial unique index when non-null |
| `current_stage` | `text` | **CHECK: same nine stage names**, nullable |
| `service_tier` | `text` | nullable |
| `preferred_language` | `text` | default `'en'` |
| `last_status` | `text` | nullable |
| `next_step` | `text` | nullable |
| `next_step_due` | `timestamptz` | nullable |
| `missing_items_count` | `integer` | default `0`, trigger-maintained |
| `details` | `jsonb` | default `'{}'` |
| `last_contact_at` | `timestamptz` | nullable |
| `assigned_concierge` | `text` | nullable — free text, **no FK to `staff`**; needs a real relationship for routing/audit |
| `created_at` / `updated_at` | `timestamptz` | |

### 7.5 `missing_information`
Admin-requested items from the client. Natural "what Genie needs from you" source.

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
| `attachment_url` / `attachment_name` / `attachment_type` | `text` | nullable, plain text, never written by current code |

Trigger `sync_missing_count()` maintains `consumer_status.missing_items_count`.

### 7.6 `documents`
**Metadata only — not storage.**

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `matter_id` | `uuid` | FK → `matters.id`, CASCADE |
| `name` | `text` | NOT NULL |
| `status` | `text` | **CHECK `in ('not_started','in_progress','info_needed','prepared')`**, default `'not_started'` |
| `last_updated` | `timestamptz` | nullable, default `now()` |
| `created_at` / `updated_at` | `timestamptz` | |

**No file path, bucket, or storage reference.** No Supabase Storage implementation exists in the repo. Do not assume files are stored today.

### 7.7 `genie_conversations`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `client_id` | `uuid` | FK → `clients.user_id`, CASCADE |
| `matter_id` | `uuid` | FK → `matters.id`, `SET NULL`, nullable |
| `title` | `text` | nullable |
| `status` | `text` | **CHECK `in ('open','closed','escalated')`**, default `'open'` |
| `language` | `text` | default `'en'` (no CHECK) |
| `escalation_reason` | `text` | nullable (added for escalation) |
| `created_at` / `updated_at` | `timestamptz` | |

`matter_id` is nullable — a conversation can exist without a matter.

### 7.8 `genie_messages`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `conversation_id` | `uuid` | FK → `genie_conversations.id`, CASCADE |
| `role` | `text` | **CHECK `in ('user','assistant')`** — **no `'system'` role** |
| `content` | `text` | **CHECK `char_length <= 10000`** |
| `created_at` | `timestamptz` | default `now()` |

Tool calls, retrieval results and reasoning traces must **not** be persisted here. Use a separate table or logs if needed.

### 7.9 `callback_requests`
Client-initiated callback from the portal. Closest existing analogue to an escalation/handoff path.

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

Fully implemented: `src/lib/admin-requests.ts`, `src/pages/client/callback/`, `src/pages/admin/callbacks/`.

### 7.10 `make_order_tracking`
Make.com webhook landing table. **Service-role only** (revoked from `anon`/`authenticated`). External Make scenarios are being retired; decide whether to keep the table as an order-ingest record or replace it.

| Column | Type | Notes |
|---|---|---|
| `id` | `text` | **PK** |
| `order_id` | `text` | NOT NULL, unique |
| `processed_at` | `timestamptz` | nullable |
| `matter_id` / `contact_id` | `text` | nullable (Make-side IDs) |
| `status` | `text` | default `'received'` |
| `customer_name` / `customer_email` / `package_name` | `text` | nullable |
| `failed_module` / `error_message` | `text` | nullable |
| `supabase_matter_id` | `uuid` | FK → `matters.id`, `SET NULL` |
| `genie_id` | `text` | FK → `clients.genie_id`, `SET NULL` |
| `created_at` / `updated_at` | `timestamptz` | |

### 7.11 `communications`
RLS enabled with **zero policies — deliberate deny-all**. No code reads or writes it. Candidate for the Genie audit trail / notification log.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | **PK** |
| `matter_id` / `client_id` | `uuid` | nullable FKs |
| `type` | `text` | **CHECK `in ('email','phone','chat','callback')`** |
| `direction` | `text` | **CHECK `in ('inbound','outbound')`** |
| `subject` / `summary` | `text` | nullable |
| `staff_member` | `text` | nullable |
| `sent_at` | `timestamptz` | nullable |

### 7.12 `staff` — legacy table, not a role
Concierge directory only. **Not an auth role and grants no access.** RLS enabled with no policies. Do not use it to justify a Staff role; consider dropping it in cleanup.

---

## 8. Journeys: current nine stages vs client eight steps

### 8.1 Current nine-stage journey (as-built)

The stage vocabulary is a **closed enum**, enforced by CHECK constraints on `journey_stages.stage` and `consumer_status.current_stage`:

1. `Genie Welcome`
2. `Genie Discovery`
3. `Genie Received`
4. `Genie Gold Review`
5. `Genie Follow-Up`
6. `Genie Workshop`
7. `Genie Final Check`
8. `Genie Portal`
9. `Wish Granted`

**These strings are data.** Use `src/lib/journey-status.ts` (`JOURNEY_SEQUENCE`, `stageLabelKey()`, `deriveTimeline()`, etc.); never hardcode a stage name in a component. Do not reintroduce `link_sent` / `form_submitted` / `document_generated` status keys.

### 8.2 Mapping to the client's eight steps [TARGET]

| Client step | Current stage(s) | Gap |
|---|---|---|
| Purchase | `Genie Welcome` | Provisioning currently depends on Make; replace with verified Shopify webhook. |
| Agreement | `Genie Welcome` | No agreement state or DocuSign tracking. |
| AI-Assisted Intake | `Genie Discovery` → `Genie Received` → `Genie Gold Review` / `Genie Follow-Up` | Intake UI is greenfield; Clio link process is retired. |
| Genie Document Generation | `Genie Workshop` | Engine and form assets do not exist. |
| Quality Review | `Genie Final Check` | Needs employee verification + independent QC states and sign-off. |
| Client Approval | `Genie Portal` (delivery only) | Needs review, correction, approval and signature lifecycle. |
| Filing | — | Filing Queue does not exist. |
| Court Acceptance | `Wish Granted` | Outcome capture and client notification do not exist. |

**Remapping is a schema migration, not a relabel**, because the stage names are database-constrained.

### 8.3 Intake reality
- Current intake is a staff-pasted Clio URL in `matters.intake_url`; the client opens it externally and returns to mark it done. This is retired in Genie 2.0.
- `mark_intake_submitted(matter_id)` is a `SECURITY DEFINER` RPC that writes only `matters.intake_submitted_at`.
- `src/lib/intake-submissions.ts` is effectively dead code: 6 of 7 exports have no call sites, and `intake_submissions` is absent from `ALL_TABLE.sql`. **Do not treat it as a reusable form layer.**

---

## 9. Frontend route map

`src/router/config.tsx`.

### Public
`/`, `/store`, `/store/product/:id`, `/store/:category`, `/contact-us`, `/faqs`, `/about-us`, `/divorces`, `/evictions`, `/mediations`, `/services`, `/coming-soon`, `/small-claims`, `/business-formation`, `/why-us`, `/what-to-expect`, `/what-we-do`, `/small-claims/checkout`, `/small-claims/upsell`, `/small-claims/confirmation`, `/business-formation-checkout`, `/divorce-assistant`, `/checkout`, `/other-legal-services`, `/eviction-assistant`, `/eviction-quiz`, `/eviction-quiz/confirmation`, `/divorce-assistant/confirmation`, `/restraining-order`, `/restraining-order/confirmation`, `/restraining-order-quiz`, `/restraining-order-quiz/confirmation`, `/privacy-policy`, `/terms-and-conditions`, `/disclaimer`, `/cookies-policy`

### Client (`/client/*`)
`login`, `signup`, `forgot-password`, `reset-password`, `mfa/setup`, `mfa/verify`, `mfa/recovery`, then authenticated: `dashboard`, `journey`, `matters`, `matters/:matterId`, `documents`, `genie`, `messages`, `callback`, `settings`

### Admin (`/admin/*`)
`login`, `mfa/setup`, `mfa/verify`, `mfa/recovery`, then authenticated: `dashboard`, `chat`, `conversations`, `analytics`, `escalations`, `clients`, `callbacks`, `journey`, `settings`. Plus `/admin/manage/kb`.

### Real vs placeholder (as-built)

| Page | State | Notes |
|---|---|---|
| `client/journey` | Real | `useClientJourney`, `client-journey`, `journey-status`, `intake-url` |
| `client/dashboard` | Real | `useClientJourney`, `journey-status`, `intake-url` |
| `client/documents` | Real | Status only; Clio handoff link removed, completed files delivered by the Genie team |
| `client/callback` | Real | `admin-requests` |
| `client/settings` | Real | `useAuth`, `useClientJourney` |
| `client/genie` | Partial | Persists conversations; calls `personal-genie` |
| `client/messages` | Placeholder | No data |
| `admin/journey` | Real — workbench | `admin-journey-actions`, `journey-status`, `client-journey` |
| `admin/dashboard` | Real | `admin-journey-actions`, `journey-status` |
| `admin/clients` | Real | `admin-journey-actions`, `journey-status` |
| `admin/conversations` | Real | `loadAdminConversations`, `fetchAdminMessages` |
| `admin/callbacks` | Real | `admin-requests` |
| `admin/chat` | Partial/mock | Not wired to live conversation data |
| `admin/analytics` | Placeholder | — |
| `admin/escalations` | Partial | Escalated conversations queue; no Make/Clio handoff |
| `admin/settings` | Thin | No DB writes |
| `admin/manage/kb` | Placeholder | — |

### Target screen changes [TARGET]

**Client portal**
- Questionnaire → intelligent online intake (new).
- Ask the Genie → conversational AI intake assistant (enhance existing).
- My Journey → progress from purchase through court acceptance (remap).
- Documents → review, request corrections, approve (rework; add real files).
- Missing Information → personalised requests (enhance).
- Callback Requests → concierge communication (enhance).

**Employee dashboard**
- Journey Workbench → intake and document-preparation progress (enhance).
- AI Intake Review → extracted answers for verification (new).
- Missing Information → unanswered questions and follow-up tasks (enhance).
- Genie Document Preparation → generate court forms (new).
- Quality Control → independent review routing (new).
- Client Approval → corrections, signatures, approvals (new).
- Filing Queue → submissions, rejections, acceptance confirmations (new).

---

## 10. Current AI (as-built)

### 10.1 Public bot — `ask-the-genie`
| Guard | Value |
|---|---|
| History messages sent | 10 |
| Max input length | 1,000 characters |
| Rate limit | 20 requests / 10 minutes |
| Upstream timeout | 30 seconds |
| Provider retries | 3 attempts |

- **Unauthenticated and public.** No JWT verification.
- Route allowlist enforced in `src/components/feature/genie/genieService.ts`.
- `ALLOWED_ORIGINS` drives CORS.
- Provider abstraction: `supabase/functions/_shared/ai/provider.ts`.
- Static curated knowledge in `_shared/genie/knowledge.ts`; prompt in `_shared/genie/prompt.ts`.

### 10.2 Personal Genie — `personal-genie`
- JWT + **AAL2** required; `client_id` comes from the token, never the body.
- Loads context through `get_genie_context()` (AAL2-gated, minimised fields).
- Persists `user`/`assistant` rows via the user client/service role; escalation sets `status = 'escalated'` with a fixed reply and no model call.
- Live provider is **Gemini**; Claude exists only as an unused adapter in `_shared/ai/provider.ts` (`CLAUDE_API_KEY`, `AI_PROVIDER`).

### 10.3 Provider abstraction
`_shared/ai/provider.ts` supports Gemini, Groq and a Claude path (`claude-sonnet-4-20250514`) but has zero importers. Reviving and hardening it is cheaper than starting over — but it needs a real SDK, structured-output validation, retries/rate limits, secrets management and per-task data minimisation.

### 10.4 Safety posture
The Genie is an informational assistant for self-represented Californians, **not a lawyer**. Preserve the existing `RULES` block verbatim and extend it for the document workflow: no legal advice, no choosing remedies, no invented facts.

**The existing chatbot is not a document-generation engine. Do not treat it as one.**

---

## 11. Genie 2.0 target design

### 11.1 Document-engine approach — settled

```
Client intake → Claude conversational interview → structured answers as JSON → court form populated from the JSON
```

There is **no separate deterministic field-mapping layer**. The client explicitly rejected Clio-style mapping.

The JSON is a **first-class artifact**: stored, versioned, re-readable by QC, review, correction and filing. Benefits:
- Field-level provenance for every value.
- Cheap correction: update JSON → re-render, instead of re-running the interview.
- Deterministic population from validated JSON.
- One JSON serves every document in the client's package ("ask once, reuse").

### 11.2 Claude's role and hard boundary

Claude may:
- Understand natural-language intake answers.
- Extract information needed for court forms.
- Identify incomplete or inconsistent information.
- Suggest factual follow-up questions.
- Organise verified information into structured fields.
- Assist employees with administrative summaries and follow-ups.

Claude may **not**:
- Provide legal advice.
- Choose legal remedies.
- Invent or infer facts.
- Silently promote an unverified value into an authoritative form field.

Required controls:
- Per-service JSON schema validation before anything downstream reads it.
- Required-field and cross-field consistency checks.
- Provenance on every field, displayable to the reviewer.
- Gap detection feeding Missing Information (ask only for what is still needed).
- Human verification and independent QC before release.

### 11.3 Intake by package

| Package | Intake |
|---|---|
| Essential | Multi-step, mobile-friendly, bilingual questionnaire with draft/resume and conditional questions per service. Claude identifies gaps. |
| Plus | Conversational AI interview (Ask the Genie) with factual follow-ups; human concierge available, up to two scheduled calls. |
| Signature | Personalised preparation checklist → 45-minute human telephone intake; Claude assists behind the scenes; sensitive sections can be completed privately in the portal. |

Every client is offered fee-waiver assistance through the same intake. If information is missing, Genie generates a personalised follow-up checklist rather than repeating the interview.

**Fee-waiver data rule:** FL-150 needs sensitive means-tested financial data. Capture it directly on the fee-waiver section and **keep it out of what is sent to Claude** (client email Q11).

### 11.4 Genie document engine

Build a subsystem that can:
- Run intake as a Claude conversation and emit validated structured JSON per service.
- Populate official California Judicial Council forms from that JSON, with field-level traceability.
- Handle required/conditional fields, formatting, pagination, attachments and service-specific document sets.
- Produce reviewable drafts and final versions; re-render cheaply after corrections.
- Prevent unsupported AI-generated facts from reaching a form.

**Reality check:** the repository has **zero** form files and **zero** PDF/DOCX generation code. Acquiring forms, defining JSON schemas, and keeping forms current as the Judicial Council revises them is a substantial content-and-versioning programme — its own line item, not a sub-bullet.

**Proposed Phase 1 divorce checklist** (client email Q8, for correction):
- FL-100 — Petition for Dissolution
- FL-150 — Fee Waiver Request, where requested
- Any agreement or judgment forms for an uncontested matter

FL-105 (Response) is excluded (the other party's form). Final judgment is treated as post-decree. We propose that **we** obtain forms and keep them current.

### 11.5 Quality review and client approval

Sequence: generated draft → employee verifies extracted answers → independent reviewer performs QC → client reviews → correction requests → final approval and signatures → filing ready.

All three packages include document preparation, human QC, unlimited corrections within scope, optional fee-waiver preparation, client approval and filing coordination.

DocuSign is established for the service agreement. Whether it also handles prepared-document review/signature, and whether that is email-based, embedded, or automated, is **open** (Q3). The choice determines callbacks, signer identity, versioning and what the employee dashboard must show.

### 11.6 Filing queue and court outcomes

Client-specified design:
- Approved documents enter an employee **Filing Queue** for final verification and authorised court submission.
- The queue manages submissions, rejections and acceptance confirmations.
- Genie tracks submissions and notifies clients when the court accepts or rejects.

Build:
- Filing queue on the employee dashboard.
- A filing record per document: submitted date, court, case reference, outcome, rejection reason, resubmission history.
- Client notification triggered from the recorded outcome.

**Open mechanism:** there is no general California court interface to query. Acceptance/rejection is normally confirmed by a court response to staff. Decide whether staff record the outcome (Genie notifies from that status) or Genie monitors a court portal where possible (Q4).

### 11.7 Privacy and security requirements (launch-blocking)

| # | Requirement |
|---|---|
| P1 | Claude via the **commercial API**, not Enterprise subscriptions (client supplies the API). |
| P2 | Retain Supabase as primary data platform; send Claude **only** what each task needs. |
| P3 | Encryption, RLS, employee access permissions, MFA, secure API credentials, audit logs, retention policies. |
| P4 | Investigate Anthropic **Zero Data Retention**. |
| P5 | Minimise uploads of bank statements, identification and other sensitive material. |
| P6 | Do **not** retain full telephone recordings by default; evaluate consent-based AI assistance while keeping a manual intake option. |
| P7 | Preserve **safe-contact preferences** for clients who may be experiencing domestic violence. |
| P8 | Claude must not give legal advice, choose remedies, or invent facts. |
| P9 | Fee-waiver financial data stays out of what is sent to Claude. |

**Safe-contact is a per-client flag that gates every outbound channel** — email, SMS, callbacks, appointment reminders, portal notifications, milestone updates. It also affects what sensitive information is visible on shared employee screens, and must be reconciled with court-notice/filing deadlines. Agree the escalation path up front (Q9).

### 11.8 Document storage and lifecycle

Not implemented today. Choose private Supabase Storage or a managed object store, and define a protected lifecycle for source uploads, generated drafts, QC versions, signed copies and filing receipts.

Must cover: per-client/matter access control, short-lived download URLs, encryption at rest/in transit, retention/deletion rules, file type/size controls, malware scanning, and audit history.

### 11.9 Backend and integrations

- **Supabase** remains Auth + Postgres + RLS (pending confirmation, Q7).
- **Node.js** service is proposed for: verified Shopify webhooks and idempotent provisioning, authenticated workflow APIs, Claude calls, document generation, storage, DocuSign callbacks, audit/retries/background jobs.
- The service must enforce authorisation independently of the React UI. **No privileged key in the browser.**
- **The browser must not be trusted to assert that payment succeeded.**
- **Make.com:** cover purchase capture, client/matter creation, notifications and operational actions before retiring the scenarios. We have access and authored the scenarios; no client export is needed.
- **Transactional email:** replacing Make also removes branded journey emails. Confirm SendGrid and whether EN/ES templates exist (Q13).

### 11.10 Schema changes likely required

- New lifecycle values for documents/review/approval/filing (current enums are too small).
- Intake submissions/answers with per-service versioning; drafts/resumes.
- Structured JSON answer sets with provenance.
- Document assets and versions (real storage).
- QC reviews/sign-offs, corrections, approvals, signatures.
- DocuSign envelopes/status.
- Filing records and court outcomes.
- Appointments/concierge assignment and safe-contact preferences.
- Notifications/delivery log and audit events.
- `service_tier` must be reconciled with Essential/Plus/Signature (current CHECK is Standard/Mid-Tier/Concierge).
- `assigned_concierge` needs a real relationship (currently free text).

Do not invent shapes; design first and write SQL files for the owner to run manually.

### 11.11 Phase 0 security and debt register

| # | Issue | Severity |
|---|---|---|
| 1 | Intake link accepts **any https host** when `VITE_CLIO_DRAFT_HOSTS` is unset; value can also arrive from Make/dashboard. Retiring Clio removes the feature but the validation debt must be closed if the field remains. | High |
| 2 | `DEFERRED_tighten_messages_insert.sql` is the one defined-but-unapplied RLS fix: clients can insert any `role` into their own conversation. Confirm deploy prerequisite, then apply. | High |
| 3 | **Migration history lost.** `supabase/migrations/` is effectively empty in HEAD/index; historical migrations that dropped columns are gone. The live DB cannot be fully rebuilt from source. | High |
| 4 | **Audit trail at risk.** `doc/`, `docs/`, `Intake_Form_Mapping/` are gitignored/mostly staged for deletion; key workflow docs were untracked. Commit the workflow documentation set. | High |
| 5 | Duplicate `FinalWorkflow.md` (repo root and `Updated_Workflow/`) with drift risk. Root copy is identical today; keep one authoritative file. | Medium |
| 6 | Three divergent AI paths (`ask-the-genie` Gemini/Groq, `personal-genie` Gemini, unused provider Claude), no shared hardened layer. | Medium |
| 7 | `intake_submissions` dead code; table absent from `ALL_TABLE.sql` — verify production. | Low |
| 8 | `intake_url` CHECK is `NOT VALID`; `tasks` statement in `SUPABASE_RLS_JOURNEY.sql:400` will fail (table absent). | Medium |
| 9 | `communications` and `staff` are deny-all orphans; decide to wire or drop. | Low |
| 10 | `clients.clio_contact_id` / `matters.clio_matter_created_at` are legacy; retire after the workflow no longer needs them. | Low |

**Clio blast radius:** ~600 references across 82 source files (Shopify, by comparison, is ~704 references across 65 files). Size this explicitly; removal is cleanup debt, not an API integration.

---

## 12. Phase model

The client's sequencing is the spine.

| Phase | Scope | Exit criterion |
|---|---|---|
| **0 — Stabilise** (independent of client answers) | Apply the deferred RLS fix; close permissive intake-URL path; recover/reconstruct migration history; commit the workflow docs; reconcile the duplicate `FinalWorkflow.md`; size Clio cleanup | Known-good baseline, reproducible DB, no open high-severity items |
| **1 — Fictional California divorce, end-to-end** | Intake (questionnaire + conversational), Claude structuring, gap detection, document engine on the divorce form set, staff verification, independent QC, client review/correction, approval, filing readiness, court outcome capture; full fake client | Client's stated first test: fictional divorce from intake to a filing-ready package, reviewed and reproducible |
| **2 — Custody and domestic violence** | Additional services, form sets, conditional intake branches, DV safe-contact model | Both services running on the Phase 1 engine |
| **3 — Filing at scale** | Staff filing queue, submission tracking, rejections/resubmission, acceptance capture, client notifications | Filing queue and outcome tracking operational |
| **4 — Commercial hardening** | Three packages live with differentiated intake/concierge, signature and fee-waiver paths, DocuSign, tier SLAs/scheduling, Claude cost controls | Packages purchasable end-to-end with stated service levels |
| **5 — Post-filing** | Genie Care $49/$79 memberships, recurring billing, ongoing document organisation | Optional; scope to be confirmed |

Phases 1–2 are the client's priority; do not dilute them with Phase 3–5 work.

---

## 13. Open decisions (input list for the Timeline)

Full wording is in `CLIENT_EMAIL_REVISED.md`.

| # | Decision | Blocks | Status |
|---|---|---|---|
| D1 | Document storage location, retention, access | Phase 1 | Open — Q1 |
| D2 | Make.com removal confirmation | Phase 1 | Open — Q2 (drop recommended; we own the scenarios) |
| D3 | DocuSign interaction pattern for prepared documents | Phase 1 | Open — Q3 |
| D4 | Court outcome capture: staff records vs Genie monitors | Phase 3 | Open — Q4; rest of filing design settled |
| D5 | Claude data boundary, retention, ZDR, MFA, recording policy, intake question sets | Phase 1 | Open — Q5 |
| D6 | Drop or pause Clio-dependent work | Phase 0 | Open — Q6; **drop** recommended |
| D7 | Node.js confirmation, Supabase retention, hosting | Phase 1 | Open — Q7 |
| D8 | Phase 1 divorce form checklist | Phase 1 | Open — Q8; approach settled, default proposed |
| D9 | Safe-contact preferences for DV clients | Phase 1 (safety) | Open — Q9 |
| D10 | Service levels and staffing coverage | Phase 4 | Open — Q10 |
| D11 | Fee-waiver scope in Phase 1 and the Claude data boundary for it | Phase 1 | Open — Q11 |
| D12 | Signature preparation checklist content | Phase 1 | Open — Q12 |
| D12a | Whether all three packages launch on divorce, or fewer | Phase 1 | Open — Q12 |
| D13 | Transactional email provider and EN/ES template state | Phase 1 | Open — Q13 |
| D14 | Genie Care scope | Phase 5 | Open — Q14 |
| D15 | QC roles, reviewer definition, audit trail | Phase 1 | **Internal** — no client input required |
| D16 | Clio data migration | — | **Settled — sample data, no action** |
| D17 | Claude API volume/billing | — | **Settled — client supplies the API; not a cost line** |

---

## 14. Build and verification status

Last verified state (re-confirm before relying):

| Command | Result |
|---|---|
| `npm run type-check` | Passes |
| `npm run build` | Passes (large-chunk warnings) |
| `npm run lint` | Historically fails on two `react-refresh/only-export-components` warnings (`src/hooks/useCart.tsx`, `src/lib/auth-context.tsx`); fix early so lint can gate |
| Tests | Vitest 5 + jsdom + React Testing Library; a small set of test files exists. No end-to-end or document-engine tests. |

---

## 15. Known gaps and cleanup list

**Workflow / product**
1. No in-app questionnaire — intake is greenfield.
2. No document engine, no form assets, no PDF/DOCX generation.
3. No document storage.
4. No DocuSign integration.
5. No filing queue or court-outcome tracking.
6. No signature/review/approval lifecycle.
7. No safe-contact model.
8. No Claude path in production.
9. No staff role model for employee/QC separation.

**Schema / SQL**
10. Stage names and document/missing-info statuses are CHECK-constrained; Genie 2.0 needs new values/tables.
11. `service_tier` values do not match Essential/Plus/Signature.
12. `intake_submissions` absence/dead code.
13. `SUPABASE_RLS_JOURNEY.sql:400` references a non-existent `tasks` table.
14. `matters.intake_url` CHECK is `NOT VALID`.
15. `communications`/`staff` orphans.
16. Migration history lost.

**Application / repo**
17. `npm run lint` gate.
18. Placeholder pages: `client/messages`, `admin/analytics`, `admin/manage/kb`; mock: `admin/chat`.
19. SendGrid `send-journey-email` not built.
20. Legacy Clio references remain in code comments, internal identifiers (`clio_matter_id`, `clioMatterId`), and config (`VITE_CLIO_DRAFT_HOSTS`). User-facing Clio links, portal buttons, KB answers, and legal copy have been removed; confirm whether the data-layer fields and intake host allowlist are also retired.
21. Duplicate `FinalWorkflow.md`; untracked/gitignored workflow docs.
22. Two live high-severity security items (§11.11).

---

## 16. Do not do

- Do not execute SQL, apply migrations, deploy, or commit unless explicitly told.
- Do not add a Staff role as a side effect; the role model is an explicit decision.
- Do not reintroduce `link_sent` / `form_submitted` / `document_generated` status keys.
- Do not write to `consumer_status` from application code.
- Do not use `is_staff_or_admin()` / `is_staff_mfa()` in new code — use `is_admin()`.
- Do not reference dropped `matters` columns.
- Do not restyle the UI; preserve the existing design.
- Do not treat the existing chatbot as a document-generation engine.
- Do not trust the browser to assert payment success.
- Do not put a privileged key in the browser.
- Do not send fee-waiver financial data to Claude.
- Do not present our proposals (Node.js, Make removal, storage, DocuSign-for-signing) as client decisions.
- Do not build temporary Clio workflows.

---

## 17. Reference files

### Direction and analysis
- `Updated_Workflow/CLIENT_EMAIL_REVISED.md` — our confirmed restatement and 14 open questions.
- `Updated_Workflow/NEW_WORKFLOW_CHANGE_IMPACT_OPENCODE.md` — technical baseline for the Timeline.
- `Updated_Workflow/NEW_WORKFLOW_CHANGE_IMPACT.md` — earlier Codex version (partly superseded).
- `Updated_Workflow/OPENCODE_REVIEW_FINDINGS.md` — coverage audit and provenance corrections.
- `Updated_Workflow/OPENCODE_FINDINGS_FOR_CLAUDE.md` — verified data-access/Edge-Function audit.
- `Updated_Workflow/MILESTONE_6_STATUS_AND_REMAINING_WORK.md` — old milestone status (Clio/Make era).
- `Updated_Workflow/PERSONAL_GENIE_PLAN.md` — agent operating rules and Personal Genie phases.

### Live schema snapshots
- `Updated_Workflow/ALL_TABLE.sql` — live schema, 12 tables.
- `Updated_Workflow/RLS_POLICIES_SNAPSHOT.sql`
- `Updated_Workflow/PRIVILEGES_SNAPSHOT.sql`
- `Updated_Workflow/TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql`
- `Updated_Workflow/EXTENSIONS.sql`
- `Updated_Workflow/DEFERRED_tighten_messages_insert.sql`

### Frontend
- `src/lib/journey-status.ts` — derived journey logic
- `src/lib/client-journey.ts` — client data access
- `src/lib/admin-journey-actions.ts` — admin write path
- `src/lib/admin-requests.ts` — callback requests
- `src/lib/auth.ts` — canonical MFA implementation
- `src/lib/aal-guard.tsx` — AAL route guard
- `src/lib/genie-checkout.ts` — Shopify cart + `genie_id` + MFA gate
- `src/pages/admin/journey/` — workbench
- `src/pages/client/genie/page.tsx` — client Genie page
- `src/lib/intake-url.ts` — Clio link validation (retire/replace)

### Edge Functions
- `supabase/functions/ask-the-genie/index.ts` — public bot
- `supabase/functions/personal-genie/index.ts` — authenticated assistant
- `supabase/functions/shopify-store-products/index.ts` — Storefront proxy
- `supabase/functions/_shared/ai/provider.ts` — provider abstraction (Claude path unused)
- `supabase/functions/_shared/genie/` — prompt, knowledge, personal helpers

### Superseded / removed
- `Updated_Workflow/GENIE_JOURNEY_UPDATED_FLOW.md` — removed.
- `Updated_Workflow/UPDATED_GENIE_JOURNEY_IMPLEMENTATION_PLAN.md` — removed.
- `doc/`, `docs/`, `Intake_Form_Mapping/` — gitignored/historical; do not treat as current.
- `SUPABASE_EXISTING_SCHEMA.sql` — stale baseline.

---

## 18. Next actions

**Immediately, independent of client answers (Phase 0)**
1. Apply or confirm the deferred `genie_messages` RLS fix.
2. Close the permissive intake-URL path (or remove the Clio field after retirement).
3. Recover or reconstruct migration history; stop relying on an unreproducible database.
4. Commit the workflow documentation set; keep one authoritative `FinalWorkflow.md`.
5. Size and plan the Clio cleanup (~600 references / 82 files).

**After client answers**
6. Confirm the Phase 1 divorce form set and JSON schema (D8).
7. Design the Genie 2.0 data model and storage lifecycle (D1, D5, D11).
8. Choose the DocuSign pattern (D3) and backend boundary (D7).
9. Produce the Timeline & Milestone document: phases, dependencies, decisions and effort ranges. Our cost estimate covers build effort and infrastructure only — Claude API usage is client-supplied.
10. Build the fictional California divorce case end-to-end as the Phase 1 acceptance test; then extend to custody and DV.

**The client's priority is Genie 2.0, not the old Clio/Make journey.** Do not spend time completing Clio-dependent work.
