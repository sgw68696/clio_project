# Opencode Review — Client Email Coverage & Codex Assessment Audit

**Prepared by:** Opencode (independent re-verification of the Codex assessment)
**Date:** 2026-10-21
**Status:** Internal working document. Not sent to the client. No code, database, or external system was changed.

---

## 0. How the three documents relate

| File | Author | Audience | Purpose |
|---|---|---|---|
| `Desktop\...\Edge function supabase\Hi Gagan G Harsh Khandelwal.md` | **Client → us** | Inbound | The client's vision email + follow-up message. Source of the business direction. |
| `Updated_Workflow\CLIENT_EMAIL_REVISED.md` | **Us → client** | Outbound | Revised clarification email. Adds the missing questions and a summary of what we understood. |
| `Updated_Workflow\NEW_WORKFLOW_CHANGE_IMPACT.md` | **Codex** | Internal | Original change/remove/add assessment. **Superseded in part** by the Opencode version below. |
| `Updated_Workflow\NEW_WORKFLOW_CHANGE_IMPACT_OPENCODE.md` | **Opencode** | Internal | Corrected and expanded impact assessment. This is the version to use when building the promised Timeline & Milestone document. |
| `Updated_Workflow\OPENCODE_REVIEW_FINDINGS.md` | **Opencode** | Internal | This file. The gap analysis that produced the two documents above. |

### Verification method
Full read-only audit of the repository (331 files excluding `node_modules`), cross-checked against the live schema snapshots in `Updated_Workflow/`. Every load-bearing claim in the Codex assessment was re-verified against source with file and line references.

**Headline result:** the Codex assessment is **factually accurate about the codebase** — all 14 baseline claims verified, nothing fabricated. Its problems are **attribution**, **a proposed approach that contradicts the client**, **understated scope**, and **missing business rules, privacy requirements and the client's own specification**.

---

## 1. Questions we forgot to ask the client

The email we sent ("Clarifying the Updated Genie Workflow") contains 7 questions. The client explicitly asked for a "high-level assessment" covering *what stays, what Claude enhances, what new components are needed, plus phases, timeline and additional costs*. The 7 questions cover the technical plumbing well but miss several decisions that change scope, cost or risk.

### 1.1 Critical — these change scope or cost the most

**C1. The core technical approach: how do forms actually get filled?** ✅ **RESOLVED**

The client wrote: *"No need for that ridiculous mapping... it completely regenerated the whole form to me instantly."* Checked with Claude and confirmed: the approach is **conversational intake → structured answers as JSON → court form populated from that JSON**, with no separate deterministic field-mapping layer.

This was the single biggest scoping lever in the project, and it is now closed. It also upgrades the JSON layer to a first-class deliverable — it is stored, versioned, re-readable by every downstream stage, gives field-level provenance for free, and makes client corrections cheap (update the JSON, re-render, rather than re-run the interview).

Remaining sub-questions, now in client email Q8: which forms make up the Phase 1 divorce package, and who obtains each Judicial Council form and keeps it current on revision.

**C2. Which court forms, and who owns keeping them current?** ✅ **NARROWED TO ONE ITEM**

Phase 1 is confirmed as the **divorce** document package only (client's own sequencing — fictional divorce case first, then custody and DV). Asking a non-technical client to enumerate Judicial Council form numbers is a bad question, so we **propose a default and ask him to correct it**: FL-100 (Petition for Dissolution), FL-150 (Fee Waiver Request, where requested), plus any agreement or judgment forms for an uncontested matter. FL-105 (Response) is excluded because it belongs to the other party, and the final judgment form is treated as post-decree rather than part of the filing-ready package. Form-currency ownership is stated as **our** position rather than asked.

Signature-page and notarisation requirements are **not** a client question — they are read off the actual forms during the build. The client-facing signature workflow is already covered by the DocuSign decision (Q3). Client email Q8.

**C3. The actual intake question list.** ⏳ Partly answered

Our Q5 asks for "more details about new intake form approach" — still too vague to scope. We need the real questions per service, the conditional logic, the Spanish version, and the fee-waiver questions. **Important:** the client's premise that we should enhance an "Existing Questionnaire" is not accurate — that page and its route were **deleted** from the codebase when intake moved to Clio (`src/pages/client/layout/Sidebar.tsx:22-24`). The intake UI is greenfield, not an enhancement. This is now stated in the revised email.

**C4. Safe-contact preferences for domestic violence clients.** ⚠️ Safety of life — still the highest-value open item

The client wrote: *"We should also preserve safe-contact preferences for clients who may be experiencing domestic violence."* We never asked what those preferences are. This is not a nice-to-have — it changes the design of **every** notification path (email, SMS, callback reminders, voicemail, portal messages). A missed call or an unexpected notification can escalate risk. It also affects whether intake answers are exposed on a shared dashboard. Asked in client email Q9.

**C5. Does Supabase stay?** ⏳ Open

We only hint at it in Q1 ("secure storage within Genie/Supabase"). We need a direct answer: does Supabase remain the system of record for **Auth + Postgres + file storage**, or is any of it being replaced? This single answer determines:

- how the new backend validates Supabase Auth JWTs
- whether RLS stays the primary data boundary or is duplicated
- whether the Node service needs a service-role key or a narrow RPC boundary
- how much of the existing foundation survives (see `NEW_WORKFLOW_CHANGE_IMPACT_OPENCODE.md` §8)

### 1.2 Important — cost, operations, staffing, legal exposure

**I1. Anthropic Zero Data Retention.** The client explicitly wrote *"We should also investigate Anthropic's Zero Data Retention options."* We asked a generic retention question but never acknowledged or answered this specific ask.

**I2. Phone-recording policy for the Signature tier.** Client wrote: *"For telephone intake, I'd prefer not to retain full recordings by default. We can evaluate consent-based AI assistance while maintaining a manual intake option."* We never confirmed the policy, whether recording is permitted at all, or how consent is captured.

**I3. ~~Who performs quality control, and who carries the legal risk?~~ REMOVED — internal concern, no client input required.** The reviewer role, named approver, independent-review step and audit trail are handled as internal engineering controls (see `NEW_WORKFLOW_CHANGE_IMPACT_OPENCODE.md` D15 and §4.6/§7). Not a question for the client.

**I4. Operational SLAs and staffing.** Appointment within 24 hours, initial draft within 48 business hours, named primary concierge, unlimited reasonable administrative calls, proactive milestone updates, staffed hours. Who staffs this, in which hours and time zones? These drive scheduling, priority queues and role design — all absent from our questions.

**I5. Court filing mechanics.** NARROWED — the client already specified the design.

Re-reading the client message, the filing model is stated in three places:

> *"Filing Queue manages court submissions, rejections, and acceptance confirmations."* (line 115)
> *"Approved documents enter the employee filing queue for final verification and authorized court submission."* (line 139)
> *"Genie tracks the documents we submit and notifies clients when the court accepts or rejects them."* (line 141)

So: **staff submit**, through an employee-facing Filing Queue that is one of his named dashboard surfaces. Genie tracks submissions, records the outcome, and notifies the client. This is no longer an open question.

What remains open is only the **outcome-capture mechanism**, because there is no general California court interface to query — acceptance or rejection is normally confirmed by a court response to staff. Client email Q4 asks whether staff record the outcome in the queue and Genie notifies from that status, or whether Genie should monitor for the court's response where a portal allows it.

**I6. ~~Claude API cost and expected volume.~~ REMOVED — client supplies the API.** The client provides the API for his own usage, so API cost is not a line item in our estimate and the volume question serves no purpose. Removed from the email. Note for the Timeline document: our "additional costs" estimate therefore covers build effort and infrastructure only, and should say so explicitly.

**I7. ~~What happens to existing Clio data?~~ REMOVED — client confirmed it is sample data.** No migration planning required.

**I8. Fee waiver (FL-150) scope.** The client wrote *"every client is offered assistance preparing a court fee-waiver request... Genie collects the necessary information through the same intake experience."* Confirm it is in the Phase 1 divorce build — it is a required intake branch and a required document type, not an optional extra. One related point worth confirming: the financial information a fee waiver needs is sensitive means-tested data, so we propose capturing it directly on the fee-waiver section of the intake and keeping it out of what is sent to Claude — consistent with the client's own requirement to send Claude only the necessary information (line 151) and to minimise sensitive uploads (line 157). Client email Q11.

**I9. Package and tier mapping.** ✅ **NARROWED — mostly settled by the client.** The client already stated the three packages and their prices (Essential $999 / Plus $1,499 / Signature $1,999, lines 33-43) and the service sequencing (three services, divorce first, lines 17 and 180-182). Re-confirming those would have been noise, so that part of the question was dropped.

What we genuinely do not have is the **content of the Signature preparation checklist** — the client described it only as *"a personalized preparation checklist before their scheduled call so they can have relevant dates and financial information available"* (line 127). That checklist is a Phase 1 deliverable, because the Signature 45-minute intake depends on it and we cannot build the concierge call flow without knowing what the client is expected to have ready. Client email Q12, rewritten with a proposed item list so it is easy to correct.

**Note — there are two different checklists in the client message, and only one needs his input:**
- *Signature preparation checklist* (line 127) — a **static list** the client must supply. Asked in Q12.
- *Personalised follow-up checklist for missing information* (line 133: *"If information is missing, Genie generates a personalized follow-up checklist rather than requiring clients to repeat the interview"*) — **generated by Genie** from the intake JSON against the per-service schema, so it needs no static list from the client. It maps onto the existing `missing_information` table and the AI Intake Review screen, and it is a direct beneficiary of the JSON layer in `NEW_WORKFLOW_CHANGE_IMPACT_OPENCODE.md` §6.3.

**I10. ~~The Make export.~~ REMOVED — we have access and authored the scenarios ourselves.** No export needed from the client. Internal note: we still have to capture the scenario inventory ourselves before the scenarios are retired, so the replacement covers purchase capture, client and matter creation, journey-stage emails, escalation handoff and HubSpot updates. That is our work, not a question for the client.

**I11. Transactional email provider and templates.** Removing Make removes the branded journey emails. Do we keep SendGrid? Do the English and Spanish templates already exist? `doc/PLATFORM_CHANGES_REQUIRED.md:78` shows the intake email was still being iterated, so the template set may be incomplete. Client email Q13.

**I12. Post-filing Genie Care memberships ($49 / $79 per month).** In this build or a later phase? It changes whether we build recurring billing and subscription state now. Client email Q14.

**I13. Legal disclaimer ownership.** Who approves the "not legal advice / not attorney representation" language, and where must it appear (portal, generated PDFs, emails, intake confirmation)?

**I14. Signature tier intake scheduling.** Appointment within 24 hours of purchase, evening and weekend availability "when staffed", a 45-minute telephone intake, and a personalised preparation checklist sent before the call. This implies a scheduling subsystem and a concierge queue that do not exist today.

### 1.3 What we did correctly in the sent email — keep these

| Good call | Why it was right |
|---|---|
| **Q1 — Document storage** | Hits the single biggest technical gap exactly: the `documents` table is metadata-only and there is **no** Supabase Storage implementation anywhere in the repo. |
| **Q3 — DocuSign, three options** | Well-constructed multiple choice. The choice genuinely determines whether we need embedded signing, outbound email, and envelope/webhook state sync. |
| **Q4 — Court filing coordination** | Right question, and the client has since confirmed the design (see I5). Revised to reflect his own words and narrowed to the one open mechanism. |
| **Q7 — Custom backend / Node.js** | Correctly identifies that a server-side backend is required for intake, AI, generation, storage and review. |
| **Closing paragraph** | Correctly commits to producing the Timeline and Milestone document, which answers the client's request for "development phases, approximate timeline, and additional costs". |
| **Overall tone** | Professional, does not over-commit to dates before architecture is agreed. |
| **Q6 — pause Clio work** | Right instinct, wrong verb. See below. |

### 1.4 Corrections applied to the sent email

**Q6 — "drop" not "pause."** We asked *"should we pause the remaining Clio-dependent work?"* Two facts make "pause" wrong:

1. `Updated_Workflow/MILESTONE_6_STATUS_AND_REMAINING_WORK.md:29` — *"connected to Make.com is net-new work, not an existing feature. No code in either repo makes any outbound call to Make.com or Clio."* The integration was never built. There is nothing to pause.
2. The client already gave the instruction: *"I don't want to invest additional time mapping questionnaires into Clio or building temporary workflows that we'll ultimately replace."*

Correct framing: **drop the Clio/Make-specific work entirely; continue only the bilingual/UI/QA work that survives the new architecture.**

**Q2 — no Make export requested.** We have access and authored the scenarios ourselves, so the export is our task, not a question for the client. The question is now a simple removal confirmation.

**Q8 — no approach menu.** The approach is settled: conversational intake → structured JSON → form population. Presenting options would have re-opened a decision the client already made. Revised to confirm the approach and ask only for the Phase 1 form set and form-currency ownership.

**Q10, Q14, Q16 — removed.** Quality review and liability is an internal control, not a client question. Existing Clio data is sample data. The Claude API is supplied by the client.

**Q12 — simplified.** The fee-waiver question now carries the data-handling note (means-tested financial data kept out of Claude), which makes it both easier to answer and more useful.

---

## 2. Issues in the Codex assessment (`NEW_WORKFLOW_CHANGE_IMPACT.md`)

### 2.1 Attribution errors — decisions we proposed, recorded as client decisions

| Codex location | Codex statement | What actually happened |
|---|---|---|
| §1 | *"The client has expressed a preference for a custom Node.js backend."* | The client never mentioned Node.js. **We** wrote "We're *considering* Node.js for this backend" in our email Q7. |
| §1 and §7 Q2 | *"The client also said DocuSign should be used for client review/signing as well as the service agreement."* | The client mentioned DocuSign **once**, and only for the service agreement (his message: *"complete their service agreement through DocuSign"*). **We** asserted the document-signing part in our email Q3. |
| §3.1 | *"The client has **decided** the redesigned workflow should remove the existing Make automation."* | The client never mentioned Make at all. **We** wrote "we *propose* removing the existing Make.com automation" in our email Q2. §1 of the same document does not list Make as a decision — an internal inconsistency. |

**Why it matters:** the Timeline & Milestone document will be built on top of this. If it shows the client as having approved Node.js, DocuSign-for-signing and Make removal, we are presenting assumptions as agreements. Fix is cheap: change "the client has decided / has expressed / said" → "we proposed — pending client confirmation".

### 2.2 The proposed approach contradicts the client

Codex §5.3: *"Map verified structured facts to form fields deterministically."*

The client explicitly rejected this: *"No need for that ridiculous mapping or the complicated crm that Clio has."* The assessment quietly re-proposes the exact architecture the client refused, and does not discuss the risks of the AI-first approach he actually wants (non-determinism, hallucinated values, field-level provenance, mandatory human QC).

### 2.3 Understated scope

| # | Codex says | Reality |
|---|---|---|
| 1 | §4.3: *"The existing `intake_submissions` utilities may provide a starting point."* | **Dead code.** 6 of 7 exports have zero call sites; only `markIntakeSubmitted` is used (`src/pages/client/MarkIntakeDone.tsx:4,53`) and that RPC only sets `matters.intake_submitted_at`. The table is not in `ALL_TABLE.sql` (12 tables, no `intake_submissions`) and `FinalWorkflow.md:526` flags its existence as unverified. There is **no** reusable form data layer. |
| 2 | §4.4: *"The existing nine-stage journey and client/admin views are reusable UI and operational foundations."* | Stage names and statuses are **locked by database CHECK constraints** (`journey_stages.stage` — `ALL_TABLE.sql:304-320`; `consumer_status.current_stage` — `:156-172`; `documents.status` — `:202-213`; `missing_information.status` — `:492-503`). Remapping is a **schema migration**, not a label change. |
| 3 | §5.3: *"Maintain the official form source and revision/version metadata."* | Reads like a small task. There are **zero** form files and **zero** PDF/DOCX generation code in the repo. This is a content-acquisition and versioning program across dozens of forms. |
| 4 | §3 / throughout | The Clio blast radius is never quantified: **~600 Clio references across 82 source files** (Shopify, by contrast, is 704 references across 65 files and is the only deeply implemented integration). |
| 5 | §2 / §9 | `Intake_Form_Mapping/` (6 files) — the only court-form mapping work in the repo — is omitted from both the repo inventory and the evidence list. It maps UD-115 against the Clio Grow intake and lists 6 **Critical** gaps. |
| 6 | §4.5 | *"The existing AI provider implementation and its exact model behavior should be inspected during architecture design."* Already knowable: live AI is **Google Gemini `gemini-3.7-flash`** (Groq `groq/compound-mini` fallback in `ask-the-genie` only). Claude exists **only** in `supabase/functions/_shared/ai/provider.ts` (272 lines) which has **zero importers**. There is no Claude path in production today. |

### 2.4 Missing entirely

| # | Missing | Source |
|---|---|---|
| 1 | The business model — 3 services, 3 tiers with prices, what each tier includes, Genie Care $49/$79, all SLAs | Client message §2, §6 |
| 2 | The client's canonical **8-step flow** (Purchase → Agreement → AI-Assisted Intake → Genie Document Generation → Quality Review → Client Approval → Filing → Court Acceptance) | Client message line 123 |
| 3 | The named **employee screens** (AI Intake Review, Genie Document Preparation, Quality Control, Client Approval, Filing Queue) and **client screens** | Client message §5 |
| 4 | **"Ask the Genie becomes the conversational AI intake assistant"** — the largest missed reuse. Ask the Genie already exists and is Gemini-backed; it should become the intake engine | Client message lines 99, 101 |
| 5 | **Privacy and safety requirements** — Anthropic Zero Data Retention, no full phone recordings by default, DV safe-contact preferences, MFA, minimised uploads of bank statements/ID | Client message §7 |
| 6 | The client's explicit AI boundary: *"Claude will not provide legal advice, choose legal remedies, or invent information."* | Client message line 76 |
| 7 | **No phase model.** §8 is discovery steps, not build phases | — |
| 8 | **Two live security issues** — the intake link accepts any https host, and an unapplied RLS fix lets clients forge assistant messages | See §2.5 |
| 9 | **Version-control and reproducibility risk** — see §2.6 | — |
| 10 | The client's sequencing — **divorce first (fictional client), then custody and DV** — and the fictional-divorce case as the Phase 1 acceptance criterion | Client message lines 180-182 |
| 11 | Fee waiver as a mandatory opt-in branch (FL-150) | Client message line 131 |
| 12 | Live **pgvector** semantic KB retrieval (`match_knowledge_base`, `TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:1225`) — an existing AI-adjacent capability | Schema snapshot |
| 13 | *"Not legal advice or attorney representation"* as a design constraint on disclaimers, QC sign-off and audit trail | Client message line 145 |
| 14 | Claude **commercial API, not Enterprise subscriptions** (a cost input) | Client message line 61 |

### 2.5 Live security and debt items — should be Phase 0 regardless of client answers

| # | Issue | Evidence | Severity |
|---|---|---|---|
| 1 | **Intake link accepts any https host.** `VITE_CLIO_DRAFT_HOSTS` is unset, so the allowlist degrades to https-only and any host is stored and rendered to clients as "Complete your questionnaire". The code comment at `src/lib/intake-url.ts:40-42` states: *"Until then intake links are accepted on https:// alone, so any https host can be stored as a questionnaire link... the build is insecure in that state."* The value can also arrive from Make.com or a dashboard edit, not only from the workbench (`src/pages/client/journey/page.tsx:25-27`). | `src/lib/intake-url.ts:28-47, 98-102`; `src/pages/client/journey/page.tsx:92-99` | High |
| 2 | **Unapplied RLS policy.** `Updated_Workflow/DEFERRED_tighten_messages_insert.sql:8-9` states this is *"the ONLY object in the whole Supabase picture that is defined but NOT yet applied to the live database"*. The vulnerability (`:12-18`): clients can insert **any role** into their own conversation, so a client can author assistant text and have it displayed back to them and to admins as if the Genie had said it. Its deploy dependency (`src/pages/client/genie/page.tsx`) appears already modified in the working tree. | `Updated_Workflow/DEFERRED_tighten_messages_insert.sql` | High |
| 3 | **Migration history lost.** `supabase/migrations/` is empty in HEAD and in the index. `20251001_make_order_tracking_cleanup.sql` — the migration that dropped `matter_number` and `assigned_staff_id` — is gone from the repo and from git history, yet is still cited by `src/lib/client-journey.ts:32`. The live database cannot be rebuilt from source. | git index; `src/lib/client-journey.ts:32`; `Updated_Workflow/EXTENSIONS.sql:3` | High |
| 4 | **Audit trail being deleted.** `doc/`, `docs/` and `Intake_Form_Mapping/` are gitignored and most are staged for deletion. `Updated_Workflow/FinalWorkflow.md`, `MILESTONE_6_STATUS_AND_REMAINING_WORK.md` and `NEW_WORKFLOW_CHANGE_IMPACT.md` are untracked. `out/` (6.2 MB, including a 4.6 MB sourcemap) is committed. | `.gitignore`; `git status` | Medium |
| 5 | **Duplicate and contradictory workflow docs.** Two `FinalWorkflow.md` files exist with different content (repo root and `Updated_Workflow/`). `MILESTONE_6_STATUS_AND_REMAINING_WORK.md:65,72` still proposes writing `matters.clio_matter_id` / `clio_grow_id`, which `FinalWorkflow.md:173` lists as columns that no longer exist. | as cited | Medium |
| 6 | **`intake_submissions` module is dead code that still compiles.** | `src/lib/intake-submissions.ts` | Low |

### 2.6 Reproducibility risk to the assessment itself

`Updated_Workflow/NEW_WORKFLOW_CHANGE_IMPACT.md` §9 lists its evidence base. Of those files:

- `doc/PLATFORM_CHANGES_REQUIRED.md`, `doc/PURCHASE_AUTH_AND_GENIE_ID_FLOW.md` — inside a **gitignored** directory, never committed
- `Updated_Workflow/FinalWorkflow.md`, `MILESTONE_6_STATUS_AND_REMAINING_WORK.md` — **untracked**
- `doc/`, `docs/`, `Intake_Form_Mapping/` — **gitignored and staged for deletion**

The assessment is sound today but rests on files that are not under version control. Recommend committing the workflow documentation set (or moving it out of the ignored paths) before it is used as the basis for client-facing deliverables.

---

## 3. What the Codex assessment got right — keep it

The original document is disciplined in several places and those parts should carry into the Opencode version unchanged.

| Good element | Why it was right |
|---|---|
| §2 — *"The current document table is metadata only... The current `documents` rows do not constitute document storage."* | Fully accurate. `documents` has exactly 7 columns, no file reference, and there is **no** Supabase Storage implementation anywhere in application code. Correctly refuses to let the team believe files exist. |
| §4.5 — *"Do not treat the existing chatbot as a document-generation engine."* | Correct and important. The live bots are Gemini/Groq support assistants. |
| §5.5 — filing integration *"has not been confirmed"* | Correctly refuses to invent a requirement. |
| §6 — *"Preserving a component does not mean its current Clio-dependent behavior can remain unchanged."* | The right framing for reuse. |
| §3 preamble — removal should follow a migration decision, *"not an immediate destructive cleanup"* | Correct risk posture given live Clio data exists. |
| §3.3 — *"Do not infer that a documented field currently exists."* | Excellent discipline; verified true — `FinalWorkflow.md:173` lists `matters` columns that no longer exist. |
| §4.1 — *"The browser must not be trusted to assert that payment succeeded."* | Correct security principle. |
| §5.1 — *"No privileged key belongs in the browser."* | Correct, and currently true (no service-role key in `src/`). |
| §7 framing — *"These are discovery inputs, not a proposed schedule."* | Honest. Appropriate for a pre-decision document. |
| §5.3 — *"Prevent unsupported AI-generated facts from being inserted without client/staff verification."* | Correct principle. Must be kept even when switching to an AI-first form engine. |
| §5.4 — the DocuSign interaction pattern genuinely remains open | Correct. |
| The overall document explicitly states no code, database, or external automation was changed | Correct and appropriate. |

---

## 4. Change map for the next documents

| Document | Change applied |
|---|---|
| `CLIENT_EMAIL_REVISED.md` | Added a "what we understood you asked for" summary (services, tiers, 8-step flow, named screens, filing queue design, dashboards preserved, fictional-divorce test case). Added the missing questions. **Q2** rewritten — removal confirmation only, no export request. **Q4** rewritten to the client's own filing design, narrowed to the outcome-capture mechanism. **Q8** rewritten — approach confirmed with no menu; only the Phase 1 form set and form-currency ownership remain. **Q10** (quality review and liability) removed. **Q11** simplified with the fee-waiver data-handling note. **Q12** rewritten — package/pricing/service-mapping confirmation dropped as already settled by the client; now asks only for the content of the Signature preparation checklist for divorce, with a proposed item list to correct. **Q14** (existing Clio data) removed — sample data. **Q16** (Claude API cost/volume) removed — client supplies the API. Renumbered 18 → 14 questions. Added an explicit statement of what the Timeline & Milestone document will contain, and that our cost estimate covers build effort and infrastructure only. |
| `NEW_WORKFLOW_CHANGE_IMPACT_OPENCODE.md` | Corrected all three attribution errors. **§6 rewritten** — the document-engine approach is settled (conversational intake → structured JSON → form population, no separate mapping layer), with the JSON layer's provenance and re-render benefits, the controls it still needs, and the four remaining sub-questions. §5.3, §5.5 and §1 updated to match. Added the fee-waiver data rule as P9. §12 decision table updated: D2, D4, D8, D10, D11, D12, D13, D14 revised; D15 (internal reviewer control), D16 (sample data) and D17 (client-supplied API) marked settled. §15 correction log extended. |
| `NEW_WORKFLOW_CHANGE_IMPACT.md` | **Unchanged.** Retained for comparison. Partially superseded by the Opencode version. |

---

## 5. Recommended next actions

1. Send `CLIENT_EMAIL_REVISED.md` to the client.
2. Use `NEW_WORKFLOW_CHANGE_IMPACT_OPENCODE.md` as the technical baseline for the promised Timeline & Milestone document.
3. Independently of the client's answers, schedule the Phase 0 items in §2.5 — particularly the two live security issues and the migration-history loss.
4. Resolve the version-control situation before the workflow documents are used as client-facing deliverables (§2.6).
