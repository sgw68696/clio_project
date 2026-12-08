# Staging rollout: department dashboards MVP

Target: **staging only**. Production comes later, as a separate decision once every staging check below has passed.

> ⚠️ This repo's linked Supabase project (`supabase/.temp`) is named "Legal Document Genie (via Readdy)" and may be **production**. Never run `supabase db push` or `supabase functions deploy` without an explicit target. `scripts/staging-rollout.sh` refuses to run against the linked project.

## What gets deployed

| Piece | Files |
|---|---|
| Migration 1: security, roles, case scoping | `supabase/migrations/20261207120000_dept_security_and_roles.sql` |
| Migration 2: workflow, Gold Review, storage, release | `supabase/migrations/20261207130000_dept_workflow_approval_release.sql` |
| Phase 3 migrations, if staging lacks them | `supabase/migrations/20261204*.sql` (hardened by migration 1) |
| Edge functions | `finalize-version-upload`, `client-document-download` |
| Frontend | staging build of `src/` |
| Manual scripts | `supabase/manual/20261207110000_gate_zero_check.sql`, `…120001_staff_mapping_report.sql`, `…120003_bootstrap_owner.sql`, `…130001_verify_dept_dashboards.sql`, `…130002_rollback_dept_dashboards.sql` |
| Read-only audit queries | `supabase/manual/20261208120000_staff_access_audit.sql` (works today, before deployment), `supabase/manual/20261208120001_dept_tables_inspect.sql` (after deployment) |
| SQL test suite | `supabase/tests/department_workflow_test.sql` (one transaction, rolled back) |

## Prerequisites (owner / admin)

- [ ] A **separate staging Supabase project** exists, with its project ref and database connection string. If staging doesn't exist yet, create it and load the production schema (not data) before you start.
- [ ] Staging has the Supabase **TOTP MFA** factor enabled.
- [ ] Staging edge-function secrets set: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (Supabase normally sets these automatically).
- [ ] The staging frontend build points at staging: `VITE_PUBLIC_SUPABASE_URL`, `VITE_PUBLIC_SUPABASE_ANON_KEY` and **`VITE_MFA_ENABLED=true`**. Without MFA, staff see no data after migration 1.
- [ ] Node 22+ (`nvm use 22`), Supabase CLI 2.120+, `psql`, `deno`.
- [ ] Six staging test accounts, each with `app_metadata.role = admin` and TOTP enrolled: Owner, Ops Manager, Intake, Preparer, QC, Case Manager. Also one client account with a matter.

```bash
export STAGING_PROJECT_REF='<staging-ref>'
```

```bash
export STAGING_DB_URL='postgresql://postgres:<password>@db.<staging-ref>.supabase.co:5432/postgres'
```

Keep the password out of shell history. You can use `read -s` or a `.env.staging` file that is never committed.

## Read-only SQL you can run any time

| File | When | Shows |
|---|---|---|
| `supabase/manual/20261208120000_staff_access_audit.sql` | Now, on production or staging | Admin accounts, login role, MFA status, department roles, whether the self-grant hole (S1) is live, and whether the department migration is deployed |
| `supabase/manual/20261207110000_gate_zero_check.sql` | Before the migrations | Migration history, objects present, blockers |
| `supabase/manual/20261208120001_dept_tables_inspect.sql` | After the migrations | Owner and Tosin, roles per person, unmapped admins, role history, cases per stage, documents, stuck uploads, Gold Review decisions, releases, note counts, integrity checks |

The SQL editor shows only the last result, so run one numbered query at a time. With `psql`, all results print. Results contain staff emails, so don't commit or share them.

## Steps

### 1. Local preflight

```bash
scripts/staging-rollout.sh preflight
```

Runs type-check, 95 unit tests, the build, and the edge-function tests and type-check. **Go if:** it ends with `✔ preflight passed`.

### 2. Gate Zero (read-only)

```bash
scripts/staging-rollout.sh gate-zero
```

| Section 4 result | Action |
|---|---|
| 0 rows | Go |
| "History claims 20261204* applied but objects missing" | Stop. Reconcile staging to the repo first. |
| "Objects exist but history does not record 20261204*" | Run `supabase migration repair --db-url "$STAGING_DB_URL" --status applied 20261204120000 20261204130000 20261204135000 20261204140000 20261204150000 20261204160000`, then run Gate Zero again. |
| "Unexpected constraint name …" | Stop. Staging has drifted, and migration 1 would fail safely (it rolls back). Rename the constraint or adapt the migration. |
| "staff_access already exists" | Already applied. Skip to step 6. |

Save the output and attach it to the rollout ticket.

### 3. Staff mapping report (read-only)

```bash
scripts/staging-rollout.sh mapping
```

This writes `staff-mapping-report-<ref>.csv`, which contains staff emails, so don't commit it. The **Owner** fills in `owner_decision_access_level` and `owner_decision_department_roles` for each account and signs off. Accounts left blank keep their login but see no case data.

### 4. Apply migrations

```bash
scripts/staging-rollout.sh apply
```

This shows a dry run, asks you to type the staging ref, then runs `supabase db push --db-url …`. If staging lacks Phase 3, the push applies `20261204*` and then the hardening migrations straight after. `checkout_step3_consent.sql` has no timestamp, so the CLI skips it. That's expected, and migration 1 handles both cases.

**From this moment every admin on staging sees no case data until step 5.** That's by design.

### 5. Bootstrap the Owner, then map staff

1. Edit `v_email` in `supabase/manual/20261207120003_bootstrap_owner.sql` to the Owner's staging email from the signed report. Don't commit that edit.
2. Run the script with `psql "$STAGING_DB_URL" -f supabase/manual/20261207120003_bootstrap_owner.sql`. It refuses to run a second time.
3. The Owner signs in to staging admin with MFA and opens **Settings**:
   - In **Operations Manager access**, grant Tosin's account.
   - In **Staff Roles**, grant each department role from the signed report. Only the Owner can grant Case Manager.
4. Apply only the signed rows. Don't touch anyone left unmapped.

**Test logins, one per dashboard (staging only).** Create the five users in Authentication → Users with "Auto Confirm User" ticked, choosing the passwords yourself. Then run `supabase/manual/20261208130000_dept_test_accounts.sql` one step at a time. Step 2 refuses to run until you set `c_confirm` to `STAGING`, and it never changes an existing Owner or Tosin's access.

| Department | Login e-mail | Lands on |
|---|---|---|
| Operations | `operations@dept.ldg.test` | `/admin/departments/operations` (full oversight) |
| Intake & Call Center | `intake@dept.ldg.test` | `/admin/departments/intake` |
| Document Preparation | `preparation@dept.ldg.test` | `/admin/departments/preparation` |
| Quality Control | `qc@dept.ldg.test` | `/admin/departments/qc` |
| Genie Gold Review | `goldreview@dept.ldg.test` (the existing Owner, if there is one) | `/admin/departments/gold_review` |

Every user signs in at `/admin/login` and enrols TOTP on the first login. Department staff see only their department, the cases assigned to them, and Settings. Any other admin URL sends them back to their dashboard.

### 6. Verify (read-only)

```bash
scripts/staging-rollout.sh verify
```

**Go if:** all 14 rows show `ok = t`.

Then run the inspection queries in `supabase/manual/20261208120001_dept_tables_inspect.sql`. Check the Owner and Tosin rows (queries 1 and 2), the unmapped admins (query 3), and that every integrity check in query 12 is 0.

### 7. SQL test suite

```bash
scripts/staging-rollout.sh test
```

**Go if:** the last line is `ALL DEPARTMENT WORKFLOW TESTS PASSED`. The suite runs in one transaction and rolls back, so it leaves nothing behind. It creates throwaway `*@test.invalid` users only inside that transaction.

### 8. Deploy edge functions

```bash
scripts/staging-rollout.sh functions
```

JWT verification stays on, which is the default because `config.toml` has no override for these two functions.

### 9. Deploy the staging frontend

Build with the staging env vars from Prerequisites and deploy to the staging host.

### 10. Manual smoke test (staging UI)

Use the staging test accounts, each signed in with MFA. Tick each row only once you've seen it work.

**Access and security**

- [ ] An unmapped admin signs in and sees no cases on the Dashboard, Clients or Journey pages, and no Departments menu.
- [ ] The Preparer with no assignment sees no cases. After the Ops Manager assigns them to a case, they see only that case.
- [ ] The Ops Manager can't grant Case Manager, and can't grant a role to themselves. The error message explains why.
- [ ] The Case Manager can't see the Operations or Gold Review dashboards.
- [ ] The client opens My Journey and the timeline still renders, with no staff notes visible.

**Workflow, on one test case**

- [ ] The Ops Manager clicks **Start department workflow** on the case and assigns Intake, Preparer, QC and Case Manager. Assigning the QC person as Preparer is refused.
- [ ] Intake: **Hand to Preparation**. The case moves to the Preparation dashboard, and the client's journey shows "Workshop".
- [ ] Preparer: add a document and upload a PDF. It shows "SHA-256 …" within seconds; if it's stuck on "Verifying upload…", check the `finalize-version-upload` logs. Then **Ready for QC** and **Send to QC**.
- [ ] Upload a `.txt` renamed to `.pdf`. Verification must fail with `file_type_mismatch`, and the version stays unverified.
- [ ] QC: fail the version with issues, then **Return for correction** (a note is required). The Preparer uploads v2 and sends it to QC again. QC passes it and clicks **Send to Genie Gold Review**. The client journey shows "Final Check".
- [ ] The Ops Manager and Case Manager see no Approve or Release buttons.
- [ ] Owner: **View** opens the file through a link that expires after 60 seconds. **Approve** the document, then **Release to client**.
- [ ] Owner with a stale session: sign in more than 10 minutes ago and approve something. It must ask you to re-verify your authenticator code.
- [ ] Client: Documents shows "Your completed documents" and **Download** works. Copy the signed link and confirm it stops working after about 60 seconds. Repeat in **Spanish**.
- [ ] A second client account sees nothing, and calling `client-document-download` with the first client's release id returns 404.
- [ ] Owner: **Revoke** the release. The client loses the download and the case returns to Gold Review. Release it again, then the Ops Manager clicks **Mark completed**. The client journey shows "Wish Granted".

**Regression**

- [ ] Shopify test order creates a matter, which stays a legacy case.
- [ ] A Calendly booking and webhook appear for the Owner and Ops Manager.
- [ ] The Personal Genie chatbot replies to the client.
- [ ] Client sign-in, MFA, missing-information submit and the "Team note" display all still work.
- [ ] On a legacy case, the Journey Workbench records normal stages. Only the Owner can record Portal or Wish Granted.

## Go / no-go for production

Go only when **all** of these are true:
- Steps 1–8 are green.
- Every smoke-test box is ticked.
- The Owner has signed the mapping report.
- Gate Zero has been re-run against **production** (read-only) with 0 blockers.
- Production is planned as its own window, because every unmapped admin loses case access the moment migration 1 lands.

## Rollback (staging)

1. Migration 2 only:
   - Run `psql "$STAGING_DB_URL" -f supabase/manual/20261207130002_rollback_dept_dashboards.sql`.
   - Then run `supabase migration repair --db-url "$STAGING_DB_URL" --status reverted 20261207130000`.
   - Department-workflow cases fall back to legacy cases. Uploaded files stay in the bucket.
2. Migration 1 has **no scripted rollback**. Reverting it would reopen privilege escalation, MFA bypass, unscoped case access and client note exposure (S1–S5). If staff are locked out, fix it forward by bootstrapping the Owner and mapping staff (step 5).
3. Edge functions: run `supabase functions delete <name> --project-ref "$STAGING_PROJECT_REF"`.
4. Frontend: redeploy the previous staging build. The old UI keeps working against the hardened database, and staff see only what their access allows.

## Known gaps to watch on staging

- The edge functions and UI were never run against a real Supabase before this rollout. Steps 8–10 are their first real test.
- There's no source for which documents each package requires. For now, set the "Required" checkbox by hand on each case.
- The UI login guard still accepts an `app_metadata.role` of `staff` (S7). The database requires `admin`, so such accounts just see nothing.
- Lint fails on 4 existing warnings in files this change doesn't touch.
