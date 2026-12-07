# Genie Workflow Change Impact

**Purpose:** Map the client's updated Clio-free Genie vision to the current repository and identify what is likely to be removed, changed, and added.

**Status:** Initial codebase assessment for architecture discussion. This is not an approved implementation plan or timeline. No code, database, or external automation has been changed as part of this assessment.

## 1. Updated direction understood

The client wants to build on the existing Genie portal and staff dashboard, Shopify checkout, and Supabase foundation, while moving away from Clio to a Genie-run process for intake, AI assistance, document preparation, review, and filing coordination. Claude is intended to assist with intake interpretation and document preparation. The client has expressed a preference for a custom Node.js backend.

The client also said DocuSign should be used for client review/signing as well as the service agreement. The method for presenting those documents is still open: send a DocuSign email, embed signing in the Genie website, or automate the end-to-end DocuSign workflow.

This direction replaces key assumptions in the previous final workflow, which treated Clio as the matter/document system of record and Make.com as an orchestration layer. It requires a revised architecture before a reliable timeline can be estimated.

## 2. Current repository baseline

The repository currently contains:

- A React, TypeScript, and Vite application with client and admin portals.
- Supabase Auth and Postgres client access from the browser, plus Supabase Edge Functions written for the Deno runtime.
- Shopify checkout through `src/lib/genie-checkout.ts` and `supabase/functions/shopify-store-products/`.
- A Personal Genie and public Ask the Genie in `supabase/functions/personal-genie/` and `supabase/functions/ask-the-genie/`.
- A nine-stage journey, client-facing journey/document pages, and an admin journey workbench.
- An `intake_submissions` data access layer and Supabase tables for journey events, missing information, and document status.

The current document table is metadata only (`matter_id`, `name`, `status`, timestamps). The reviewed schema snapshot does not show a file path or storage object reference, and the repository has no Supabase Storage upload/download implementation. The current `documents` rows do not constitute document storage.

There is no Node.js application server or DocuSign integration in the current package/code reviewed. The deployed Make.com scenario is external to this repository, so its exact modules and data contracts need to be confirmed from the Make account/export before migration or retirement.

## 3. Likely removals or deprecations

These are candidates for removal from the **new workflow**, subject to an inventory of existing production data and external services. Removing code or schema should follow a migration/transition decision; it should not be treated as an immediate destructive cleanup.

### 3.1 Make.com automation

The client has decided the redesigned workflow should remove the existing Make automation because Clio is leaving the process. The current repository does not call Make directly; the Shopify-to-Clio/order fulfillment automation is external. The replacement must explicitly cover the purchase events, client/matter record creation, notifications, and operational actions currently assigned to Make before that scenario is retired.

### 3.2 Clio-specific intake and portal handoff

Likely to be retired or replaced:

- Staff-pasted Clio Draft questionnaire URLs stored as `matters.intake_url`.
- The Clio Draft host allowlist and URL validation in `src/lib/intake-url.ts`.
- Client CTAs that open an external Clio intake questionnaire.
- Staff actions and copy that assume intake is completed and observed in Clio Draft.
- Clio Client Portal links and copy that directs clients outside Genie to retrieve documents.
- Clio deep links in staff dashboards and workbench components.

### 3.3 Clio-specific data and labels

The schema snapshot includes `clients.clio_contact_id`; current workbench code and handoff documents also reference Clio matter identifiers, although `Updated_Workflow/FinalWorkflow.md` warns that some of these fields were removed from the live `matters` schema. Verify the live schema and existing data before deciding whether any Clio fields, indexes, policies, or migration artifacts can be removed. Do not infer that a documented field currently exists.

### 3.4 Superseded workflow documentation

The prior workflow documents—including `doc/PLATFORM_CHANGES_REQUIRED.md`, the current Milestone 6 status report, and earlier final-workflow material—contain Clio/Make assumptions. They should be marked superseded or updated after the new architecture is agreed, so an implementation team does not follow conflicting instructions.

## 4. Existing areas that need modification

### 4.1 Purchase-to-account provisioning

The current account-first Shopify flow creates a Genie ID and carries it into Shopify checkout. Its documented downstream matching and post-purchase provisioning rely on Make. Keep the existing checkout behavior as a possible reusable foundation, but design a secure replacement for Shopify order verification, idempotent client/matter provisioning, package/service/language capture, and order reconciliation. The browser must not be trusted to assert that payment succeeded.

### 4.2 Backend architecture

The current application uses Supabase Edge Functions (Deno) for server-side work. The client's Node.js preference therefore requires an architecture decision: whether Node.js will become the primary API/business-logic service, coexist with Supabase Edge Functions for selected operations, or replace them over time. Supabase Auth and Postgres can remain the data/auth foundation unless the client intends to replace them too. This choice affects authentication token validation, database access, secrets, webhook handling, deployment, logging, and operations.

### 4.3 Intake and structured client data

Replace the external Clio intake-link process with a Genie intake experience. The existing `intake_submissions` utilities may provide a starting point, but they must be compared with the intended form, draft/resume, conditional question, file-upload, bilingual, sensitive-contact, and consent requirements. Current schema and screens should not be assumed sufficient for the new intake model.

Claude should assist with organizing client-provided answers, identifying omissions or inconsistencies, and proposing factual follow-up questions. A defined boundary is needed between AI suggestions and verified client/staff data; generated or inferred values must not silently become authoritative form inputs.

### 4.4 Journey, admin, and client portal

The existing nine-stage journey and client/admin views are reusable UI and operational foundations, but the stage meanings and actions must be remapped to the new workflow. Update labels, status transitions, intake CTAs, missing-information handling, staff queues, client document views, and completion criteria so they describe Genie-operated steps rather than Clio handoffs.

The premium-care fields already appear partly in the schema snapshot (for example, `assigned_concierge` and `last_contact_at` in `consumer_status`), but the data source, ownership, UI coverage, and automation behavior need review against the revised process.

### 4.5 AI implementation

The current public and Personal Genie functions are built around support, process guidance, and journey context. The new workflow adds higher-impact tasks: interpreting intake, structuring facts, identifying gaps, and supporting form preparation. These are separate capabilities and require their own data boundaries, prompt/tool design, validation, auditability, human review, failure handling, and evaluation. Do not treat the existing chatbot as a document-generation engine.

The current package has no Node server or direct DocuSign client. The existing AI provider implementation and its exact model behavior should be inspected during architecture design before deciding what can be reused for Claude.

### 4.6 Document status and client review

The existing client Documents page reads document status and currently links out for delivery. Rework it to support the agreed document lifecycle, likely including generated draft, staff review, independent quality review, client review, correction request, approval/signature, filing readiness, and court response tracking. Exact states and who may advance them need to be specified.

DocuSign use is established, but the client has not yet selected the interaction pattern. The integration may be email-based, embedded in the Genie portal, or a broader automated workflow. The chosen approach will determine backend callbacks/webhooks, signer identity, signature status synchronization, document version handling, and what the staff dashboard must display.

## 5. New capabilities likely required

### 5.1 Node.js backend service

Design and implement a server-side Node.js service if the client confirms it as the primary custom backend. Likely responsibilities include:

- Shopify webhook verification and idempotent order provisioning.
- Authenticated APIs for intake, client records, workflow actions, and staff operations.
- Claude API calls with server-side secrets and minimal required data.
- Document-generation orchestration and safe file operations.
- DocuSign envelope creation/status callbacks if required by the selected signing approach.
- Audit events, operational logging, rate limits, retries, and background jobs as needed.

The service must enforce authorization independently of the React UI. Define how it validates Supabase Auth JWTs and whether it uses a restricted database role, Supabase service-role credentials, or a narrow RPC boundary. No privileged key belongs in the browser.

### 5.2 Secure document storage and lifecycle

Select a document storage approach and define a protected lifecycle for source uploads, generated drafts, QC versions, signed copies, and filing receipts. Options may include private Supabase Storage or a separate managed object store; the current repository does not implement either for client matter files. The design should include per-client/matter access controls, short-lived download access, encryption, retention/deletion rules, file-type/size controls, malware scanning considerations, and audit history.

### 5.3 California form/document engine

Create a form-generation subsystem that can:

- Maintain the official form source and revision/version metadata.
- Map verified structured facts to form fields deterministically.
- Support required/conditional fields, formatting, pagination, attachments, and package-specific document sets.
- Produce reviewable drafts and final versions, with traceability from each populated field to its verified source.
- Prevent unsupported AI-generated facts from being inserted without client/staff verification.

The client identified a fictional California divorce case as the initial end-to-end validation scenario. Form selection rules, official source ownership, output format, and acceptance criteria still need to be defined before this engine can be estimated.

### 5.4 DocuSign integration

Keep the known requirement to use DocuSign for the service agreement and client document review/signature. Add the selected DocuSign workflow, consent and signing status capture, callbacks, audit events, and signed-document return/storage. The choice between email delivery, embedded signing, and greater workflow automation remains open.

### 5.5 Filing coordination and court outcomes

Add a filing workflow for staff verification, authorized submission, submission tracking, rejection/resubmission, acceptance confirmation, and client updates. The client has described coordination with the court, but whether direct e-filing integration is expected or staff will submit through court systems has not been confirmed.

### 5.6 Communications and human concierge operations

Define which platform/service sends transactional email and notifications after Make is removed. Update the staff workbench for assigned concierge, proactive outreach tasks, callback status, contact history, and service-tier response expectations where these are part of the agreed workflow.

## 6. Reusable foundations (subject to fit review)

- Existing React client and admin portal structure and visual design.
- Supabase Auth, client identity, Genie ID, Postgres, RLS, and existing journey data, after schema/security review.
- Shopify catalog and checkout integration, including the existing cart flow and Genie ID attributes.
- Existing bilingual UI/i18n infrastructure.
- Journey workbench, missing-information actions, callback requests, and Personal Genie conversation surfaces.
- Existing document status metadata as a starting point, not as document storage.

Reuse should be evaluated feature by feature. Preserving a component does not mean its current Clio-dependent behavior can remain unchanged.

## 7. Decisions and information needed before a timeline

The following items materially affect architecture and scope:

1. **Document storage:** Where should source, draft, signed, and filing documents live? What retention/deletion policy and client/staff access rules apply?
2. **DocuSign experience:** Should clients receive email links, sign within the Genie portal, or should Genie automate envelope creation and status tracking end to end? The client already stated DocuSign is intended for service agreements and document review/signature.
3. **Filing process:** Is the first workflow staff-submitted through court systems with Genie tracking, or is direct e-filing integration expected?
4. **Node.js boundary:** Should Node.js be the primary backend replacing Supabase Edge Functions, or should it handle only new workflow services while Supabase remains backend/auth/database? Is Supabase itself staying in place?
5. **Shopify without Make:** Should a verified Shopify webhook be handled by the new Node service, a Supabase Edge Function, or another server-side component? Which Make functions are currently live and must be replaced, including email/task actions?
6. **AI data/privacy:** Which information may be sent to Claude, which information must be excluded or redacted, what client consent is required, and what retention/data-processing commitments are expected?
7. **Intake and form rules:** Which intake questions, conditional rules, package/service mappings, official California form versions, and bilingual requirements should be used? How should the system handle unverified, missing, or conflicting answers?
8. **Review and approval controls:** Which staff roles prepare, verify, QC, release, and submit documents? What client correction and approval rules apply?
9. **Current workflow transition:** Which English/Spanish Shopify/Make/SendGrid/Clio processes are live today, and should any remain active temporarily while the Genie replacement is designed?

These are discovery inputs, not a proposed schedule. Once confirmed, the workflow can be decomposed into implementation changes, dependencies, and milestones for estimating.

## 8. Suggested assessment sequence

1. Confirm decisions in Section 7 and inspect the actual Make scenario, Shopify webhook/order payloads, current Supabase project schema/policies, and existing deployed functions.
2. Draw the revised source-of-truth and data-flow architecture for purchase, intake, AI assistance, document generation, review/signature, filing, and client updates.
3. Map every current code module, table, policy, and external integration to retain, modify, replace, or retire.
4. Define security and privacy controls for sensitive family-law data, AI processing, document storage, staff permissions, audit, and retention.
5. Prepare the implementation breakdown and timeline only after the scope and technical boundaries are understood.

## 9. Repository evidence reviewed

- `package.json`, `src/lib/supabase.ts`, `src/lib/genie-checkout.ts`.
- `src/lib/client-journey.ts`, `src/lib/admin-journey-actions.ts`, `src/lib/intake-url.ts`, `src/lib/intake-submissions.ts`, and `src/lib/journey-status.ts`.
- Client journey/dashboard/documents pages and admin journey/dashboard/workbench code.
- `supabase/functions/ask-the-genie/`, `personal-genie/`, and `shopify-store-products/`.
- `Updated_Workflow/ALL_TABLE.sql`, `Updated_Workflow/FinalWorkflow.md`, `Updated_Workflow/GENIE_JOURNEY_UPDATED_FLOW.md`, and `Updated_Workflow/MILESTONE_6_STATUS_AND_REMAINING_WORK.md`.
- `doc/PLATFORM_CHANGES_REQUIRED.md` and `doc/PURCHASE_AUTH_AND_GENIE_ID_FLOW.md`.

