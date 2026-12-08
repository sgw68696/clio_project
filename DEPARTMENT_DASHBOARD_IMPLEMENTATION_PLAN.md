# Department-wise Dashboard: Implementation Plan (Revision 2)

**Inputs:**
- `DEPARTMENT_DASHBOARD_CODE_AUDIT.md`
- the repository at commit `c205d94`
- the client's confirmation that **Genie Gold Review is the owner's mandatory final approval, after QC and before client delivery**.

**Status:** Planning only. Nothing has been implemented, migrated or deployed.

**Labels**
- **[V] Verified:** this exists in the repo today, at the cited file or object.
- **[P] Proposed:** a new item or a change.
- **[D] Decision:** a client decision is needed. A default is stated.
- **[RV] Requires Verification:** must be confirmed against the live system in Gate Zero.

**Split**
- **Scope A, Department-wise Dashboards** (§2–§9): production verification, critical security fixes, roles and case-level permissions, department routes and dashboards, integration with existing work, tests.
- **Scope B, Operational Workflow Completion** (§10–§14): handoffs and corrections, Genie Gold Review as final approval, secure storage and delivery, legacy compatibility, end-to-end validation.

**Deferred:** advanced analytics, SLA tracking, notification engines, configurable workflow engines, nonessential automation.
**Out of scope:** Twilio, Deepgram, advanced Claude automation (compatibility notes in §15).

---

## 1. Corrected Architecture (Summary)

| Concern | Design | Basis |
|---|---|---|
| Portals | One Client portal and one Admin portal. Department dashboards are routes inside the existing `AdminLayout`. | [V] `src/router/config.tsx`, `src/pages/admin/layout/*` |
| Staff identity | `app_metadata.role = 'admin'` + `aal2`, i.e. `is_staff_mfa()`. Unchanged. | [V] `TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:184-219` |
| Oversight level | [P] New small table `staff_access`: `owner` or `ops_manager`. **No row means an ordinary employee.** | Minimal addition |
| Departments | [P] **Derived from the ops roles a person holds. There is no department table.** Intake = `intake_agent`, Document Preparation = `preparer`, QC = `qc_reviewer`, Operations = `ops_manager` level or `approver` (shown in the UI as "Case Manager"), Genie Gold Review = `owner`. | Reuses [V] `staff_ops_roles` |
| Case access | [P] `can_access_matter(m)` is true only for owner, ops_manager, or an **active `case_assignments` row**. Being in a department never grants case access. | Reuses [V] `case_assignments` |
| Shared queues | [P] `SECURITY DEFINER` RPCs return the **minimum fields** needed to triage and assign. Full case data stays behind `can_access_matter`. | §5.4 |
| Internal notes | [P] A `case_internal_notes` table with no client policy. Clients lose direct SELECT on `journey_stages` (and on `missing_information`, if [D] B4 says so) and read through whitelisted RPCs instead. | Fixes S5 at the DB/API level |
| Final approval | [P] **Genie Gold Review = owner approval** of each package-required document's exact QC-passed version, recorded in **one** append-only table, `case_final_approvals`. There is no separate pre-preparation Gold Review. | Client confirmation |
| Delivery | [P] A private, insert-only bucket. A server-side SHA-256 hash. An append-only release record. Client download only through an edge function that checks the release. | Scope B |

---

# SCOPE A: DEPARTMENT-WISE DASHBOARD IMPLEMENTATION

## 2. Gate Zero: Production Verification (mandatory)

1. **Read-only checks against production and staging.** Use the existing [V] `supabase/manual/*_verify_*.sql`, plus a new read-only inventory:
   - **Schema:** do all Phase 3 objects exist (`staff_ops_roles`, `case_assignments`, `checklist_template_items`, `case_tasks`, `case_ops_events`, `case_documents`, `case_document_versions`, `case_qc_reviews`, `my_ops_work`)? Which function bodies are live (`pg_get_functiondef`)?
   - **Migration history:** the `supabase_migrations.schema_migrations` rows compared with `supabase/migrations/`.
   - **Policies and grants:** `pg_policies` and `information_schema` privileges compared with [V] `RLS_POLICIES_SNAPSHOT.sql` / `PRIVILEGES_SNAPSHOT.sql`.
   - **Storage:** buckets, and the `storage.objects` policies.
   - **Unknowns:** whether the `notifications` / `notification_preferences` tables exist [RV]; which edge functions are deployed, including whether `generate-document` exists [RV].
   - **Staff inventory:** for every `app_metadata.role` in (`admin`, `staff`), the email, last sign-in, MFA factor status and current `staff_ops_roles` rows. **This becomes the Staff Mapping Report** (§4.3).
2. **Handling the Phase 3 migrations that are already known to be vulnerable.** These are:
   - `20261204120000` (S1: direct write policies on `staff_ops_roles`);
   - the `*_staff_read` policies in `130000`–`150000` (S2: any MFA admin reads every case);
   - `135000` (preparer and QC reviewer may be the same person).

   | Gate Zero finding | Action |
   |---|---|
   | Absent in production | **Do not deploy the originals to production.** Build one hardened, consolidated migration (originals + the A1/A2 fixes) and verify it in staging. Mark the originals superseded in the repo, and use `supabase migration repair` so local and staging histories stay consistent. |
   | Present in production | Ship forward-fix migrations only (A1/A2). Never edit applied files. |
   | Drifted | Write a reconciliation migration in staging first, then apply the forward fixes. |
3. **Outputs.**
   - A signed-off Deployment State Report.
   - A Staff Mapping Report sent to the owner for approval.
   - A staging project rebuilt from migrations plus a baseline built from the snapshots, seeded with synthetic data only.
   - A SQL test harness.

**Acceptance:**
- Both reports are signed off.
- Staging matches production on schema, policies and grants (diff is empty).
- The harness can impersonate `client`, an `admin` at aal1, an `admin` at aal2 with no role, `intake_agent`, `preparer`, `qc_reviewer`, `approver`, `ops_manager` and `owner`.

---

## 3. Critical Security Fixes (A1)

| Finding | Change | Objects |
|---|---|---|
| **S1** Privilege escalation | Drop the `staff_ops_roles_admin_insert` / `_admin_update` policies. Revoke INSERT and UPDATE on the table. Writes happen only through the RPCs, which get the rules in §4.4. Every change is logged to `staff_access_events`. | [V] `admin_assign_ops_role`, `admin_deactivate_ops_role` → [P] modified |
| **S3** Approval bypass (interim) | Revoke INSERT on `journey_stages` from `authenticated`, and drop `journey_stages_staff_insert`. Change `record_journey_stage` to `SECURITY DEFINER`, with the existing validation plus `can_access_matter`. **Interim rule until Scope B:** the stages `Genie Gold Review`, `Genie Final Check`, `Genie Portal` and `Wish Granted` can be recorded by the **owner only**. | [V] `record_journey_stage` (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:716`), [V] `PRIVILEGES_SNAPSHOT.sql:151` |
| **S4** MFA gaps | Drop `matters_admin_read`, `clients_admin_read`, `clients_staff_select`, `status_admin_read`, `stages_admin_read` and `missing_info_admin_read`. Every staff policy requires `is_staff_mfa()` (aal2). | [V] `RLS_POLICIES_SNAPSHOT.sql` |
| **S5** Internal-note exposure | (a) Add a [P] `case_internal_notes` table: append-only, RLS `is_staff_mfa() and can_access_matter(matter_id)`, **no client policy, no client grant**. (b) Drop `journey_stages_client_read`. Clients call [P] `client_journey_stages(p_matter_id)`, which returns only `stage, status, entered_at` and the whitelisted `details` keys (`recorded_at`, `intake_url_cleared`). (c) If [D] B4 decides `missing_information.notes` is internal, also drop the client SELECT policy on that table and add [P] `client_missing_items(p_matter_id)`. Client submission keeps using [V] `submit_client_missing_info`. | [V] `src/lib/client-journey.ts:222-247` |
| Role mismatch (S7) | The UI accepts the `staff` app role, but the DB treats only `admin` as staff. Make them agree: remove `'staff'` from [V] `aal-guard.tsx` and `admin-user.ts` unless [RV] the inventory shows live `staff` users (if so, map them in §4.3). | |

**Acceptance:**
- T1, T2, T5, T8, T9a, T19 and T20 pass (§8).
- Client journey pages render the same as before (R1).
- The Journey Workbench still records the Discovery and Received stages (R6).

---

## 4. Roles, Access Levels and Case-level Permissions (A2)

### 4.1 Minimal schema [P]

| Object | Definition |
|---|---|
| `staff_access` | `user_id` PK → `auth.users`, `access_level` ∈ `owner` / `ops_manager`, `is_active`, `granted_by`, `granted_at`. RLS: own row + ops_manager/owner read. **No write grants.** Owner rows come only from the service-role bootstrap SQL. `ops_manager` rows come from `admin_set_access_level()`, which is owner-only. |
| `staff_access_events` | Append-only (reuses [V] `prevent_case_ops_event_mutation` as the trigger): actor, target, object, before, after, at. |
| `staff_ops_roles.role` CHECK | Add `intake_agent`. The hardcoded role lists in [V] `has_ops_role`, `admin_assign_ops_role`, `admin_deactivate_ops_role`, `assign_case_role`, `unassign_case_role`, `list_ops_staff` and the `case_assignments` / `case_tasks` / `checklist_template_items` CHECKs move to **one** immutable function, `ops_role_names()`. |
| Helpers | `is_owner()`, `is_ops_manager()` (true for owner or ops_manager). Both require `is_staff_mfa()`. Also `can_access_matter(p_matter_id)`: `is_ops_manager()` OR an active `case_assignments` row for `auth.uid()`. |

### 4.2 Permission matrix

Notes for this table:
- "Assigned" means an active `case_assignments` row on that case.
- Every staff cell also requires aal2.
- "Unmapped" means an admin account with no `staff_access` row and no active ops role.

| Capability | Client | Unmapped admin / Developer | Intake agent | Preparer | QC reviewer | Tosin: ops_manager + Case Manager | Owner |
|---|---|---|---|---|---|---|---|
| Admin portal shell | ✗ | Shell plus a "No access assigned" screen (developer: none) | ✓ | ✓ | ✓ | ✓ | ✓ |
| Full case data (matter, client, stages, missing info, tasks, docs, QC, notes, transcripts, case chats) | Own (safe RPCs) | ✗ | Assigned | Assigned | Assigned | All | All |
| Department queue (minimum fields, §5.4) | ✗ | ✗ | Intake | Preparation | QC | All queues | All queues |
| Unlinked callbacks / bookings / escalated chats (minimum fields) | ✗ | ✗ | ✓ (queue RPC) | ✗ | ✗ | ✓ | ✓ |
| Assign or unassign case roles | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✓ |
| Generate or add checklist tasks | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✓ |
| Update own case tasks | ✗ | ✗ | Assigned | Assigned | Assigned | ✓ | ✓ |
| Add documents and versions, mark ready for QC | ✗ | ✗ | ✗ | Assigned | ✗ | ✓ [D] D4 | ✓ |
| Submit QC (independent) | ✗ | ✗ | ✗ | ✗ | Assigned, not the version's preparer | Only if assigned and independent | Only if assigned and independent |
| Grant/revoke `intake_agent`, `preparer`, `qc_reviewer` | ✗ | ✗ | ✗ | ✗ | ✗ | ✓, to others only | ✓, to others only |
| Grant/revoke `approver` (Case Manager), `ops_manager` | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓, to others only |
| Grant `owner` | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ (bootstrap SQL only) |
| **Genie Gold Review / final approval** (Scope B) | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | **✓**, never on a version the owner prepared or QC'd |
| Release an approved version (Scope B) | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ [D] D5 | ✓ |
| Override (hold, reassign, send back) | ✗ | ✗ | ✗ | ✗ | ✗ | ✓, reason logged | ✓, reason logged |
| Bypass QC, Gold Review or document security | ✗ | ✗ | ✗ | ✗ | ✗ | **✗** | **✗** |

### 4.3 Staff mapping (least privilege)

1. The Gate Zero inventory produces `staff_mapping_report.csv`. It lists, per staff account, the current state and blank "approved access_level / approved ops roles" columns. It is stored outside the repo, because it contains staff emails.
2. The owner fills it in and signs it off. **Only explicitly approved rows are applied**, by a reviewed SQL script.
3. **Unmapped accounts stay restricted.** They keep `app_metadata.role = 'admin'` but have no `staff_access` row and no ops role, so they see no case data.
4. The owner account must have MFA enrolled before cutover. The owner and Tosin are mapped first, in the same deployment window as the S2 policy switch, so the business is never without access.

### 4.4 Role-management rules (no escalation)
These are enforced in the RPCs:
- No grants to self, and no deactivating self.
- The target must be an `admin` identity.
- `ops_manager` can grant only employee ops roles, and never to an account that holds an `ops_manager` or `owner` level.
- Only the owner can grant `approver` or `ops_manager`.
- Nobody can grant `owner`.
- Every change writes `staff_access_events`.

### 4.5 S2: scoped RLS
For each table, the existing `*_staff_*` policies are replaced:

| Table | New staff policy |
|---|---|
| `matters`, `journey_stages`, `missing_information`, `documents`, `consumer_status`, `case_assignments`, `case_tasks`, `case_ops_events`, `case_documents`, `case_document_versions`, `case_qc_reviews`, `case_internal_notes`, `calendly_meeting_transcripts` | `is_staff_mfa() and can_access_matter(matter_id)` (for `consumer_status`, the key is that table's matter or client key [RV]) |
| `clients` | Staff can read when they can access at least one of that client's matters |
| `callback_requests`, `calendly_bookings`, `genie_conversations`, `genie_messages` | `is_ops_manager()` OR (`matter_id` is set and `can_access_matter(matter_id)`). Unlinked or unassigned rows reach intake staff **only** through queue RPCs with minimum fields (§5.4). [V] `callback_requests.matter_id` and `genie_conversations.matter_id` are nullable. |
| `staff_ops_roles` | Own rows, or `is_ops_manager()` |
| `checklist_template_items` | Any staff member (it holds no client data) |

[V] Existing writes keep their RPC gates (`assign_case_role`, `update_case_task`, `add_document_version`, `submit_qc_review`, …). [P] For `missing_information` and `callback_requests`, the staff write policies add `can_access_matter`. The staff hard DELETE on `missing_information` becomes `status = 'waived'` (S9).

**Acceptance:**
- T3, T4, T6, T7, T10 and T21 pass.
- A restricted employee sees only assigned cases, on every table.
- An unmapped admin sees nothing.
- Owner and Tosin behavior is unchanged (R5).

---

## 5. Department Routes, Dashboards and Navigation (A3)

### 5.1 Navigation
- [P] A new RPC, `my_staff_profile()`, returns `{ access_level, ops_roles[], departments[] }`. Departments are derived from the ops roles.
- [P] A new hook, `usePermissions()`, wraps it. [V] `useOpsRoles` keeps its current API.
- [V] `Sidebar.tsx` becomes permission-driven.
- Guards remain UX only. The backend enforces everything.

### 5.2 Routes

| Route | Visible to | Content in Scope A | Reused |
|---|---|---|---|
| `/admin/dashboard` | All mapped staff | My Work (unchanged) plus department cards | [V] `pages/admin/dashboard/page.tsx`, `my_ops_work` |
| `/admin/departments/operations` | ops_manager, owner | All queues, unassigned cases, workload per person (simple counts from `my_ops_work('all')`), blocked tasks | [V] `my_ops_work`, `StatCard` |
| `/admin/departments/intake` | `intake_agent` | Intake queue, callback and booking queue (minimum fields), escalated-chat queue; assigned cases open in the Journey workbench (intake URL, missing info) | [V] `JourneyActions.tsx`, `callbacks/page.tsx`, `meetings/page.tsx` |
| `/admin/departments/preparation` | `preparer` | Assigned preparation cases, versions waiting for work, QC failures to fix | [V] `CaseDocumentsQc.tsx`, `CaseAssignmentSection.tsx` |
| `/admin/departments/qc` | `qc_reviewer` | Assigned versions marked `ready_for_qc`, the reviewer's QC history | [V] `submit_qc_review` UI |
| `/admin/departments/gold-review` | owner (Tosin read-only) | **Scope A:** a read-only list of cases where every required document's latest version is `qc_passed`. **Scope B** adds the approval actions. | [V] `case_document_versions` |
| `/admin/team` | ops_manager, owner | Staff, levels and ops roles, with grant and revoke following §4.4 | [V] moved from `pages/admin/settings/page.tsx` |
| `/admin/journey/:matterId` | `can_access_matter` | Unchanged, plus an Internal Notes tab | [V] `journey/[matterId].tsx` |

### 5.3 Integration with existing work [V → P]
- **Assignments:** [V] `assign_case_role`. [P] The check becomes `is_ops_manager() or has_ops_role('approver')`. It also accepts `intake_agent`, and writes an `assignment_changed` event to [V] `case_ops_events`.
- **QC independence:** [P] `assign_case_role` refuses the same user as both preparer and QC reviewer on a matter. `submit_qc_review` refuses `auth.uid() = prepared_by`. This replaces the relaxation in [V] `20261204135000`. Before enabling it, produce a report of conflicting active assignments, which must be reassigned first.
- **Checklists:** [V] `generate_case_tasks`, `add_case_task` and `update_case_task` are unchanged apart from the authorization check above.
- **My Work:** [V] `my_ops_work` is unchanged. Its `all` scope also allows `is_ops_manager()`.

### 5.4 Minimum-data queue RPCs [P]
These are `SECURITY DEFINER` functions. Each checks that the caller holds the queue's role, or `is_ops_manager()`.

| RPC | Returns | Never returns |
|---|---|---|
| `department_queue(p_department)` | `matter_id`, a short reference, client first name + last initial, service name and tier, latest journey stage, age in days, whether that department's role is assigned, open task count | Email, phone, notes, transcripts, documents, chat content |
| `intake_contact_queue()` | Open callbacks and upcoming bookings: id, client first name + last initial, preferred date and time, **phone for callbacks only** [D] D7, `matter_id`, status | Summaries, transcripts, chat content |
| `escalation_queue()` | Escalated conversations: id, client first name + last initial, created and updated times, `matter_id` | Message content (needs an assignment, or ops_manager) |

- Full access to a case always comes from an assignment made by ops_manager or a Case Manager.
- **Self-claim from a queue is off by default** [D] D1. If it is enabled, `claim_case(p_matter_id)` lets a staff member assign themselves only to the unfilled role matching their ops role, and the claim is logged.

**Acceptance:**
- With five seeded users, each sees only their own navigation, queues and assigned cases.
- The queue payloads contain no forbidden fields (T11).
- Existing workbench flows pass (R5, R6).

---

## 6. Scope A Database Change Summary [P]

| Type | Items |
|---|---|
| New tables | `staff_access`, `staff_access_events`, `case_internal_notes` |
| Changed constraints | `staff_ops_roles` / `case_assignments` / `case_tasks` / `checklist_template_items` role CHECK: add `intake_agent` |
| New functions | `is_owner`, `is_ops_manager`, `can_access_matter`, `ops_role_names`, `admin_set_access_level`, `my_staff_profile`, `department_queue`, `intake_contact_queue`, `escalation_queue`, `client_journey_stages`, `add_internal_note`, (opt.) `client_missing_items`, (opt.) `claim_case` |
| Modified functions | `record_journey_stage`, `admin_assign_ops_role`, `admin_deactivate_ops_role`, `assign_case_role`, `unassign_case_role`, `list_ops_staff`, `my_ops_work` (scope check), `submit_qc_review` (independence) |
| Policies | Drop the S1, S4 and old staff policies. Add the scoped policies in §4.5. Revoke INSERT on `journey_stages`. |
| No change | `case_documents`, `case_document_versions` and `case_qc_reviews` structure; Calendly and Genie functions; the order-sync triggers |

## 7. Scope A Frontend Files [V → P]

| File | Change |
|---|---|
| `src/router/config.tsx` | Add the department and team routes |
| `src/pages/admin/layout/Sidebar.tsx`, `TopBar.tsx` | Navigation driven by permissions; show the user's level and roles |
| `src/hooks/useOpsRoles.ts` → `+ src/hooks/usePermissions.ts` | Profile RPC |
| `src/lib/aal-guard.tsx`, `src/pages/admin/lib/admin-user.ts` | Align roles with the DB (S7) |
| `src/pages/admin/context/AdminDataContext.tsx`, `src/lib/admin-journey-actions.ts` | Tolerate scoped results. Show "No access assigned" instead of an error. |
| `src/pages/admin/dashboard/page.tsx` | Extract `WorkQueueTable`; add department cards |
| `src/pages/admin/journey/[matterId].tsx` | Internal Notes tab (`InternalNotes` component) |
| `src/pages/admin/journey/CaseAssignmentSection.tsx` | Add `intake_agent`; show the independence error messages |
| `src/pages/admin/settings/page.tsx` → `src/pages/admin/team/page.tsx` | Role management following §4.4 |
| `src/pages/admin/departments/*` (new) | Five dashboards built from `WorkQueueTable` and the queue RPCs |
| `src/lib/client-journey.ts` | Use `client_journey_stages` (and `client_missing_items` if [D] B4 requires it) |
| `src/lib/journey-status.ts`, `src/i18n/local/{en,es}/journey.ts` | No logic change in A (see §11.2 for B) |

---

## 8. Security Invariants and Test Cases

**Invariants**
- **A-I1.** Every staff read requires aal2.
- **A-I2.** Full case data is readable only by owner, ops_manager or an active assignee.
- **A-I3.** Nobody changes their own access, and only the owner grants Case Manager or ops_manager.
- **A-I4.** Clients cannot read internal notes or internal stage details through any table or API.
- **A-I5.** Journey stages are written only through `record_journey_stage`, and the gated stages are owner-only in the interim.
- **A-I6.** The QC reviewer is never the preparer.
- **A-I7.** Queue RPCs return only the minimum fields.

The tests are SQL tests in `supabase/tests/` (pgTAP, or `DO` blocks using `set local role authenticated` + `request.jwt.claims`), plus Vitest for the UI permission map. They run against staging in CI.

| ID | Test | Expected |
|---|---|---|
| T1 | A staff member grants an ops role to themselves | 42501 |
| T2 | Direct INSERT/UPDATE on `staff_ops_roles` or `staff_access` | Permission denied |
| T3 | ops_manager grants `approver` / `ops_manager`; anyone grants `owner` | Refused |
| T4 | ops_manager changes the roles of an owner or ops_manager account | Refused |
| T5 | An admin at aal1 reads any staff table | 0 rows / 42501 |
| T6 | An employee reads an unassigned case on every case table and `calendly_meeting_transcripts` | 0 rows |
| T7 | An unmapped admin reads any case data or queue | 0 rows / 42501 |
| T8 | Direct INSERT into `journey_stages` | Permission denied |
| T9a | A non-owner records Gold Review, Final Check, Portal or Wish Granted (interim) | Refused |
| T10 | An employee loses access immediately after being unassigned | 0 rows |
| T11 | Queue RPC payload keys equal the allowlist | Exact match |
| T12 | Preparer and QC reviewer are the same user (assign or submit) | Refused |
| T19 | A client selects `journey_stages`, `case_internal_notes`, `case_*` directly | Denied / 0 rows |
| T20 | `client_journey_stages` returns no `notes`, `updated_by` or internal `details` | Column allowlist |
| T21 | A `developer` account opens `/admin` or calls staff RPCs | Redirect / 42501 |
| T23 | UPDATE/DELETE on `case_ops_events`, `case_qc_reviews`, `staff_access_events`, `case_internal_notes` | 55000 |

**Regression tests**
- **R1.** Client auth and MFA, journey timeline, FW-001, missing-info submission, callbacks, booking and recording consent.
- **R2.** Shopify → matter sync.
- **R3.** The Calendly, Notetaker and `calendly-admin` edge functions.
- **R4.** Genie chat, staff messaging, escalations (for ops_manager and assigned staff).
- **R5.** Assignments, checklists, task updates, My Work, document versions and QC give the same results for owner and Tosin.
- **R6.** Intake URL set, correct and clear.
- **R8.** The existing Vitest suite, `type-check` and `lint` pass.

## 9. Scope A Phases, Sequencing, Acceptance and Estimates

The estimates assume one full-stack developer who already knows the codebase. They are based on the Phase 3 RPCs, components and `my_ops_work` being reusable as they are.

| Phase | Work | Depends on | Acceptance | Dev-days |
|---|---|---|---|---|
| **A0** Gate Zero | Inventory, both reports, staging rebuild, baseline migration, SQL test harness | none | §2 acceptance | 3–4 |
| **A1** Critical fixes | S1, S3 (interim), S4, S5 (notes table, client RPCs, client code), S7 | A0 | §3 acceptance | 5–6 |
| **A2** Access model + S2 | `staff_access` and events, helpers, the `intake_agent` role, the role-list refactor, about 17 policy rewrites, role RPC rules, applying the mapping, frontend tolerance of scoped data, `/admin/team` | A1, signed mapping report | §4 acceptance | 7–9 |
| **A3** Dashboards | Profile RPC and hook, sidebar, `WorkQueueTable`, 5 department routes, queue RPCs, Internal Notes tab, assignment and QC-independence changes | A2 | §5 acceptance | 7–9 |
| **A4** Hardening + rollout | Complete the T and R suites, staging UAT, production rollout per phase with the verify scripts, rollback drill | A1–A3 | All Scope A tests green in staging; production smoke test; owner sign-off | 4–5 |
| **Scope A total** | | | | **26–33 dev-days** + **6–8 QA/UAT days** |

**Production sequencing for Scope A:**
1. A0 reports signed off.
2. Phase 3 is hardened, and consolidated if it is absent from production (§2.2).
3. A1 is deployed.
4. **In one window:** `staff_access`, the owner bootstrap, the approved mapping and the S2 policies.
5. A3 is deployed behind `VITE_DEPT_DASHBOARDS`.

Each migration ships with verify and rollback scripts. The S1/S3/S4 rollbacks re-open vulnerabilities and are for incidents only. Append-only tables are never dropped.

---

# SCOPE B: OPERATIONAL WORKFLOW COMPLETION

## 10. Case State and Department Handoffs (B1)

### 10.1 Minimal schema [P]
- `matters.ops_state` (text, CHECK below), `matters.workflow_version` (smallint: `1` = legacy, `2` = new), `matters.ops_state_before_hold`. These change only through RPCs; [V] the column grants on `matters` stay revoked.
- `ops_state_department(state)` is an immutable SQL function. There is **no** workflow configuration table.
- `case_documents.is_required boolean not null default true` defines the "package-required documents" [D] D9.

### 10.2 States, departments, gates and client-stage mapping

| ops_state | Department | Entry gate (checked in `transition_case`) | Client stage written on entry (v2 only) |
|---|---|---|---|
| `intake` | Intake | The matter exists | none (Welcome is implied by the matter existing [V] `deriveTimeline`). Discovery and Received are still recorded manually as today. |
| `info_requested` | Intake | A reason is given | Genie Follow-Up |
| `preparation` | Preparation | A preparer is assigned | Genie Workshop (first entry only) |
| `qc` | QC | A QC reviewer is assigned, and every required document's latest version is `ready_for_qc` or `qc_passed` | none (stays at Workshop) |
| `rework` | Preparation | A QC fail or a Gold Review rejection exists (written automatically) | none |
| `gold_review` | Genie Gold Review (owner) | **At least one required document exists, and every required document's latest version is `qc_passed`** | Genie Final Check |
| `released` | Operations | **Every required document's latest version has an owner `approve` decision AND an active release record** | Genie Portal |
| `closed` | Operations | `released` | Wish Granted |
| `on_hold` | unchanged | Reason; ops_manager or owner | none |

- **No circular dependencies.** Approvals are recorded *while* the case is in `gold_review`. They are not entry conditions for `gold_review`.
- Releases are recorded while the case is in `gold_review`, after each version is approved. The move to `released` happens automatically once the last required document is released.
- **Allowed edges:**
  - forward: `intake → preparation → qc → gold_review → released → closed`;
  - `intake ⇄ info_requested`, `preparation ⇄ info_requested`;
  - `qc → rework → qc`, `gold_review → rework`;
  - `any ⇄ on_hold`.
- Returns to an earlier state require a reason.
- Overrides (ops_manager or owner) can hold, reassign or send back. They **can never move forward past a gate**.
- **Corrections:** "send back" and "rework" create a [V] `case_tasks` row (category Preparation or Intake) carrying the reason, and write an [V] `case_ops_events` `handoff` event.

### 10.3 Journey compatibility (historical records untouched)
- [V] The `journey_stages` vocabulary and CHECK, the stage order in [V] `journey-status.ts`, and all existing rows are **unchanged**.
- For v2 matters, `record_journey_stage` refuses the gated stages (Gold Review, Workshop, Final Check, Portal, Wish Granted). Those are written by `transition_case` according to the table above.
- The client stage literally named "Genie Gold Review" sits between Received and Follow-Up in the timeline. **For v2 it is not written.** [V] `deriveTimeline` shows it as `implied` once a later stage exists. [D] D2: optionally relabel that client step (i18n `journey.stage.goldReview` / `stageDesc` only) so clients are not confused with the owner's final review. Internally, the owner's Gold Review surfaces to the client as **"Genie Final Check"**.

**RPCs [P]:** `transition_case(p_matter_id, p_to_state, p_reason)`, `hold_case`, `resume_case`.

**Acceptance:**
- T30–T33 pass.
- A v2 matter moves through all states in staging, and its client timeline reads correctly.
- v1 matters behave exactly as they do after Scope A.

## 11. QC, Rework and Genie Gold Review (Final Approval) (B2)

### 11.1 The single approval model [P]
`case_final_approvals` has the columns `id`, `matter_id`, `document_id`, `document_version_id` (**unique**), `version_sha256`, `decision` (`approve` / `reject`), `reason` (required on reject), `approver_id`, `decided_at`.
- It is append-only (update/delete trigger).
- An insert trigger requires the approver to be an active `owner` in `staff_access`. This also applies to service-role inserts.

### 11.2 `submit_gold_review(p_version_id, p_decision, p_reason)`
This RPC runs as one transaction. It locks the matter row, then the `case_documents` row, then the version row (FOR UPDATE), the same order as [V] `submit_qc_review`. It then checks:
1. `is_owner()` with aal2, **and** the MFA verification is less than 10 minutes old (`auth.jwt() -> 'amr'` timestamp) [RV] [D] D6.
2. `ops_state = 'gold_review'`.
3. The version is the latest for its document, not superseded, `qc_passed`, and has a server-computed `sha256` (Scope B3). A version without `storage_path` cannot be approved.
4. The owner is neither the version's `prepared_by` nor its QC reviewer.
5. No decision exists yet for this version (unique).

On success it inserts the decision (`version_sha256` is copied from the version row; **it is never taken from the client**) and sets the version status to `approved` or `approval_rejected`. A rejection moves the case to `rework`, creates a rework task, and writes events.

### 11.3 Rework and invalidation
- [V] `add_document_version` already supersedes earlier versions. Because approvals and releases are keyed to the version id, a new version **automatically invalidates** any approval of an earlier version.
- [P] `add_document_version` refuses to supersede a version that has an active release unless the owner first calls `revoke_release` (reason required). This prevents silent changes to delivered documents.
- [P] If a version is superseded while the case is in `gold_review`, the case returns to `qc` in the same transaction.
- [P] A QC fail auto-creates a rework task and moves the case to `rework`. A `rework_count` is derived and shown in the Operations dashboard. [D] D8: an escalation threshold, displayed only (no notification engine).

**Version status CHECK:** add `pending_upload`, `approved`, `approval_rejected`.

**Acceptance:**
- T34–T40 pass.
- The owner approves or rejects from `/admin/departments/gold-review`, which shows the version preview, QC record, hash and internal notes.

## 12. Secure Document Storage and Delivery (B3)

1. **Bucket.** `case-documents` is private, with a file size limit and a MIME allowlist (PDF, DOCX [D] D10). The object path is `{matter_id}/{document_id}/{version_id}/{filename}`.
2. **Upload.**
   - (a) [P] `begin_version_upload(p_document_id, p_filename)` (assigned preparer or ops_manager) creates the version row in `pending_upload` and returns its path.
   - (b) [P] `storage.objects` INSERT policy: the path's `version_id` must be `pending_upload`, and `prepared_by = auth.uid()`.
   - (c) **There are no UPDATE or DELETE policies for any API role**, and upsert is disabled. Stored objects are therefore immutable.
3. **Trusted hashing.**
   - [P] The edge function `finalize-version-upload` verifies the staff JWT, aal2, and that the caller is the preparer.
   - Using the service role, it downloads the object and computes SHA-256 and size on the server.
   - It then calls `internal_finalize_version(version_id, sha256, size, mime)`, which only `service_role` can execute.
   - That function sets the storage fields exactly once (null → value), and moves `pending_upload → draft`.
   - [V] The immutability trigger is extended so these fields can never change after that.
4. **Release.**
   - [P] `client_document_releases` columns: `id`, `matter_id`, `document_version_id`, `approval_id`, `version_sha256`, `released_by`, `released_at`, `revoked_at`, `revoked_by`, `revoke_reason`.
   - A unique partial index allows one active release per document.
   - Only the revoke columns can change (enforced by a trigger).
   - `release_document_version(p_version_id)` (owner or ops_manager [D] D5) runs in one transaction with the same lock order. It requires an `approve` row for **that exact version** whose `version_sha256` equals the version's stored hash, `ops_state = 'gold_review'`, and the version not superseded.
   - It then inserts the release. Once the last required document is released, it calls `transition_case(… 'released')` in the same transaction.
   - `revoke_release` is owner-only, and needs a reason.
5. **Client delivery.**
   - [P] The edge function `client-document-download` verifies the client JWT (aal2 when client MFA is required [V] `aal-guard.tsx`).
   - It checks matter ownership, an **active, unrevoked release**, and that the stored hash equals the release hash.
   - It returns a signed URL that expires after 60 seconds, and logs the download to `case_ops_events`.
   - **Clients have no `storage.objects` policy at all.**
   - [P] `client_released_documents(p_matter_id)` lists the released documents. [V] `pages/client/documents/page.tsx` switches to it. The legacy `documents` list is still shown for v1 matters.
6. **Staff preview.** A staff signed URL is issued only when `can_access_matter` holds.

**Acceptance:**
- T41–T48 pass.
- An end-to-end upload → QC → approve → release → client download works in staging.
- An overwrite attempt fails.
- A tampered hash blocks release.

## 13. Legacy Case Compatibility (B4)

1. All existing matters get `workflow_version = 1` and `ops_state = null`. They are unchanged after Scope A, including the interim owner-only gated stages.
2. A report maps each in-progress v1 matter's latest stage to a proposed `ops_state`:

   | Latest stage | Proposed state |
   |---|---|
   | ≤ Received | `intake` |
   | Gold Review / Follow-Up | `intake` or `info_requested` |
   | Workshop | `preparation` |
   | Final Check | `qc` |

3. `adopt_legacy_case(p_matter_id, p_state)` (ops_manager or owner; bulk after the owner reviews the report [D] D11) sets `workflow_version = 2` and **writes no journey rows**. Adoption may not target `gold_review` or later. Those states must be reached through the gates.
4. v1 matters already at Portal or Wish Granted stay v1 and read-only for delivery purposes. Their past Clio-based deliveries are not re-created as releases.
5. [P] `sync_make_order_to_matter` sets `workflow_version = 2` and `ops_state = 'intake'` on new matters, behind a database feature flag (`app_settings.dept_workflow_v2`), so the switch is controlled.

**Acceptance:**
- T49–T50 pass.
- Every v1 timeline renders the same before and after (R7).

## 14. Scope B Validation, Tests, Phases and Estimates

**Additional invariants**
- **B-I1.** The owner is the only approver, and the check is enforced by a trigger.
- **B-I2.** An approval binds an exact version id and a server-computed hash.
- **B-I3.** A release needs a matching approval. Delivery needs an active release.
- **B-I4.** Stored objects are immutable, and a released version cannot be superseded without an explicit revoke.
- **B-I5.** State changes go only through `transition_case`. No override passes a gate.
- **B-I6.** Version, approval and release operations are serialized by the matter → document → version row locks.

| ID | Test | Expected |
|---|---|---|
| T30 | `transition_case` to `gold_review` while a required document is not `qc_passed` | Refused |
| T31 | A required document with no versions | Gold Review is blocked |
| T32 | An override tries to move forward | Refused; holds and send-backs are logged with a reason |
| T33 | `record_journey_stage` writes a gated stage on a v2 matter | Refused |
| T34 | A non-owner, an owner at aal1, or an owner with stale MFA submits Gold Review | Refused |
| T35 | The owner approves a version they prepared or QC'd | Refused |
| T36 | A service-role insert with a non-owner approver | Trigger rejects it |
| T37 | Approving a superseded, non-`qc_passed` or link-only version | Refused |
| T38 | A second decision on the same version | Unique violation |
| T39 | A new version after approval: the old approval does not apply, and the case returns to `qc` | Verified |
| T40 | Superseding a released version without a revoke | Refused |
| T41 | A storage UPDATE/DELETE/upsert by any API role | Denied |
| T42 | An upload to a path whose version is not `pending_upload`, or which belongs to another preparer | Denied |
| T43 | Calling `internal_finalize_version` as `authenticated` | Denied |
| T44 | Release with no approval, a reject decision, or a hash mismatch | Refused |
| T45 | Concurrent approve and new-version calls | One wins; final state consistent |
| T46 | A client downloads an unreleased, revoked or other client's document | 403 |
| T47 | A client reads `storage.objects` directly | Denied |
| T48 | The signed URL expires after 60 seconds | Verified |
| T49 | Adoption targeting `gold_review` or later | Refused |
| T50 | Adoption writes no `journey_stages` rows | Verified |

| Phase | Work | Depends on | Acceptance | Dev-days |
|---|---|---|---|---|
| **B1** State and handoffs | `matters` columns, `transition_case`/hold/resume, gated `record_journey_stage` for v2, correction tasks, handoff panel UI, state banner | Scope A | §10 acceptance | 5–6 |
| **B2** Gold Review approval | `case_final_approvals` + triggers, `submit_gold_review`, the rework and invalidation rules, `is_required`, the Gold Review dashboard actions, the approval UI with preview | B1 (B3 for hashes) | §11 acceptance | 5–6 |
| **B3** Storage and delivery | Bucket and policies, `begin_version_upload`, the `finalize-version-upload` edge function, the immutability trigger extension, releases and revoke, `client-document-download`, `client_released_documents`, uploader UI, client documents page | B1; B2 in parallel | §12 acceptance | 7–8 |
| **B4** Legacy compatibility | Mapping report, `adopt_legacy_case` (single and bulk), feature flag on the order sync | B1 | §13 acceptance | 3–4 |
| **B5** End-to-end validation + rollout | Full T and R suites, end-to-end scripts for each package tier, staging UAT, production rollout and rollback drill | B1–B4 | All tests green; owner and Tosin UAT sign-off | 3–4 |
| **Scope B total** | | | | **23–28 dev-days** + **5–7 QA/UAT days** |

**Production sequencing for Scope B:**
1. B1 (with v2 switched off).
2. B3 storage infrastructure.
3. B2.
4. B4 adoption tooling.
5. Turn on the v2 flag for new matters.
6. Adopt the in-progress legacy matters after the owner reviews the report.

---

## 15. Future Compatibility (out of scope, no work planned)
- [V] `case_ops_events` (append-only) and [V] `calendly_meeting_transcripts.matter_id` are the integration points.
- Later Twilio, Deepgram or Claude services would be service-role edge functions that only write events, transcripts or `pending_upload` drafts.
- B-I1 and the trigger in §11.1 guarantee that no automation can approve or release.

## 16. Remaining Blockers and Client Decisions

**Blockers**

| # | Item | Blocks |
|---|---|---|
| B1 | The Gate Zero results (Phase 3 state, policies, grants, storage, notifications, deployed functions) | Everything |
| B2 | The owner-approved Staff Mapping Report (owner account, Tosin, each employee's roles) | A2 |
| B3 | Where package-required documents come from: set manually per case (`is_required`), or a package → forms mapping (none exists in the DB today [V]) | B2 gate |
| B4 | Is `missing_information.notes` client-facing or internal? | A1 (S5 scope) |

**Decisions (default in brackets)**

| # | Question |
|---|---|
| D1 | Can staff self-claim cases from department queues? [No; assignment by ops_manager or Case Manager] |
| D2 | Relabel the client timeline step "Genie Gold Review" (display only)? [Yes, after client copy approval] |
| D3 | Is Tosin also an operational Case Manager (`approver` ops role)? [Yes] |
| D4 | May Tosin or the owner prepare documents? [Yes, but never QC or approve their own] |
| D5 | Who releases after owner approval? [Owner or ops_manager] |
| D6 | Is a fresh MFA check required for each approval session (10 minutes)? [Yes] |
| D7 | May intake queue rows show the callback phone number before assignment? [Yes, callbacks only] |
| D8 | Rework escalation threshold (display only)? [3 failed QC reviews] |
| D9 | Are documents required by default when added? [Yes; ops_manager may mark one optional, logged] |
| D10 | Allowed delivery file types? [PDF only for client delivery; DOCX internal] |
| D11 | Adopt legacy matters in bulk or case by case? [Bulk after the owner reviews the report] |

---

## 17. Changes from the Previous Plan

| Area | Previous plan | Revision 2 |
|---|---|---|
| Gold Review | A separate pre-preparation Gold Review (`case_gold_reviews`) **plus** a separate owner approval | **One model:** Gold Review **is** the owner's final approval after QC (`case_final_approvals`). `case_gold_reviews` is removed. |
| Journey mapping | Gold Review state wrote the client stage "Genie Gold Review" | v2 does not write that stage (it shows as implied). The owner review surfaces as "Genie Final Check". All historical rows and the stage vocabulary are untouched. |
| Staff bootstrap | All existing admins became `ops_manager` | A Staff Mapping Report is approved by the owner. Least privilege. **Unmapped accounts are restricted.** |
| Case access | Department membership granted access to all cases in that department | **Assignment only** (plus owner and ops_manager). Queues expose minimum fields through definer RPCs. |
| Departments | A new `staff_departments` table | Derived from the existing `staff_ops_roles` (plus a new `intake_agent`). No table. |
| Role management | ops_manager could grant any employee role | ops_manager grants only intake, preparer and QC roles, to others. Only the owner grants Case Manager or ops_manager. Nobody grants owner. |
| Internal notes | Partly frontend column selection | DB/API enforcement: `case_internal_notes` without a client policy; client SELECT on `journey_stages` removed in favor of a whitelisted RPC |
| Gates | `final_approval` entry needed approval evidence (circular) | Linear gates: all required documents `qc_passed` → `gold_review`; approvals and releases happen inside `gold_review`; all required documents approved and released → `released` |
| Hashing / storage | Hash supplied with the upload | A server-side hash in an edge function; insert-only immutable objects; fields set once; released versions protected from silent supersede |
| Phase 3 migrations | Apply as-is if absent | **Do not deploy the vulnerable originals.** Consolidate and harden them in staging first. |
| Workflow engine | `case_state_map` table, `current_department` column, `ready_for_release` state | A fixed state CHECK plus an immutable function; fewer states; no configuration table |
| Notifications / analytics | Optional in-app notifications and workload analytics | Deferred. Only counts from `my_ops_work` are shown. |
| Structure / estimate | One plan, 46–57 dev-days | **Scope A: 26–33 dev-days** + 6–8 QA. **Scope B: 23–28 dev-days** + 5–7 QA. The security and testing work is kept in full. The savings from removing the duplicate Gold Review, the department table and the workflow configuration are offset by staff mapping, server-side hashing and transaction-safety work. |

*[V] items cite files at commit `c205d94`. Every [P] item is unimplemented. Live-system facts are established only by Gate Zero.*
