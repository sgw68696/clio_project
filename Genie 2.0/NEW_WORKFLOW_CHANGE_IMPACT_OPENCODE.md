# Genie Workflow Change Impact — Opencode Version

**Purpose:** Map the client's Clio-free Genie vision onto the current repository and identify what is removed, changed, and added, in a form that can be used as the technical baseline for the promised Timeline & Milestone document.

**Prepared by:** Opencode, as an independent re-verification and correction of `NEW_WORKFLOW_CHANGE_IMPACT.md` (Codex version).

**Status:** Pre-decision technical assessment. **Not** an approved implementation plan and **not** a schedule. No code, database, or external automation was changed.

**Relationship to the Codex version.** The Codex version's technical baseline was re-verified line by line and is sound — all 14 of its repository claims confirmed against source. This document supersedes it where it differs, and the differences are listed in §15. The material corrections are: attribution of three decisions, the document-engine approach, and the addition of the business rules, privacy requirements, live security register, schema-constraint reality and phase model that were missing.

---

## 1. Where the direction comes from

Getting provenance right matters here, because the Timeline document will be built on this and we should not present our own proposals as client decisions.

| Element | Origin | Status |
|---|---|---|
| Clio-free workflow, own document engine, Claude as the intake/interpretation layer, three CA services, three packages, 8-step journey, Supabase retained, commercial Claude API, privacy requirements, fictional-divorce first test, divorce → custody/DV sequencing | **Client's message** | Client direction |
| Node.js as the custom backend | **We proposed it** in the client email (Q7) | Awaiting client confirmation |
| DocuSign for prepared-document review and signature (beyond the service agreement) | **We inferred it** from the client's statement that clients provide approval and signatures | Awaiting client confirmation — see client email Q3 |
| Removing Make.com | **We proposed it** in the client email (Q2) | Awaiting client confirmation |
| Storing documents in Genie/Supabase | **We proposed it** in the client email (Q1) | Awaiting client confirmation |
| **Form-filling approach:** Claude-powered conversational intake → answers structured as JSON → court form populated from that JSON, with no separate field-mapping layer | **Client's message** (confirmed with Claude) | **Settled** — see §6 |
| **Court filing:** approved documents enter an employee Filing Queue for final verification and authorised court submission; the queue manages submissions, rejections and acceptance confirmations; Genie tracks submissions and notifies the client | **Client's message** | **Settled.** Only the outcome-capture mechanism remains open — see §5.5 |
| **Quality review roles and liability posture** | Internal engineering concern | **Not a client question.** Handled as an internal control requirement — see §4.6 and §7 |
| **Existing Clio data** | **Client confirmed** this is sample data | **Settled** — no migration required |
| **Claude API access and billing** | **Client confirmed** he supplies the API for his own usage | **Settled** — not a line item for our estimate |
| Document storage approach, DocuSign interaction pattern, Supabase retention, Claude data boundary, Phase 1 form set | Open questions | Unresolved — see §12 |

The Codex version recorded the four items above as client decisions. They are not. This has been corrected throughout.

### 1.1 The client's target workflow, as stated

> Purchase → Agreement → AI-Assisted Intake → Genie Document Generation → Quality Review → Client Approval → Filing → Court Acceptance

### 1.2 Service catalogue and packages

| Service | Court forms expected (to be confirmed with client) |
|---|---|
| Divorce | FL-100, FL-105, FL-110 / FL-115 / FL-120, FL-180 |
| Child custody | FL-300, FL-301, FL-302, FL-310 / FL-315 / FL-320 |
| Domestic violence restraining order | FL-300(DV), FL-305(DV), FL-320(DV) |
| Fee waiver (offered to every client) | FL-150 |

| Package | Price | Intake | Human assistance |
|---|---|---|---|
| Essential | $999 | Secure mobile-friendly online questionnaire; Claude identifies missing information | Document preparation, human QC, unlimited corrections, optional fee-waiver prep, approval, filing coordination |
| Plus | $1,499 | Conversational AI interview through Ask the Genie with factual follow-up questions | As above, plus concierge assistance including up to two scheduled calls |
| Signature | $1,999 | 45-minute telephone intake with a named primary concierge; evening/weekend availability when staffed; Claude assists behind the scenes; sensitive sections may be completed privately through the portal | As above, plus named concierge, priority admin support, unlimited reasonable admin calls and chat during staffed hours, proactive milestone updates |

**Service levels stated by the client:** appointments within 24 hours of purchase (Signature, subject to availability); initial draft within 48 business hours of intake completion, subject to matter complexity; all tiers include document preparation, human quality control, unlimited corrections within purchased scope, optional fee-waiver preparation, client approval and court filing coordination. Court fees and third-party charges are separate.

**Post-filing:** optional Genie Care memberships at $49 and $79 per month for continued administrative support and document organisation. Scope to be confirmed.

**Positioning constraint (from the client):** the service is strictly legal document preparation and administrative assistance — not legal advice and not attorney representation. This is a design constraint on disclaimers, review sign-off, audit trail and marketing copy, not just a legal formality.

---

## 2. Current repository baseline — verified

Verified by full read-only audit of the repository (331 files excluding `node_modules`) against the schema snapshots in `Updated_Workflow/`.

### 2.1 Application

- React 19 + TypeScript 5.8 + Vite 8, Tailwind 3, react-router-dom 7.
- **Separate client and admin portals**, independently guarded: `/client` (`dashboard, journey, matters, matters/:matterId, documents, genie, messages, callback, settings`) with `ClientLayout` + `RequireClient` at `src/router/config.tsx:278-301`; `/admin` (`dashboard, chat, conversations, escalations, clients, callbacks, journey, settings`) with `AdminLayout` + `RequireAdmin` at `src/router/config.tsx:231-247`.
- i18n via i18next + react-i18next, `en` and `es`, three namespaces (`adminJourney`, `genie`, `journey`) — `src/i18n/index.ts:6-17`.
- Vitest 5 + jsdom + React Testing Library; four test files exist (`src/lib/auth-context.test.tsx`, `genie-checkout.test.ts`, `sanitize-html.test.ts`, `session-timeout.test.ts`).
- `src/lib/supabase.ts:3-19` creates the browser client from `VITE_PUBLIC_SUPABASE_URL` and `VITE_PUBLIC_SUPABASE_ANON_KEY`. **No service-role key appears anywhere in `src/`** — verified by exhaustive search. The only service-role usage is server-side at `supabase/functions/personal-genie/index.ts:274`.

### 2.2 Server-side

- All server work today is **Supabase Edge Functions on Deno**. There is no `deno.json`, no import map, and no `supabase/config.toml`; `deno.lock` sits at the repository root, not under `supabase/functions/`. Import specifiers are hardcoded URLs.
- `npm` scripts are only `dev, build, preview, lint, type-check, test` (`package.json:6-13`). No `start`, no server entry point, no `server/`, `api/` or `backend/` directory.
- `express`, `fastify`, `koa`, `next`, `@docusign`/`docusign`, `node-fetch`, `http.createServer` — **zero occurrences** in application source.

### 2.3 Integrations actually implemented

| Integration | State | Evidence |
|---|---|---|
| Shopify | **Deeply implemented** — ~704 references across 65 code files. Browser cart gate + Storefront API proxy. `createCart` requires an `aal2` (MFA-satisfying) JWT. | `src/lib/genie-checkout.ts:37-53, 178-217, 293-369`; `supabase/functions/shopify-store-products/index.ts:29-61, 253-355` |
| Supabase Auth + Postgres | Implemented, browser-direct, RLS-governed | `src/lib/supabase.ts`; `Updated_Workflow/RLS_POLICIES_SNAPSHOT.sql` |
| AI (support assistants) | **Google Gemini `gemini-3.7-flash`** for both `ask-the-genie` and `personal-genie`; Groq `groq/compound-mini` as an optional secondary in `ask-the-genie` only | `supabase/functions/ask-the-genie/index.ts:77-78, 99-142, 163-221`; `personal-genie/index.ts:167-230` |
| **Claude / Anthropic** | **Not in production.** Exists only in `supabase/functions/_shared/ai/provider.ts` (272 lines), which supports a `claude` path (`claude-sonnet-4-20250514`, `CLAUDE_API_KEY`) but has **zero importers** — referenced only by a comment at `personal-genie/index.ts:167` | `supabase/functions/_shared/ai/provider.ts:177-190, 249-272` |
| Vector retrieval | **Live.** pgvector extension with `match_knowledge_base(...)` semantic retrieval over the knowledge base | `Updated_Workflow/EXTENSIONS.sql`; `TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:1225` |
| Make.com | **External only.** No `make.com` URL or outbound call in `src/` or `supabase/`. No `make.json` in the repo | `Updated_Workflow/GENIE_JOURNEY_UPDATED_FLOW.md:72`; `MILESTONE_6_STATUS_AND_REMAINING_WORK.md:29` |
| Clio | **External only**, via pasted links. No API call. ~600 references across 82 source files | See §4 |
| DocuSign | **Not present.** Zero occurrences in `src/` or `supabase/` | — |
| SendGrid | Referenced in code comments and plans only; no SDK or client | `src/lib/admin-journey-actions.ts:25` |
| Stripe | One code mention, no SDK | — |

### 2.4 Data model

`Updated_Workflow/ALL_TABLE.sql` — 537 lines, **12 tables**: `callback_requests`, `clients`, `communications`, `consumer_status`, `documents`, `genie_conversations`, `genie_messages`, `journey_stages`, `make_order_tracking`, `matters`, `missing_information`, `staff`. Plus 27 SQL functions in `TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql`.

**The `documents` table has exactly seven columns** — `id`, `matter_id`, `name`, `status`, `last_updated`, `created_at`, `updated_at` (`ALL_TABLE.sql:192-214`). **There is no file path, storage reference, bucket or object key.** No `INSERT INTO storage.buckets` anywhere; no `.storage.from(`, `.upload(`, `.download(`, `createSignedUrl` or `getPublicUrl` call in application source. The current `documents` rows do not constitute document storage.

`missing_information` carries free-text `attachment_url` / `attachment_name` / `attachment_type` columns (`ALL_TABLE.sql:487-489`), but they are plain text, are never written by any code in this repository, and are not storage objects.

### 2.5 Current journey

Nine stages (`src/lib/client-journey.ts:3-13`): `Genie Welcome`, `Genie Discovery`, `Genie Received`, `Genie Gold Review`, `Genie Follow-Up`, `Genie Workshop`, `Genie Final Check`, `Genie Portal`, `Wish Granted`.

These are a **sales-and-onboarding funnel**, not the client's new 8-step workflow. Their names are locked by database `CHECK` constraints (see §9.2), so remapping is a schema migration.

### 2.6 Current intake mechanism — and a correction to the client's premise

There is **no in-app questionnaire**. `src/pages/client/layout/Sidebar.tsx:22-24` states:

> *"`/client/intake-forms` was removed from here when the questionnaire moved to Clio Draft. The route and page were deleted but this link was left behind, so it navigated to a path that no longer resolved."*

The intake mechanism today is: staff paste a Clio Draft questionnaire URL into `matters.intake_url` → the client opens it externally → the client returns to the portal and presses "mark questionnaire done" → the RPC `mark_intake_submitted` sets `matters.intake_submitted_at`.

**Implication:** the client asked to enhance "the existing Questionnaire". That surface does not exist in the code. The intake UI is greenfield, while the surrounding dashboard, journey and missing-information machinery remains reusable. This should be stated plainly to the client (it is now in the revised email).

### 2.7 `intake_submissions` — a correction to the Codex version

The Codex version said the `intake_submissions` utilities *"may provide a starting point"*. They are **dead code**:

- 6 of the 7 exported functions have **zero call sites** anywhere in `src/`.
- Only `markIntakeSubmitted` is called, from one file: `src/pages/client/MarkIntakeDone.tsx:4,53`. It invokes the RPC `mark_intake_submitted`, which writes `matters.intake_submitted_at` and nothing else.
- The six `.from('intake_submissions')` query sites in `src/lib/intake-submissions.ts:34, 52, 74, 93, 118, 142` are unreachable in production.
- The **table is not defined in `ALL_TABLE.sql`** and no `SUPABASE_INTAKE_SUBMISSIONS.sql` exists in the repository. `Updated_Workflow/FinalWorkflow.md:526` flags this as unverified.

There is no reusable form data layer. The intake build starts from zero.

### 2.8 Form assets and generation code

**None.** No PDF or DOCX generation library, no document templates, no California Judicial Council form files, no form-filling code of any kind. `Intake_Form_Mapping/` (6 files) contains the only court-form mapping work in the repository: it maps **UD-115** (Unlawful Detainer) against the Clio Grow intake, with a 36-row forward field table, a 24-row reverse table, and a gap list containing **6 Critical** items. It is orphaned — referenced by no workflow document, and inside a gitignored path.

### 2.9 Current workflow documentation set

| File | State |
|---|---|
| `Updated_Workflow/FinalWorkflow.md` | Authoritative handoff; **untracked** in git |
| `Updated_Workflow/MILESTONE_6_STATUS_AND_REMAINING_WORK.md` | Build-status matrix; **untracked**. Says at `:29` that Make.com connection is net-new work, not an existing feature |
| `Updated_Workflow/ALL_TABLE.sql`, `PRIVILEGES_SNAPSHOT.sql`, `RLS_POLICIES_SNAPSHOT.sql`, `TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql`, `EXTENSIONS.sql`, `DEFERRED_tighten_messages_insert.sql` | The only record of the live database |
| `doc/`, `docs/`, `Intake_Form_Mapping/` | **Gitignored**; most staged for deletion. `doc/PLATFORM_CHANGES_REQUIRED.md` and `doc/PURCHASE_AUTH_AND_GENIE_ID_FLOW.md` were never committed |
| Root `FinalWorkflow.md` | Near-duplicate of the `Updated_Workflow/` copy, different content. Drift hazard |

`MILESTONE_6_STATUS_AND_REMAINING_WORK.md:65,72` still proposes writing `matters.clio_matter_id` and `clio_grow_id`, which `FinalWorkflow.md:173` lists as columns that no longer exist. The document set contradicts itself.

---

## 3. Removals and deprecations

Removal should follow a migration decision and an inventory of live production data and external services. It is not an immediate destructive cleanup — Clio still holds live client matters.

### 3.1 Make.com automation

External to the repository; its live configuration is unknown to us and must be obtained from a Make export before it can be retired. The replacement must explicitly cover the events currently assigned to Make: purchase event capture, client and matter record creation, welcome and intake emails, journey-stage notifications, escalation handoff to Clio tasks, and HubSpot updates. `doc/PERSONAL_GENIE_CONNECTION_SPEC.md:19-655` documents five scenarios by intent, not by live configuration.

### 3.2 Clio-specific intake and portal handoff

- Staff-pasted Clio Draft questionnaire URLs in `matters.intake_url` (`ALL_TABLE.sql:425`).
- The Clio Draft host allowlist and URL validation in `src/lib/intake-url.ts` — with the security note in §10.1.
- Client CTAs opening an external Clio questionnaire — `src/pages/client/journey/page.tsx:131,135`; `src/pages/client/dashboard/page.tsx:58`.
- Staff actions and copy assuming intake completion is observed in Clio Draft — `src/pages/admin/journey/JourneyActions.tsx:282-314`; `src/lib/admin-journey-actions.ts:570,664`.
- Clio Client Portal links — `src/pages/client/documents/page.tsx:349,488` link to `https://clients.clio.com/login`, with the comment at `:347` noting *"actual files live in Clio"*.
- Clio deep links in staff dashboards and workbench components.
- The `journey.staffHint.welcome` string at `src/i18n/local/en/journey.ts:60` (*"Make.com created the Clio contact and matter from the Shopify order"*) and its Spanish counterpart at `src/i18n/local/es/journey.ts:65`.

### 3.3 Clio-specific data and labels

`clients.clio_contact_id` exists (`ALL_TABLE.sql:55`, partial index `:73-75`) and is written by a DB trigger (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:608-614`). `matters.clio_matter_created_at` exists (`:428`).

**Do not infer that a documented field currently exists.** `FinalWorkflow.md:173` lists these `matters` columns as no longer present: `matter_number`, `clio_matter_id`, `clio_grow_id`, `shopify_order_id`, `shopify_order_at`, `shopify_product_id`, `assigned_staff_id`. `src/lib/admin-journey-actions.ts:41-46` confirms the same. Verify the live schema and existing data before removing any field, index, policy or migration artifact.

### 3.4 Clio blast radius

**~600 Clio references across 82 source files.** This is the single largest change surface in the project and should be sized explicitly in the Timeline document. For comparison, Shopify — the one deeply implemented integration — is ~704 references across 65 files.

`Intake_Form_Mapping/` should also be archived or converted: it is the only existing artefact of manual form mapping and directly informs the approach decision in §6.3.

### 3.5 Superseded workflow documentation

`doc/PLATFORM_CHANGES_REQUIRED.md`, the Milestone 6 status report, `doc/requirements.md`, `doc/5.md`, `doc/PERSONAL_GENIE_CONNECTION_SPEC.md` and the earlier final-workflow material all encode Clio and Make assumptions. Mark them superseded once the new architecture is agreed, so an implementation team does not follow conflicting instructions. Resolve the duplicate `FinalWorkflow.md` and the `clio_matter_id` contradiction at the same time.

---

## 4. Existing areas requiring modification

### 4.1 Purchase-to-account provisioning

The current account-first Shopify flow creates a Genie ID and carries it into checkout as a cart attribute (`src/lib/genie-checkout.ts:284-291`). Documented downstream matching and post-purchase provisioning rely on Make. Keep the checkout behaviour as a reusable foundation, but design a secure replacement covering:

- Shopify webhook verification (signed HMAC, not a browser assertion)
- idempotent client and matter provisioning
- package, service and language capture
- order reconciliation

**The browser must not be trusted to assert that payment succeeded.** Note that `clients.genie_id` is genuinely protected: `NOT NULL`, unique, write-once, with a `protect_clients_genie_id()` trigger (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:256`; `FinalWorkflow.md:149,153`). That guarantee is implemented and should be preserved.

### 4.2 Backend architecture

The application uses Supabase Edge Functions (Deno) for server-side work. The client's direction implies a custom backend; **we proposed Node.js, and the client has not yet confirmed it.** This is an open decision with wide blast radius: authentication token validation, database access pattern, secrets management, webhook handling, deployment, logging, background jobs, and operational runbooks.

**Supabase Auth and Postgres can remain the data and auth foundation** unless the client intends to replace them too — also unconfirmed (client email Q7).

The Deno functions are small and few: `ask-the-genie` (280 lines), `personal-genie` (551 lines), `shopify-store-products` (462 lines), plus a shared AI provider that is currently unused. A migration to a Node backend is therefore lower-risk than the raw function count suggests — but it must be a decision, not a drift.

### 4.3 Intake and structured client data

Replace the external Clio intake link with a Genie intake experience. There is **no existing form data layer to reuse** (§2.7), so this is a build, not an extension.

Required capabilities: multi-step with draft and resume, conditional questions per service, bilingual (EN/ES) parity, file upload for source documents, sensitive-section privacy, and explicit consent capture. The current schema and screens are not sufficient for any of these.

Claude should assist with organising client-provided answers, identifying omissions and inconsistencies, and proposing factual follow-up questions. **A hard boundary is required between AI suggestions and verified client or staff data.** The client has stated this directly: *"Claude will not provide legal advice, choose legal remedies, or invent information."* Generated or inferred values must never silently become authoritative form inputs — this principle holds regardless of which form-filling approach is chosen.

### 4.4 Journey, admin and client portal

The nine-stage journey and the client and admin views are reusable UI and operational foundations, but the stages are a sales funnel and must be remapped onto the client's 8-step workflow. **This is a schema migration, not a relabel** (§9.2).

The client has named the specific screens to enhance:

| Employee dashboard | Client portal |
|---|---|
| Journey Workbench | Questionnaire → intelligent online intake |
| AI Intake Review (new) | Ask the Genie → conversational AI intake assistant |
| Missing Information | My Journey → purchase through court acceptance |
| Genie Document Preparation (new) | Documents → review, request corrections, approve |
| Quality Control (new) | Missing Information → personalised requests |
| Client Approval | Callback Requests → concierge communication |
| Filing Queue (new) | |

Premium-care fields already exist partly in the schema: `consumer_status.assigned_concierge` and `last_contact_at` (`ALL_TABLE.sql:149-150`). Note `assigned_concierge` is free-text `text` with **no FK to `staff`** — a named concierge needs a real relationship to the staff record for routing and audit.

### 4.5 AI implementation

The live assistants are Gemini-based support chatbots. The new workflow requires materially different capabilities: interpreting intake, structuring facts, identifying gaps, and supporting document preparation. These are separate systems with their own data boundaries, prompt and tool design, validation, auditability, human review, failure handling and evaluation.

**The existing chatbot is not a document-generation engine** and must not be treated as one.

Concrete starting point: `supabase/functions/_shared/ai/provider.ts` already implements a Claude path (`claude-sonnet-4-20250514`, `CLAUDE_API_KEY`, `AI_PROVIDER` switch) but has zero importers. Reviving and hardening it is cheaper than starting from zero — but it also needs a real provider SDK, server-side secret management, retry and rate-limit handling, structured output validation, and per-task data minimisation.

### 4.6 Document status and client review

The client Documents page reads status rows and currently links out to Clio for delivery. Rework it to support the new lifecycle: generated draft → staff verification → independent quality review → client review → correction request → approval and signature → filing ready → filed → court accepted or rejected. Exact states, and who may advance them, need specifying together with the review roles (client email Q10).

DocuSign use is established for the service agreement. The interaction pattern for prepared documents remains open (email link, embedded signing, or automated envelope workflow) and determines whether we need embedded signing, outbound email, envelope status callbacks, signer identity resolution, document version handling, and what the staff dashboard must display.

---

## 5. New capabilities

### 5.1 Custom backend service

Design and implement if confirmed. Likely responsibilities:

- Shopify webhook verification and idempotent order provisioning
- authenticated APIs for intake, client records, workflow actions and staff operations
- Claude API calls with server-side secrets and minimal required data
- document-generation orchestration and safe file operations
- DocuSign envelope creation and status callbacks, if required
- audit events, operational logging, rate limits, retries and background jobs

The service must enforce authorisation independently of the React UI. Define how it validates Supabase Auth JWTs, and whether it uses a restricted database role, service-role credentials, or a narrow RPC boundary. **No privileged key belongs in the browser** — currently true, and must stay true.

### 5.2 Secure document storage and lifecycle

Select an approach and define a protected lifecycle for source uploads, generated drafts, QC versions, signed copies and filing receipts. Options: private Supabase Storage, or a separate managed object store. The repository implements neither today.

The design must cover per-client and per-matter access control, short-lived download URLs, encryption at rest and in transit, retention and deletion rules, file type and size controls, malware scanning, and audit history. It must also cover the client's specific request to minimise uploads of bank statements, identification documents and other sensitive material.

### 5.3 California form / document engine

Create a form-generation subsystem that can:

- run the intake as a Claude conversational interview and emit a validated, structured JSON answer set per service
- populate official California Judicial Council forms from that JSON, with **field-level traceability back to the verified source**
- support required and conditional fields, formatting, pagination, attachments, and service-specific document sets including the optional fee waiver
- produce reviewable drafts and final versions, and re-render cheaply from a corrected JSON when a client requests changes
- prevent unsupported AI-generated facts from being inserted without client or staff verification

**Approach:** see §6. The pipeline is conversational intake → structured JSON → form population, with no separate field-mapping layer. **Caveat on effort:** there are zero form files and zero generation code in the repository today (§2.8). Acquiring the Judicial Council forms, defining the JSON schema per service, and keeping both current as the council revises forms is a substantial content-and-versioning effort that must appear as its own line item in the Timeline, not as a sub-bullet of the engine.

### 5.4 DocuSign integration

Keep the established use for the service agreement, and add the agreed workflow for prepared-document review and signature: consent capture, envelope creation, signer identity, status callbacks, audit events, and signed-document return and storage. The interaction pattern remains an open decision.

### 5.5 Filing coordination and court outcomes

The client has specified this design, and it is not an open question in its current form:

> *"Approved documents enter the employee filing queue for final verification and authorized court submission."*
> *"Filing Queue manages court submissions, rejections, and acceptance confirmations."*
> *"Genie tracks the documents we submit and notifies clients when the court accepts or rejects them."*

So: **staff perform the submission**, through an employee-facing Filing Queue that is one of the named dashboard surfaces (§4.4). Genie's role is to track what was submitted, record the outcome, and notify the client. Court filing coordination is included in all three packages (client line 57).

Build:
- a filing queue on the employee dashboard — submissions, rejections, acceptance confirmations
- a filing record per document: submitted date, court, case reference, outcome, rejection reason, resubmission history
- client notification triggered from the recorded outcome

**One open mechanism:** there is no general California court interface to query, so acceptance or rejection is normally confirmed by a court response to staff rather than detected automatically. The remaining question is whether staff record the outcome in the queue (and Genie notifies from that status), or whether Genie monitors for a court response where a portal makes it possible. Raised as client email Q4. This is a workflow-and-staffing decision, not an architecture one.

### 5.6 Communications and concierge operations

Define which platform sends transactional email and notifications once Make is removed, and what happens to the English and Spanish branded templates. Extend the workbench for assigned concierge, proactive outreach tasks, callback status, contact history and service-tier response expectations.

### 5.7 Fee waiver as a first-class path

Every client is offered fee-waiver preparation, with the information collected through the same intake. This is a required intake branch and a required document type (FL-150), not an optional extra.

---

## 6. The document-engine approach — settled

### 6.1 What the client asked for

> *"The other day I fed my information to Claude and I uploaded a judicial council form and it completely regenerated the whole form to me instantly. No need for that ridiculous mapping or the complicated crm that Clio has."*

### 6.2 The agreed approach

Confirmed with the client and checked with Claude:

```
Client intake  →  Claude conversational interview  →  structured answers as JSON  →  court form populated from the JSON
```

There is **no separate deterministic field-mapping layer**. The JSON produced by the intake conversation *is* the structured artifact, and form population reads from it. This replaces the Codex version's *"Map verified structured facts to form fields deterministically"*, which was the approach the client explicitly rejected.

This resolves the largest scoping question in the project. It also means the structured data layer is a first-class deliverable rather than a by-product of form filling — the JSON is stored, versioned, and re-readable by every downstream stage (QC, client review, correction, filing).

### 6.3 Why the JSON layer is an advantage

- It gives field-level provenance for free: every value in the JSON traces to a specific intake answer, a staff correction, or a document upload.
- It makes corrections cheap. A client correction updates the JSON and re-renders, rather than re-running the interview.
- It makes the document engine deterministic **at the point that matters** — form population from JSON is reproducible, even though the intake that produced the JSON was conversational.
- It supports the client's "ask once, reuse across all applicable documents" goal, because one JSON object serves every document in the client's package.

### 6.4 What the JSON layer still requires

The intake conversation is conversational, so the JSON itself can be incomplete, inconsistent, or wrong. Required controls:

- **Schema validation on the JSON**, per service, before anything downstream reads it.
- **Required-field and consistency checks** — dates, party names, amounts, cross-field sanity — before a document is generated.
- **A strict no-invention rule.** The client's own boundary applies: Claude organises and identifies gaps; it never supplies facts. A value that the client never gave must never reach a court form.
- **Provenance on every field**, recorded and displayable to the reviewer.
- **Gap detection feeding Missing Information**, so the client is asked only for what is still needed rather than repeating the interview.
- **Human verification before release**, per the client's own sequence: employee verifies the extracted answers, an independent reviewer performs quality control.

### 6.5 Remaining sub-questions

| # | Question | Why it matters | Where it is asked |
|---|---|---|---|
| 6.5.1 | The **Phase 1 divorce package checklist**. We propose a default rather than asking the client to enumerate form numbers: FL-100 (Petition for Dissolution), FL-150 (Fee Waiver Request, where requested), plus any agreement or judgment forms for an uncontested matter. FL-105 (Response) is excluded — it belongs to the other party. The final judgment form is treated as post-decree, not part of the filing-ready package. | Defines the Phase 1 form set and the shape of the JSON schema | Client email Q8 — confirm or correct our list |
| 6.5.2 | How is a form revision detected and handled — JSON schema re-mapping, re-prompt, or re-validation? | Affects long-term maintenance cost across dozens of forms | Internal design |
| 6.5.3 | Where does the fee-waiver financial data live, given it should not be sent to Claude? | Determines whether it is a separate JSON branch or a separate record | Client email Q11 |

**Not a client question:** signature-page and notarisation requirements. These are read off the actual Judicial Council forms during the build and handled as engineering detail. The client-facing signature workflow is already covered by the DocuSign decision (Q3 / §5.4) and the client's own step — *"Clients review the documents securely, request corrections if needed, and provide their final approval and required signatures."*

**Form currency ownership:** we propose that we obtain each Judicial Council form and keep it current when the council revises it. This is stated in the email as our position for the client to correct, not asked as an open question.

### 6.6 Acceptance criterion

Phase 1 is complete when a **fictional California divorce case** runs end to end — intake through filing-ready document package — and is reproducible and reviewable. This is the client's stated first test, and it is the anchor for the Timeline document.

---

## 7. Privacy, security and data-handling requirements

These come from the client's message and are launch-blocking, not optional enhancements.

| # | Requirement | Source | Design implication |
|---|---|---|---|
| P1 | Claude via the **commercial API**, not Enterprise subscriptions | client line 61 | Direct cost input; needs a billing relationship and spend controls |
| P2 | Retain **Supabase as the primary client-data platform**; send Claude **only the information necessary for each task** | client line 151 | Per-task payload minimisation; a data-sending boundary in code, not convention |
| P3 | **Encryption**, Supabase **Row Level Security**, **employee access permissions**, **multi-factor authentication**, **secure API credentials**, **audit logs**, **data-retention policies** | client line 153 | MFA is a hard requirement for staff accounts, not an option |
| P4 | Investigate **Anthropic Zero Data Retention** | client line 155 | A vendor due-diligence item with contractual implications |
| P5 | **Minimise uploads** of bank statements, identification documents and other sensitive information | client line 157 | Affects intake question design and upload policy |
| P6 | **Do not retain full telephone recordings by default**; evaluate consent-based AI assistance while maintaining a manual intake option | client line 159 | Consent capture, retention policy, and a manual intake path that must remain fully functional |
| P7 | **Preserve safe-contact preferences** for clients who may be experiencing domestic violence | client line 161 | See below — this is the highest-safety item in the client's message |
| P8 | Claude must **not provide legal advice, choose legal remedies, or invent information** | client line 76 | Enforced as a data/permission boundary and a system rule |
| P9 | **Fee-waiver financial data stays out of what is sent to Claude** | client lines 131, 157, 151 | Means-tested income and expense data is captured directly on the fee-waiver section of the intake and never sent to the model — a separate data branch from the main JSON (§6.5.4) |

### 7.1 Safe-contact preferences — P7

This needs specific handling and should be raised with the client as a dedicated question (client email Q9).

- A missed call, an SMS, an automated reminder or a portal notification may carry risk for a client experiencing domestic violence.
- "Safe-contact" must therefore be a **per-client flag that gates every outbound channel**, not a note field.
- It must interact with the concierge workflow: appointment reminders, callback requests, document-ready notifications, milestone updates and status emails.
- It must interact with staff visibility: sensitive answers and status on a shared employee dashboard can itself be a risk.
- It must be reconciled with court-notice and filing deadlines, where contact may be legally required — this is a case where the client's instruction and legal obligation may conflict and the escalation path should be agreed in advance.
- It interacts with P6: whether a phone intake is recorded at all may need to be decided per client, not globally.

### 7.2 Staff access, audit and retention

- Staff access to client material should be role-based and least-privilege, with every read and write of sensitive documents logged.
- The audit log must support the QC and approval trail in §5.3, and support the client's proactive-milestone-update commitment.
- Retention and deletion rules must be defined per record class — intake answers, source uploads, generated drafts, QC versions, signed copies, filing receipts, communications and transcripts — and must be reconcilable with the retention policy required in P3.
- `assigned_concierge` is currently free-text with no FK to `staff` (`ALL_TABLE.sql:150`); it should become a real relationship so access, routing and audit can be enforced.

---

## 8. Reusable foundations, subject to fit review

- React client and admin portal structure, layout and visual design — the client was explicit that the dashboards stay.
- Supabase Auth, client identity, Genie ID, Postgres, RLS and existing journey data, after a schema and security review.
- Shopify catalog and checkout integration, including the cart flow and Genie ID cart attributes.
- Bilingual UI/i18n infrastructure (`en`/`es`, three namespaces).
- Journey workbench, missing-information actions, callback requests, and Personal Genie conversation surfaces.
- The existing AI provider abstraction, revived and hardened, as the Claude integration point.
- Live pgvector semantic retrieval over the knowledge base, reusable for intake-support retrieval.
- Existing document status metadata as a starting point — **not** as document storage.
- `clients.genie_id` immutability, protected by trigger.
- `Intake_Form_Mapping/` as evidence of what manual mapping costs, and as a source for the required-field inventory.

**Reuse must be evaluated feature by feature.** Preserving a component does not mean its current Clio-dependent behaviour can remain unchanged.

---

## 9. Schema and data changes

### 9.1 Migration history is lost

`supabase/migrations/` is **empty in HEAD and in the index**. Three files cite migrations that no longer exist:
- `Updated_Workflow/EXTENSIONS.sql:3` — "Migrated out of `supabase/migrations/extensions.sql`"
- `Updated_Workflow/DEFERRED_tighten_messages_insert.sql:8` — "Migrated out of `migrations/20261006_zz_DEFERRED_tighten_messages_insert.sql`"
- `src/lib/client-journey.ts:32` — "see `migrations/20251001_make_order_tracking_cleanup.sql`"

The third of these — the migration that **dropped** `matter_number` and `assigned_staff_id` — is gone from the repository and from git history. **The live database cannot currently be rebuilt from source.** This is the highest-priority infrastructure issue in this document and is independent of the client's decisions.

### 9.2 Status and stage values are database-constrained

Remapping the workflow is a migration, not a relabel. Current constraints:

| Object | Constraint | Location |
|---|---|---|
| `journey_stages.stage` | `CHECK` against the 9 fixed stage names | `ALL_TABLE.sql:304-320` |
| `consumer_status.current_stage` | `CHECK` against the same 9 names | `ALL_TABLE.sql:156-172` |
| `documents.status` | `CHECK`: `not_started`, `in_progress`, `info_needed`, `prepared` | `ALL_TABLE.sql:202-213` |
| `missing_information.status` | `CHECK`: `pending`, `submitted`, `received`, `waived` | `ALL_TABLE.sql:492-503` |
| `matters.intake_url` | `CHECK` requiring `https://`, currently `NOT VALID` | `ALL_TABLE.sql:442-447` |

The client's workflow requires new lifecycle values — generated draft, staff verified, quality reviewed, client review, correction requested, approved, signed, filing ready, filed, court accepted, court rejected — which exceed every enum above. New columns or tables are required for the form-engine provenance model (field → verified source), for filing records, and for the concierge/appointment model.

### 9.3 New tables likely required

Intake submissions and answers with per-service versioning; intake drafts and resumes; document assets and versions; field-level provenance; QC reviews and sign-offs; corrections; approval and signature records; envelopes and signing status; filing records and court outcomes; appointments and concierge assignments; contact-safety preferences; notifications and delivery log; audit events.

Exact shapes are for the design phase, but the count and kind should be visible in the Timeline so the schema work is not treated as incidental.

---

## 10. Live security and technical debt register

These are live today and should be Phase 0 items regardless of the client's answers.

| # | Issue | Evidence | Severity |
|---|---|---|---|
| 10.1 | **The intake link accepts any https host.** `VITE_CLIO_DRAFT_HOSTS` is unset, so the allowlist degrades to https-only and any host is accepted, stored, and rendered to clients as "Complete your questionnaire". The code comment at `src/lib/intake-url.ts:40-42` states: *"Until then intake links are accepted on https:// alone, so any https host can be stored as a questionnaire link... the build is insecure in that state."* The value can also arrive from Make.com or a dashboard edit, not only from the workbench (`src/pages/client/journey/page.tsx:25-27`). | `src/lib/intake-url.ts:28-47, 98-102`; `src/pages/client/journey/page.tsx:92-99` | **High** |
| 10.2 | **Unapplied RLS policy.** `Updated_Workflow/DEFERRED_tighten_messages_insert.sql:8-9` states this is *"the ONLY object in the whole Supabase picture that is defined but NOT yet applied to the live database"*. The vulnerability (`:12-18`): the `genie_messages` insert policy lets a client insert **any role** into their own conversation, so a client can author assistant text and have it displayed back to them and to admins as if the Genie had said it. Its deploy dependency (`src/pages/client/genie/page.tsx`) appears already modified in the working tree, so the blocker may now be satisfiable. | `Updated_Workflow/DEFERRED_tighten_messages_insert.sql` | **High** |
| 10.3 | **Migration history lost.** See §9.1. | as cited | **High** |
| 10.4 | **Audit trail being deleted.** `doc/`, `docs/` and `Intake_Form_Mapping/` are gitignored and most are staged for deletion. `Updated_Workflow/FinalWorkflow.md`, `MILESTONE_6_STATUS_AND_REMAINING_WORK.md` and `NEW_WORKFLOW_CHANGE_IMPACT.md` are untracked. `out/` (6.2 MB, including a 4.6 MB sourcemap) is committed. 59 of the 82 Clio-referencing files are untracked local files. | `.gitignore`; `git status` | **High** |
| 10.5 | **Duplicate and contradictory workflow docs.** Two `FinalWorkflow.md` files with different content. `MILESTONE_6_STATUS_AND_REMAINING_WORK.md:65,72` proposes columns `FinalWorkflow.md:173` says were dropped. | as cited | Medium |
| 10.6 | **Three divergent AI implementations, no shared layer.** `ask-the-genie` (Gemini + Groq), `personal-genie` (Gemini only), and the unused `_shared/ai/provider.ts`. Drift risk and no Claude path in production. | `supabase/functions/` | Medium |
| 10.7 | **Make.com escalation path does not exist** despite being Milestone 6 bullet 1. Documented, not a defect — but it means "pause" is the wrong verb; there is nothing running to pause. | `MILESTONE_6_STATUS_AND_REMAINING_WORK.md:27,29,39` | Medium |
| 10.8 | **`intake_submissions` module is dead code that still compiles.** 5 of 7 exports unreferenced; table existence unverified. | `src/lib/intake-submissions.ts`; `FinalWorkflow.md:526` | Low |
| 10.9 | **Hardening TODO.** The intake URL allowlist has no configured value in any environment; the fallback is intentionally permissive. | `src/lib/intake-url.ts:35-47` | Medium |
| 10.10 | `assigned_concierge` is free-text with no FK to `staff`, so concierge assignment cannot be enforced or audited. | `ALL_TABLE.sql:150` | Medium |

---

## 11. Phase model

The client's own sequencing is the phase model. It is reproduced here so the Timeline document has a spine.

| Phase | Scope | Exit criterion |
|---|---|---|
| **Phase 0 — Stabilise** *(independent of client decisions)* | Apply the deferred RLS policy; close the permissive intake-URL path; recover or reconstruct migration history; commit the workflow documentation set; remove the duplicate `FinalWorkflow.md` and reconcile the `clio_matter_id` contradiction; size the Clio blast radius | Known-good baseline, reproducible database, no open high-severity items |
| **Phase 1 — Fictional California divorce, end to end** | Intake (questionnaire + conversational), Claude-assisted structuring, gap detection, document engine on the divorce form set, staff verification, independent QC, client review and correction, approval, filing readiness, court outcome capture, and a full fake client running the entire flow | The client's stated first test: a fictional divorce case from intake through a filing-ready document package, reviewed and reproducible |
| **Phase 2 — Extend to custody and domestic violence** | Additional services, form sets and conditional intake branches, including the DV contact-safety model | Both services running on the Phase 1 engine |
| **Phase 3 — Filing and court tracking at scale** | Staff filing queue, submission tracking, rejection and resubmission, court acceptance and rejection capture, client notifications | Filing queue and court-outcome tracking operational |
| **Phase 4 — Commercial hardening** | Three packages live with differentiated intake and concierge models, signature and fee-waiver paths, DocuSign integration, tier SLAs and scheduling, cost controls on Claude API usage | Packages purchasable end to end with the stated service levels |
| **Phase 5 — Post-filing** | Genie Care memberships at $49 / $79 per month, recurring billing, ongoing document organisation | Optional addition — scope to be confirmed by the client |

Phases 1 and 2 are the client's stated priority and must not be diluted by phases 3-5 work.

---

## 12. Open decisions — the input list for the Timeline

The revised client email (`CLIENT_EMAIL_REVISED.md`) carries the full question set. Consolidated here for internal tracking.

| # | Decision | Blocks | Status |
|---|---|---|---|
| D1 | Document storage location, retention and access model | Phase 1 | Open — client email Q1 |
| D2 | Make.com removal confirmation | Phase 1 | Open — client email Q2. We have access and authored the scenarios, so no export is needed from the client |
| D3 | DocuSign interaction pattern for prepared documents | Phase 1 | Open — client email Q3 |
| D4 | Court outcome capture: staff records it, or Genie monitors the court response | Phase 3 | Open — client email Q4. The rest of the filing design is client-specified and settled (§5.5) |
| D5 | Claude data boundary, retention, Zero Data Retention, MFA, recording policy, intake question sets | Phase 1 | Open — client email Q5 |
| D6 | Drop or pause Clio-dependent work | Phase 0 | Open — client email Q6. Our recommendation is drop |
| D7 | Node.js backend confirmation; Supabase retention; hosting | Phase 1 | Open — client email Q7 |
| D8 | Phase 1 divorce package checklist | Phase 1 | Open — client email Q8. The **approach** is settled (§6); we propose a default form list and form-currency ownership for the client to correct |
| D9 | Safe-contact preferences for DV clients | Phase 1 (safety) | Open — client email Q9 |
| D10 | Service levels and staffing coverage | Phase 4 | Open — client email Q10 |
| D11 | Fee waiver scope in Phase 1, and confirmation that its financial data stays out of Claude | Phase 1 | Open — client email Q11 |
| D12 | Signature preparation checklist contents for the divorce intake | Phase 1 | Open — client email Q12. Package pricing and service sequencing are already settled by the client (three packages at $999/$1,499/$1,999; divorce first, then custody and DV), so they are not a question. What is needed is the **content of the checklist** the client described only as *"a personalized preparation checklist before their scheduled call so they can have relevant dates and financial information available"* (client line 127) |
| D12a | Whether all three packages are available on divorce at launch, or fewer | Phase 1 | Open — client email Q12, one line. Affects whether we build tiered intake paths, concierge scheduling and the Signature track in Phase 1 or hold them |
| D13 | Transactional email provider and template state | Phase 1 | Open — client email Q13 |
| D14 | Genie Care scope | Phase 5 | Open — client email Q14 |
| D15 | Quality review roles, reviewer definition and audit trail | Phase 1 | **Internal — no client input required.** Handled as a design control in §4.6 and §7 |
| D16 | Existing Clio data migration | — | **Settled — no action.** Client confirmed it is sample data |
| D17 | Claude API volume and billing | — | **Settled — no action.** Client supplies the API for his own usage, so it is not a line item in our estimate |

---

## 13. How to produce the Timeline and Milestone document

Once §12 is answered:

1. Confirm the answers against the live Make scenario export, Shopify webhook and order payloads, and the current Supabase project schema and policies.
2. Draw the revised source-of-truth and data-flow architecture for purchase, intake, AI assistance, document generation, review and signature, filing, and client updates.
3. Map every current code module, table, policy and external integration to **retain, modify, replace or retire**, including the ~600 Clio references across 82 files.
4. Finalise the form-engine approach (D8) and the Phase 1 divorce acceptance criteria.
5. Define the security and privacy controls for sensitive family-law and domestic-violence data: AI processing boundaries, document storage, staff permissions, contact safety, audit and retention.
6. Produce the phase breakdown with dependencies, decision points and effort ranges, plus the Claude API and infrastructure cost lines.

---

## 14. Repository evidence reviewed

**Application source**
- `package.json`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.ts`, `tailwind.config.ts`, `src/router/config.tsx`.
- `src/lib/supabase.ts`, `src/lib/genie-checkout.ts`, `src/lib/client-journey.ts`, `src/lib/journey-status.ts`, `src/lib/admin-journey-actions.ts`, `src/lib/intake-url.ts`, `src/lib/intake-submissions.ts`.
- `src/pages/client/**` (18 pages + 2 components + 2 lib), `src/pages/admin/**` (12 pages/layouts + 2 components).
- `src/pages/client/layout/Sidebar.tsx`, `src/pages/client/journey/page.tsx`, `src/pages/client/dashboard/page.tsx`, `src/pages/client/documents/page.tsx`, `src/pages/client/MarkIntakeDone.tsx`.
- `src/pages/admin/journey/page.tsx`, `src/pages/admin/journey/JourneyActions.tsx`.
- `src/i18n/local/en/**`, `src/i18n/local/es/**`.

**Server-side**
- `supabase/functions/ask-the-genie/index.ts`, `personal-genie/index.ts`, `shopify-store-products/index.ts`, `_shared/ai/provider.ts`, `_shared/ai/example-usage.ts`.
- `deno.lock` (repository root).

**Schema**
- `Updated_Workflow/ALL_TABLE.sql`, `PRIVILEGES_SNAPSHOT.sql`, `RLS_POLICIES_SNAPSHOT.sql`, `TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql`, `EXTENSIONS.sql`, `DEFERRED_tighten_messages_insert.sql`.

**Documentation**
- `Updated_Workflow/FinalWorkflow.md`, `MILESTONE_6_STATUS_AND_REMAINING_WORK.md`, `GENIE_JOURNEY_UPDATED_FLOW.md`, `UPDATED_GENIE_JOURNEY_IMPLEMENTATION_PLAN.md`, `PERSONAL_GENIE_PLAN.md`.
- `doc/PLATFORM_CHANGES_REQUIRED.md`, `doc/PURCHASE_AUTH_AND_GENIE_ID_FLOW.md`, `doc/PERSONAL_GENIE_CONNECTION_SPEC.md`, `doc/requirements.md`, `doc/5.md`.
- `Intake_Form_Mapping/` (6 files — UD-115 mapping and gap analysis).

**Repository state**
- `git log`, `git status`, `git ls-files`, `.gitignore`, `package-lock.json`.

---

## 15. Provenance correction log against the Codex version

| Codex location | Codex statement | Correction |
|---|---|---|
| §1 | "The client has expressed a preference for a custom Node.js backend." | **We proposed** Node.js in the client email Q7. Not a client decision. |
| §1 | "The client also said DocuSign should be used for client review/signing as well as the service agreement." | The client mentioned DocuSign **only** for the service agreement. We inferred the rest in client email Q3. |
| §1 | Omits Make.com from the decision list, while §3.1 says the client decided to remove it. | We **proposed** removal in client email Q2. §1 and §3.1 were internally inconsistent. |
| §3.1 | "The client has decided the redesigned workflow should remove the existing Make automation." | Corrected to "we proposed — pending client confirmation". |
| §4.3 | "The existing `intake_submissions` utilities may provide a starting point." | **Dead code.** 6 of 7 exports uncalled; table not in schema. No reusable form layer. |
| §4.3 | Does not state that the in-app questionnaire was deleted. | Added at §2.6. The client's "existing Questionnaire" premise is not accurate. |
| §4.4 | "The existing nine-stage journey and client/admin views are reusable UI and operational foundations." | Corrected — stage and status values are **database-constrained**; remapping is a schema migration. Added §9.2. |
| §4.5 | "The existing AI provider implementation and its exact model behavior should be inspected." | Resolved — Gemini `gemini-3.7-flash` live, Groq secondary, Claude only in an unused adapter with zero importers. Added §2.3, §4.5. |
| §5.3 | "Map verified structured facts to form fields deterministically." | Replaced with the AI-first approach the client asked for, plus risk analysis and the A/B/C decision at §6. |
| §5.3 | "Maintain the official form source and revision/version metadata." | Annotated — zero form assets exist; this is a content-and-versioning programme. Added §2.8. |
| §2 / §9 | Omits `Intake_Form_Mapping/`. | Added to the inventory and evidence list. |
| §2 / §9 | Omits the live pgvector retrieval capability. | Added at §2.3 and §8. |
| Throughout | No quantification of the Clio removal. | Added §3.4 — ~600 references across 82 files. |
| Throughout | No business rules, tiers, prices, SLAs or service catalogue. | Added §1.2. |
| Throughout | No privacy and safety requirements. | Added §7, including the safe-contact analysis at §7.1. |
| Throughout | No live security or debt register. | Added §10. |
| Throughout | No version-control and reproducibility risk. | Added §9.1 and §10.4. |
| §8 | Discovery steps only — no phase model. | Added §11, using the client's own sequencing. |
| §5.5 | Filing described as an open question. | The client specified it (lines 115, 139, 141): staff submission via an employee Filing Queue, Genie tracks and notifies. §5.5 rewritten; only the outcome-capture mechanism remains open. |
| §5.3 / §6 | Deterministic field mapping proposed. | **Settled with the client:** conversational intake → structured JSON → form population, no separate mapping layer. §6 rewritten. The JSON layer also gives field-level provenance and cheap re-rendering after corrections. |
| — | Quality review roles and liability listed as a client question. | Removed. Not required from the client; handled as an internal control (§4.6, §7, D15). |
| — | Existing Clio data migration listed as an open question. | Removed. Client confirmed it is sample data (D16). |
| — | Claude API volume and billing listed as an open question. | Removed. Client supplies the API for his own usage (D17). |
| §5.3 | Fee waiver treated only as a document type. | Also an intake branch with means-tested financial data that should not be sent to Claude (P9, D11). |
| — | No provenance table. | Added §1. |

**Retained unchanged from the Codex version** — the honest hedges, which remain correct: the document-storage reality check (§2.4), *"Do not treat the existing chatbot as a document-generation engine"*, the open filing-integration question, *"Preserving a component does not mean its current Clio-dependent behavior can remain unchanged"*, *"Do not infer that a documented field currently exists"*, *"The browser must not be trusted to assert that payment succeeded"*, *"No privileged key belongs in the browser"*, *"Prevent unsupported AI-generated facts from being inserted without client/staff verification"*, and the framing of §12 as discovery inputs rather than a schedule.
