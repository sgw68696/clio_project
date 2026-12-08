# Department-wise Dashboard: Code Audit

**Repository:** Legal Document Genie (`clio_project`), latest commit `c205d94`
**Audit date:** 2026-12-07
**Scope:** Read-only analysis. No application code, database, migration or configuration was changed. No credentials or client data are reproduced here.

**Status labels**
- **Implemented**: code exists, and the backend enforces it.
- **Partially Implemented**: some layers exist (UI only, backend only, or without scoping).
- **Missing**: no code found.
- **Requires Verification**: code exists in the repo, but it may not be deployed, or the evidence lives outside the repo.

> **Read this first.** Every Phase 3 operations migration (`supabase/migrations/20261204120000` … `20261204160000`) starts with the comment *"Supplied for manual execution … this migration has not been run."* Verify and rollback scripts are in `supabase/manual/`. **Until someone checks the live database, all operations features (roles, assignments, checklists, document versions, QC, My Work) are Requires Verification for production**, even where the code is complete.

---

## 1. Current Architecture and Technology Stack

| Layer | Technology | Evidence |
|---|---|---|
| Frontend | React 19, TypeScript 5.8, Vite 8, Tailwind 3, React Router 7 | `package.json`, `src/router/config.tsx` |
| i18n | i18next (en/es) | `src/i18n/local/{en,es}` |
| Backend | Supabase (Postgres + RLS, RPCs, Auth with TOTP MFA, Realtime, Edge Functions on Deno) | `supabase/` |
| AI | Pluggable provider (Gemini by default, Groq, Claude through `AI_PROVIDER`) | `supabase/functions/_shared/ai/provider.ts` |
| Integrations | Shopify (orders → `make_order_tracking` → `matters`), Calendly (bookings, webhooks, Notetaker transcripts), Stripe, Clio Draft (external intake URL) | `supabase/functions/*`, `TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql` (`sync_make_order_to_matter`) |
| Tests | Vitest unit tests for lib helpers (auth context, calendly, journey status, sanitize, session timeout). **There are no tests for the ops/RLS layer.** | `src/lib/*.test.ts` |

**Folder structure (relevant parts)**
```
src/
  router/config.tsx           all routes (public, /admin/*, /client/*)
  lib/                        data-access helpers (admin-journey-actions, case-ops-actions,
                              case-docs-actions, my-work-actions, client-journey, auth, aal-guard)
  hooks/useOpsRoles.ts        reads the signed-in user's active ops roles
  pages/admin/                Admin portal (layout, dashboard, journey workbench, clients, ...)
  pages/client/               Client portal (dashboard, journey, matters, documents, messages, ...)
supabase/
  migrations/                 18 migrations (Calendly, messaging, FW-001, Phase 3 ops)
  manual/                     verify/rollback scripts for Phase 3
  functions/                  6 edge functions + _shared
Updated_Workflow/*.sql        snapshots of the live base schema, RLS, grants, functions
                              (base tables are NOT in migrations/)
```

**Two portals already exist**
- **Client portal:** `/client/*`, guarded by `RequireClient` → `AALUGuard`.
- **Admin portal:** `/admin/*`, guarded by `RequireAdmin` → `AALUGuard adminOnly`. It is one flat portal with a single sidebar (`src/pages/admin/layout/Sidebar.tsx`): Dashboard, Clients, Callbacks, Meetings, Journey Workbench, Bot Chat, Conversations, Escalations, Settings. **There is no department concept anywhere in the code or schema.**

---

## 2. Existing Features: Evidence

| Feature | Status | Frontend | Backend (tables / RPCs) | Notes |
|---|---|---|---|---|
| Admin auth + MFA (AAL2) | Implemented | `src/lib/aal-guard.tsx`, `src/lib/auth.ts`, `/admin/mfa/*` | `is_staff_mfa()` = `app_metadata.role='admin'` AND `aal2` | The UI can turn MFA off with `VITE_MFA_ENABLED=false`. The backend still requires aal2, so the two disagree (see §8). |
| Client auth + MFA | Implemented | `RequireClient`, `/client/mfa/*` | RLS `client_id = auth.uid()` | |
| Operational roles (preparer / qc_reviewer / approver) | Implemented in code, deployment Requires Verification | `pages/admin/settings/page.tsx`, `hooks/useOpsRoles.ts` | `staff_ops_roles`, `has_ops_role()`, `admin_assign_ops_role()`, `admin_deactivate_ops_role()` | Migration `20261204120000` |
| Case assignments | Implemented in code, deployment Requires Verification | `pages/admin/journey/CaseAssignmentSection.tsx`, `lib/case-ops-actions.ts` | `case_assignments` (one active row per role per matter), `assign_case_role()`, `unassign_case_role()`, `list_ops_staff()` | Only approvers can assign. The preparer ≠ QC rule was **removed** by `20261204135000_relax_case_assignment_independence.sql`. |
| Package checklists | Implemented in code, deployment Requires Verification | `CaseAssignmentSection.tsx` | `checklist_template_items` (by tier + `fw001` condition), `case_tasks`, `generate_case_tasks()`, `add_case_task()`, `update_case_task()` | Template seed is in `supabase/manual/20261204140003_seed_sample_checklist_templates.sql`, which is a sample only. Checklists are per package, **not per employee**. |
| Ops audit log | Implemented in code, deployment Requires Verification | Event list in `CaseAssignmentSection` | `case_ops_events`, append-only (triggers block UPDATE and DELETE) | Assignment changes do **not** write events. Only the `ended_by` columns record them. |
| Document versions | Implemented in code, deployment Requires Verification | `pages/admin/journey/CaseDocumentsQc.tsx`, `lib/case-docs-actions.ts` | `case_documents`, `case_document_versions` (content is immutable; statuses draft → ready_for_qc → qc_passed/qc_failed/superseded), `add_case_document()`, `add_document_version()`, `mark_version_ready_for_qc()` | `reference` is a text link (files live in Clio or elsewhere). There is no file upload. |
| QC review / rejection | Implemented in code, deployment Requires Verification | `CaseDocumentsQc.tsx` | `case_qc_reviews` (append-only, 6 boolean checks, failing needs `issues`), `submit_qc_review()` | Only the assigned QC reviewer can submit. `same_person_as_preparer` is recorded but not blocked. |
| Rework / correction history | Partially Implemented | Version list | A new version supersedes the prior one, and failed reviews are kept | There is no structured correction-request entity, no rework task is auto-created on fail, and there is no rework counter. |
| Final approval | **Missing** | None | No approval RPC or table. The `approver` role only manages assignments and checklists. | `Genie Final Check` / `Wish Granted` stages are recorded by any MFA admin through `record_journey_stage()`. |
| My Work queue | Implemented in code, deployment Requires Verification | `pages/admin/dashboard/page.tsx`, `lib/my-work-actions.ts` | `my_ops_work(p_scope)`: `mine` for any ops role, `all` for approvers only | This is the only role-scoped dashboard. |
| Journey lifecycle (9 Genie stages) | Implemented | `pages/admin/journey/*`, `lib/journey-status.ts`, `pages/client/journey` | `journey_stages` (append-only log), `record_journey_stage()`, `consumer_status` sync triggers | Stages can be skipped. The timeline marks skipped stages as completed (`implied`). |
| Intake (Clio Draft link, submission) | Implemented | `lib/intake-url.ts`, `pages/client/MarkIntakeDone.tsx` | `record_journey_stage` (Discovery), `correct_intake_url`, `clear_intake_url`, `mark_intake_submitted` | |
| Missing-information follow-ups | Implemented | `JourneyActions.tsx`, client journey page | `missing_information`, `submit_client_missing_info()` | Staff edit the table directly, including hard DELETE. |
| FW-001 fee waiver request | Implemented | `pages/client/components/FeeWaiverRequest.tsx` | `submit_fw001_request()`, `matters.fw001_requested` | Drives the `fw001` checklist items. |
| Call center: callbacks | Implemented (unscoped) | `pages/admin/callbacks/page.tsx`, `lib/admin-requests.ts` | `callback_requests` (staff read and update all rows) | There is no assignment or ownership. |
| Call center: Calendly meetings | Implemented (unscoped) | `pages/admin/meetings/page.tsx` | `calendly_bookings`, `calendly-admin` edge fn (staff+aal2 check) | |
| Transcription | Implemented (unscoped), deployment Requires Verification | Meetings page | `calendly_meeting_transcripts` (staff read), `calendly-notetaker-webhook` (signature verified), `resolve_calendly_meeting_transcript()` | Every MFA admin can read every transcript. |
| Genie AI chat + staff messaging / escalations | Implemented | `pages/admin/{chat,conversations,escalations}`, `components/feature/genie` | `genie_conversations`, `genie_messages`, `send_genie_admin_message()`, `ask-the-genie`, `personal-genie` | AI is Gemini by default. The Claude path exists only as a provider option. |
| Internal notes | **Missing** (no dedicated entity) | None | Free-text `notes` exists on `journey_stages` and `missing_information`, and clients can read both (§8) | `case_tasks.blocker_note` / `completion_note` are staff-only. |
| Notifications | Requires Verification | `src/components/notifications/*`, `lib/notifications/*` | `notifications`, `notification_preferences` tables are **not in any migration or snapshot** | There are no ops-event notifications (assignment, QC fail, handoff). |
| PDF generator | Requires Verification | None | `supabase/functions/generate-document` is listed in `.gitignore`, so it is **not in the repo** | Cannot be audited. |
| Client document visibility | Implemented (for the `documents` table) | `pages/client/documents/page.tsx`, `lib/client-journey.ts:fetchDocuments` | The `documents` table (name and status only) is readable by the owning client. The `case_document*` and `case_qc_reviews` tables have **no client policy**. | Drafts, reviews and versions are not visible to clients. This is enforced in the backend. |
| Storage (files) | Requires Verification | None | No bucket or `storage.objects` policies in the repo. `missing_information.attachment_url` exists. | |
| Employee management | Partially Implemented | Settings → assign or deactivate ops roles by email | `staff_ops_roles`. A legacy `staff` table (text id, role `'Genie Concierge'`) has no ops linkage. | Staff accounts are created outside the app: `app_metadata.role='admin'` is set by hand. |

---

## 3. Current Roles and Permissions Matrix

**Identity roles** (`auth.users.raw_app_meta_data.role`): `client` (default) and `admin`. The UI also accepts `staff`.
**Ops roles** (`staff_ops_roles.role`): `preparer`, `qc_reviewer`, `approver`. These are additive, and one person can hold several.

| Capability | Client | Admin (any, aal2) | Preparer (assigned) | QC Reviewer (assigned) | Approver | Enforced in |
|---|---|---|---|---|---|---|
| Own matters, stages, missing info, documents | Read | – | – | – | – | RLS |
| All matters, clients, stages, callbacks, chats, transcripts | ✗ | **Read all** | (as admin) | (as admin) | (as admin) | RLS `is_staff_mfa()` |
| Record journey stage (any stage, incl. Gold Review / Wish Granted) | ✗ | **Yes** | – | – | – | RPC `record_journey_stage` (staff only) + direct INSERT policy |
| Edit/delete missing info, update `matters.matter_type`/intake URL | ✗ | Yes | – | – | – | RLS + column grants |
| Assign/deactivate ops roles (including to self) | ✗ | **Yes** | – | – | – | RPC + **direct INSERT/UPDATE policy** |
| Assign case roles, generate/add checklist tasks | ✗ | ✗ | ✗ | ✗ | Yes | RPC |
| Update task (status/owner/notes) | ✗ | ✗ | Yes | Yes | Yes | RPC (assignee or approver) |
| Mark task done (role-bound task) | ✗ | ✗ | if role matches | if role matches | only if assigned that role | RPC |
| Add document / version, mark ready for QC | ✗ | ✗ | Yes | ✗ | Yes | RPC |
| Submit QC review | ✗ | ✗ | ✗ | Yes | ✗ (unless assigned QC) | RPC |
| Read case tasks, documents, versions, QC reviews, ops events | ✗ | **Read all cases** | (as admin) | (as admin) | (as admin) | RLS `is_staff_mfa()` |
| View My Work "all" | ✗ | ✗ | ✗ | ✗ | Yes | RPC |

**Owner, Tosin, Developer and the five departments:** none of these are modeled. Every `admin` has the same backend power. There is no owner-only authority and no developer restriction.

---

## 4. Current Case Lifecycle and Operational Workflow

```
Shopify order ──trigger sync_make_order_to_matter──▶ matters (+ consumer_status)
   │
   ▼  Journey stages (journey_stages, any MFA admin, record_journey_stage)
Genie Welcome → Genie Discovery (intake URL) → Genie Received (intake submitted)
 → Genie Gold Review → Genie Follow-Up (missing_information) → Genie Workshop
 → Genie Final Check → Genie Portal → Wish Granted

   ▼  Parallel ops track (Phase 3, if deployed)
Approver assigns Preparer / QC Reviewer / Approver (case_assignments)
 → Approver generates package checklist (case_tasks by service tier + FW-001)
 → Preparer adds case_document + version (draft) → ready_for_qc
 → QC Reviewer pass/fail (case_qc_reviews) → fail ⇒ Preparer adds new version
 → (no final approval step) → staff manually record Final Check / Portal / Wish Granted
```

**Gaps in the workflow:**
1. The two tracks are **not linked**. Recording `Genie Gold Review`, `Genie Final Check` or `Wish Granted` does not require QC to have passed, all checklist tasks to be done, or an approver to sign off.
2. Stages can be recorded out of order, and stages can be skipped. The timeline infers skipped stages as completed (`lib/journey-status.ts:deriveTimeline`, `implied`).
3. `matters.status` / `intake_status` are not driven by ops events.
4. There is no handoff entity between departments. Ownership is shown only by the `case_tasks.category` value (Intake, Preparation, QC, Approval, Delivery, Filing, Closure) and `required_role`.

---

## 5. Department-wise Feature Availability

| Department | What exists today | Status | Main gaps |
|---|---|---|---|
| **Operations** (owner/Tosin oversight) | Admin dashboard stats (`AdminDataContext`), Journey Workbench (all matters), My Work "all" for approvers | Partially Implemented | No department KPIs, workload by employee, SLA/overdue across staff, or owner-only view |
| **Intake & Call Center** | Callbacks, Calendly meetings, transcripts, Genie chat/escalations, intake URL + missing info | Partially Implemented | No department role, no assignment of callbacks or meetings, no queue scoping. Checklist `Intake` category exists but no intake role |
| **Document Preparation** | Preparer role, case documents and versions, Preparation tasks | Implemented (code) / Requires Verification (deploy) | No file storage, no PDF generator link (gitignored), no prep-specific dashboard |
| **Quality Control** | QC reviewer role, 6-point QC review, pass/fail, append-only history | Implemented (code) / Requires Verification (deploy) | No QC queue page (only a count in My Work), no rework task on fail, preparer ≠ reviewer not enforced |
| **Genie Gold Review** | Only a journey stage label (`'Genie Gold Review'`) | **Missing** (as a workflow) | No role, checklist, review record or gate. The order versus QC is undefined |

---

## 6. Reusable Components and Backend Functionality

**Backend (keep and extend):**
- `is_staff_mfa()`, `has_ops_role()`: the base for role checks. Extend them with department roles rather than replacing them.
- `staff_ops_roles` + `admin_assign_ops_role` / `admin_deactivate_ops_role`: extend the `role` CHECK, or add a `department` column.
- `case_assignments` (one active row per role per matter), `assign_case_role()`: the natural model for department ownership.
- `case_tasks` + `checklist_template_items` (category, tiers, conditions, `default_role`), `update_case_task()` with its audit diff.
- `case_ops_events`: an append-only audit trail. Reuse it for handoffs and approvals.
- `case_document_versions` state machine + `case_qc_reviews`: reuse for Gold Review and final approval as additional review types.
- `my_ops_work(p_scope)`: a template for department queues.
- `record_journey_stage()`: the single write path for stages. Add gating here.

**Frontend (keep and extend):**
- `AALUGuard`, `RequireAdmin`, `useOpsRoles`, the `AdminLayout` / `Sidebar` / `TopBar` shell
- `CaseAssignmentSection`, `CaseDocumentsQc`, `StatusHistory`, `JourneyActions`, `Modal`, `StatCard`
- `pages/admin/dashboard/page.tsx` (My Work table + scope toggle)
- `lib/journey-status.ts` (stage vocabulary, timeline derivation)

---

## 7. Missing Features and Implementation Gaps

| # | Gap | Status |
|---|---|---|
| G1 | Department model (5 departments) for users and cases | Missing |
| G2 | Owner role with final approval authority. Tosin's operational role. Restricted developer role. | Missing |
| G3 | Per-assignment **read** scoping (employees see only their cases). Currently all MFA admins read all cases, clients, chats and transcripts. | Missing (backend) |
| G4 | Department dashboards and role-filtered navigation (the sidebar is identical for everyone) | Missing (UI) |
| G5 | Final approval record + gate before `Genie Portal` / `Wish Granted` | Missing |
| G6 | Gold Review workflow (role, checklist, review record) | Missing |
| G7 | Departmental handoff (send to next dept, accept, return with reason) | Missing |
| G8 | Rework loop: QC fail creates a rework task and notifies the preparer, with a correction counter | Partially Implemented |
| G9 | Dedicated internal-notes entity, guaranteed staff-only | Missing |
| G10 | Ops notifications (assignment, QC result, overdue, handoff) | Missing / Requires Verification |
| G11 | Assignment/unassignment events in `case_ops_events` | Missing |
| G12 | Callback / meeting / conversation assignment to call-center staff | Missing |
| G13 | Employee-specific checklists (today only per package) | Missing |
| G14 | File storage for documents with storage RLS | Missing / Requires Verification |
| G15 | Base schema in version control (base tables live only in `Updated_Workflow/*.sql` snapshots) | Partially Implemented |
| G16 | Automated tests for RLS and RPC authorization | Missing |

---

## 8. Security Risks

| ID | Severity | Risk | Evidence | Type |
|---|---|---|---|---|
| S1 | **High** | **Any admin can grant themselves `approver`** (or any ops role) through the `admin_assign_ops_role` RPC or directly. `staff_ops_roles_admin_insert`/`_update` policies allow raw INSERT/UPDATE by any `is_staff_mfa()` user. The direct path skips the RPC's checks (that the target is an admin account, and that `assigned_by = auth.uid()`). | `20261204120000_add_staff_ops_roles.sql` | Privilege escalation |
| S2 | **High** | **No need-to-know scoping.** Every MFA admin can read all `matters`, `clients`, `journey_stages`, `missing_information`, `callback_requests`, `genie_*`, `calendly_meeting_transcripts`, `case_tasks`, `case_documents*`, `case_qc_reviews` and `case_ops_events`. The "employees see only authorized cases" requirement is not enforced. | `RLS_POLICIES_SNAPSHOT.sql`, Phase 3 `*_staff_read` policies | Unauthorized access |
| S3 | **High** | **Approval bypass.** Any MFA admin can record `Genie Gold Review`, `Genie Final Check`, `Genie Portal` or `Wish Granted` with no QC pass, no checklist completion and no approver. They can do it through `record_journey_stage`, or through a direct INSERT (`journey_stages_staff_insert` policy + `GRANT INSERT`), which also skips the RPC's validation. | `TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:716`, `PRIVILEGES_SNAPSHOT.sql:151` | Approval bypass |
| S4 | **High** | **MFA bypass on reads.** `matters_admin_read`, `clients_admin_read`, `clients_staff_select` (`is_staff_or_admin()`), `status_admin_read`, `stages_admin_read` and `missing_info_admin_read` check only `app_metadata.role='admin'`, **not aal2**. A stolen admin password alone can read all client data. | `RLS_POLICIES_SNAPSHOT.sql` | RLS gap |
| S5 | Medium | **Client exposure of staff text.** The client reads `journey_stages` with `select('*')`, which includes `notes`, `details` and `updated_by` (staff UUID), and `missing_information.*`, which includes `notes`. Any internal remark staff write there reaches the client. | `lib/client-journey.ts:222-247` | Internal note leakage |
| S6 | Medium | **Preparer and QC can be the same person.** The independence trigger was dropped. This is recorded only as `same_person_as_preparer`. Approvers can also assign themselves to every role. | `20261204135000_relax_case_assignment_independence.sql` | Segregation of duties |
| S7 | Medium | **Role mismatch between UI and DB.** The UI accepts `app_metadata.role = 'staff'` (`aal-guard.tsx`, `admin-user.ts`), but `get_user_role()`/`is_staff_or_admin()` accept only `'admin'`. `staff` users reach the admin UI, and every query then fails. Roles are hardcoded strings in about 15 SQL functions and several TS files. | `TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:184-219` | Inconsistency |
| S8 | Medium | **`VITE_MFA_ENABLED=false`** skips the UI MFA gate while the backend requires aal2. This is a config footgun, not a bypass, because the backend stays authoritative. | `lib/auth.ts:203`, `aal-guard.tsx` | Config |
| S9 | Medium | Hard DELETE of `missing_information` by any admin (`missing_information_staff_all` FOR ALL) leaves no trail. | `lib/admin-journey-actions.ts:766` | Audit gap |
| S10 | Low | Assignment changes are not written to `case_ops_events`. Tasks are reassigned without notifying the previous owner. | `assign_case_role()` | Audit gap |
| S11 | Low | `normalize_service_tier` is granted to `authenticated` (harmless), and so are the ops RPCs. Every one checks its own authorization, which is correct, but none has automated tests. | Phase 3 migrations | Verification |
| S12 | Requires Verification | Storage bucket policies, the `notifications` table RLS, and the `generate-document` function are not in the repo. Their exposure cannot be assessed. | `.gitignore` | Unknown |

Positive findings: QC reviews, ops events and journey stages are append-only. Document version content is immutable. Ops RPCs are `SECURITY DEFINER` with `search_path` pinned and explicit role checks. Webhooks verify signatures. `calendly-admin` and `shopify-store-products` verify JWT + aal2 in code. Internal `case_*` tables have no client policy, so drafts and QC are not exposed to clients.

---

## 9. Database and Frontend Dependencies

**Database dependency chain**
`auth.users.app_metadata.role` → `get_user_role()` → `is_staff_or_admin()` → `is_staff_mfa()` → **every** staff RLS policy and RPC → `has_ops_role()` → `staff_ops_roles` → `case_assignments` → `case_tasks` / `case_document*` / `case_qc_reviews` / `my_ops_work()`.
`matters` is the hub. Everything cascades on delete from `matters.id`, and `matters.client_id` → `clients.user_id`.
The trigger `sync_make_order_to_matter` creates matters from Shopify orders. `init_consumer_status` and `sync_consumer_status` / `sync_missing_count` keep the client snapshot in step.

**Frontend dependencies**
- `useOpsRoles` reads `staff_ops_roles` directly. It is used by Dashboard, Journey list, `CaseAssignmentSection` and `CaseDocumentsQc`.
- `AdminDataContext` loads clients, matters and conversations for the whole admin shell (all rows).
- `lib/admin-journey-actions.ts:loadAdminJourneyData` loads **all** matters, stages and missing items. The workbench assumes full visibility.
- Client pages depend on `select('*')` over `journey_stages`, `missing_information` and `documents`.

---

## 10. Potential Impact on Existing Functionality

| Change | Impact |
|---|---|
| Tightening staff RLS to assigned cases (S2) | The Journey Workbench, Clients, Callbacks, Meetings, Conversations and `AdminDataContext` all assume they can read every row. Unscoped lists would come back empty for non-owner staff. Unassigned new matters would be invisible unless an intake/ops queue role keeps broad read. |
| Requiring aal2 on admin read policies (S4) | Low risk, because the UI already forces MFA when enabled. It breaks only environments with `VITE_MFA_ENABLED=false`. |
| Gating `record_journey_stage` on QC/approval (S3) | Existing matters with no ops data could not advance. A backfill is needed, or the gate applies only to matters created after cut-over. |
| Removing the direct `journey_stages` INSERT grant | Safe if every write goes through the RPC. The code shows only `record_journey_stage` is used (`admin-journey-actions.ts:601`). |
| Restricting `staff_ops_roles` writes to the owner (S1) | The Settings page must then hide controls for non-owners. Existing assignments are unaffected. |
| Narrowing client `select('*')` (S5) | Client journey pages must select explicit columns. The types `JourneyStageRow` and `MissingItem` are affected. |
| Adding department roles to the CHECK constraints | About 15 functions hardcode `('preparer','qc_reviewer','approver')`. All of them need updating, or they should move to a lookup table. |
| Deploying the Phase 3 migrations themselves | These are additive and come with rollback scripts. Confirm the order: 120000 → 130000 → 135000 → 140000 → 150000 → 160000. |

---

## 11. Recommended Architectural Approach (Minimal Redevelopment)

1. **Verify the deployment first.** Run `supabase/manual/*_verify_*.sql` against production. Then move the base schema snapshots into a baseline migration.
2. **Keep the single Admin portal.** Add department dashboards as routes (for example `/admin/departments/:dept`) inside the existing `AdminLayout`. Drive the sidebar from a single permission map, so there is no second app.
3. **Extend the role model; don't replace it.**
   - Keep `app_metadata.role='admin'` as "staff identity".
   - Add a `staff_access_level` (`owner`, `operations_manager` for Tosin, `employee`, `developer`). Add departments as rows in `staff_ops_roles` (new roles such as `intake_agent`, `gold_reviewer`, `ops_manager`), or add a `department` column.
   - Replace the hardcoded role lists with a lookup table plus one `has_permission(p_perm)` helper.
4. **Add backend need-to-know scoping.** Write a helper `can_access_matter(p_matter_id)` that returns true for: owner/ops manager, OR an active `case_assignments` row, OR department-queue membership for unassigned matters at that department's stage. Apply it to the `*_staff_read` policies on `matters`, `case_*`, `journey_stages`, `missing_information`, transcripts and conversations. Add aal2 to every admin policy.
5. **Use one gated transition path.** Make `record_journey_stage` the only writer, and revoke the direct INSERT. Add server-side gates: Gold Review needs a passed QC on the latest versions; Final Check / Portal / Wish Granted need an owner (or delegated approver) `case_approvals` row; stages must be recorded in order unless the owner overrides with a reason logged in `case_ops_events`.
6. **Reuse the existing models for the new workflows.** Model Gold Review and Final Approval as review types next to `case_qc_reviews` (append-only). Model handoffs as `case_ops_events` plus a `current_department` column on `matters`, changed only by RPC. Auto-create a rework `case_task` when QC fails.
7. **Lock down role administration.** Only the owner can call `admin_assign_ops_role`. Drop the direct INSERT/UPDATE policies on `staff_ops_roles`. Log every role and assignment change.
8. **Harden the client surface.** Add explicit column lists for client reads, or a `client_journey_view` that excludes `notes`, `updated_by` and internal `details`. Add a separate `case_internal_notes` table with staff-only RLS.
9. **Keep the developer role technical only.** Developers get no `is_staff_mfa()` data access in production, and they work in staging with seeded data.
10. **Add RLS/RPC tests** (pgTAP or SQL scripts in `supabase/manual/`) for each role × table before any rollout.

---

## 12. Client Requirements Requiring Clarification

1. **Owner vs Tosin:** what exactly can Tosin do that other employees cannot? Assign work, approve, override stages, manage staff?
2. **Final approval:** is it owner-only, or can the owner delegate? Is it per document or per case?
3. **Gold Review:** what is it, operationally? Where does it sit relative to QC (before or after)? Who performs it, and against what checklist?
4. **Department membership:** can one employee belong to several departments? Can they hold preparer and QC on the same case? (The independence rule was deliberately relaxed. Confirm that is still wanted.)
5. **Visibility of unassigned cases:** should intake or operations see every new matter before assignment? Should departments see all cases at their stage, or only cases assigned to them?
6. **Call center scope:** should callbacks, meetings, Genie chats and transcripts be assigned to individuals or shared by the department?
7. **Developer access:** do developers get any production data access (for example, read-only for support)? Do they need admin UI access at all?
8. **Internal notes:** which existing free-text fields (`journey_stages.notes`, `missing_information.notes`) are meant to be client-facing?
9. **Employee-specific checklists:** do these mean per-person templates, or per-role/department templates?
10. **Rework limits:** is there a maximum number of QC rejections before escalation to Operations or the owner?
11. **Notifications:** which events notify whom, and through which channels (in-app, email)?
12. **Legacy matters:** should the new approval gates apply to matters already in progress?
13. **Deployment state:** have the Phase 3 migrations (20261204*) been applied to production, and is the `generate-document` (PDF) function in use?

---
*Every finding above comes from the repository files cited. Live-database state, storage policies and the `generate-document` function were not inspected. They are marked Requires Verification.*
