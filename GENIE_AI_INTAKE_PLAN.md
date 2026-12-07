# Genie AI Intake and Document Engine — Implementation Plan

**Date:** 2026-10-31  
**Scope:** Plan only. No application changes, SQL execution, migrations, deployment, or live Supabase access are part of this document.

## Planning guardrails

- Keep the existing client portal, employee/admin screens, Journey Workbench, Supabase, Shopify purchase flow, and chatbot. Extend their existing routes and components rather than rebuilding them.
- Treat the matter's versioned intake as the only source of truth for document generation. Do not use a model response or a generated PDF as the source of truth.
- The validator determines missing information. Claude may phrase questions and identify possible inconsistencies; it must not decide legal remedies, infer facts, or replace a complete intake.
- Do not silently overwrite verified answers or approved/signed/filed documents. Regeneration replaces only the previous unapproved draft for that matter and form.
- All SQL below is proposed text for owner review and manual application only. Confirm the live database schema, functions, grants, RLS, and storage before adapting or running it.
- The workflow prepares documents; it does not provide legal advice or represent that a package is legally sufficient or electronically filed.

## Immediate security priority

Before adding more forms or enabling intake-based generation, contain and replace the existing `generate-document` request contract. The checked-in function accepts an arbitrary `client_id` and client-supplied `intake`, then writes with the service role without proving that the caller may generate for that matter. This can create cross-matter document metadata and storage objects. Confirm whether the endpoint is deployed and who calls it; if deployed, disable the unsafe contract or restrict it to an MFA employee while the replacement is built. The replacement accepts only `matter_id`, immutable `intake_version_id`, `form_code`, and an idempotency key; it loads the snapshot server-side and authorizes the employee against the live matter before any service-role read/write. Do this as the first security remediation after verifying callers, not as ordinary Phase 5 form expansion. Do not silently leave a browser/client flow depending on the old contract; coordinate the cutover and explicit error response.

## Verified repo findings and limitations

The target inspected was `C:\Users\SGW\source\Clio\clio_project`.

| Area | Verified finding | Planning consequence |
|---|---|---|
| Client portal and journey | Existing client pages include `src/pages/client/dashboard/page.tsx`, `src/pages/client/documents/page.tsx`, `src/pages/client/genie/page.tsx`, and `src/pages/client/journey/page.tsx`. `src/hooks/useClientJourney.ts` and `src/lib/client-journey.ts` consume existing matter, document, missing-information, and Genie data. | Keep these surfaces and add intake views/actions in the existing client layout. |
| Questionnaire | `matters.intake_url` is used as a Clio Draft link; `src/lib/intake-url.ts` validates it. The client dashboard currently links out rather than rendering a first-party intake. | Replace the link in a feature-flagged sequence; retain the external link as fallback until the new questionnaire passes acceptance tests. |
| Journey Workbench | `src/pages/admin/journey/page.tsx` is an existing matter list/action workbench. `journey_stages` is the append-only stage log used by `src/lib/journey-status.ts`; `consumer_status` is a derived/client-facing summary. | Extend the workbench with intake/document indicators. Do not repurpose either stage source or summary as an intake store. |
| Existing missing-info workflow | `public.missing_information` is present in `Updated_Workflow/ALL_TABLE.sql`; it holds employee requests and client responses. The client documents page reads and submits these requests. | Reuse it for explicit employee follow-up requests. Compute schema-required `missing[]` from the validator; do not create a second competing missing-item queue. Add nullable linkage columns only if needed. |
| Existing document workflow | `public.documents` is a matter-level checklist (`name`, `status`, timestamps); `src/lib/client-journey.ts` reads it. It has no intake-version or immutable PDF-path model. | Keep it as the journey/checklist summary. Store generated artifacts and their revisions separately. |
| Genie conversations | `genie_conversations` and `genie_messages` exist, including optional `matter_id`, title, language, and role/content. `src/pages/client/genie/page.tsx` uses the Personal Genie service. | Reuse the chat UI/conversation history where appropriate; add an explicit intake mode and matter association without changing general case-status chat behavior. |
| Current AI provider | `supabase/functions/personal-genie/index.ts` calls Gemini using Edge Function secrets; it is not a Claude integration. | Add a separate, purpose-limited Claude-backed intake capability first. Do not silently switch existing chat tasks or public chatbot behavior. |
| Employee role / MFA | `src/pages/admin/lib/admin-user.ts` understands `admin` and `staff`, but the SQL snapshot's `is_staff_or_admin()` currently checks only `role = 'admin'`; `is_staff_mfa()` adds `aal2`. The `public.staff` table is a concierge directory and has no `auth.users` foreign key. | Do not assume the UI role label grants database access. Add a controlled auth-linked employee access record and MFA-aware RLS before onboarding employees. Keep admin-only actions distinct. |
| Journey and RLS references | `Updated_Workflow/ALL_TABLE.sql`, `Updated_Workflow/RLS_POLICIES_SNAPSHOT.sql`, `Updated_Workflow/PRIVILEGES_SNAPSHOT.sql`, and `Updated_Workflow/TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql` are useful schema/policy snapshots, not the only proof of the deployed state. | Compare snapshots with the live schema/policies before any migration; the plan is not a substitute for that owner-run verification. |
| Current migration history | `supabase/migrations/` contains one checked-in migration, `20261028100000_derive_matter_service_tier.sql`. | Add only new, ordered migrations. Do not edit historical migrations. |
| PDF Edge Function | `supabase/functions/generate-document/index.ts` currently registers only FL-100 and imports `forms/fl100-core.js`. It authenticates a JWT, accepts `client_id` and a request-body intake, uses service-role storage/DB access, writes PDFs, and inserts into `client_documents`; the handler does not verify that the caller is authorized for the requested client/matter. | Treat as an immediate security remediation before expanding forms. Verify deployment/callers; disable or restrict the unsafe contract; replace it with MFA-employee authorization and server-side loading by matter + immutable intake-version ID. |
| Generated-document schema mismatch | The target repo's `Updated_Workflow/ALL_TABLE.sql` shows `documents`, not `client_documents`. The local `Genie 2.0 JS/001_client_documents.sql` outside the target repo is a proposal with a TODO client foreign key. The Edge Function's expected table therefore is not confirmed by the checked-in schema snapshots. | Inspect the live schema and deployment before creating or altering document tables. Reconcile any live `client_documents` data; do not create parallel tables blindly. |
| Eight-form assets | In the **separate current workspace** `C:\Users\SGW\Desktop\notepad files\Genie 2.0 Doc Generation`, I verified `Genie 2.0 JS/Mapping-logic/fill-form.js`, mapper modules and registry for FL-100/110/115/120/140/142/150/180, `generate-all-local.mjs`, `sample_intake.json`, templates, and `Divorce_Forms_Field/*_fields.json`. These assets are **not present under the target Clio repo**: its `Genie 2.0/` and `Intake_Form_Mapping/` contain planning/mapping documents, and its generation function has only FL-100. | Phase 0 must explicitly review and promote the separately located assets into the target repo (or designate another controlled source) before production implementation. Do not assume they are already deployed or production-ready. |
| Mapping behavior | The separate workspace's README describes pure intake-to-field mappers, the shared pdf-lib filler, editable and flattened outputs, attachment pages, and catalogue-based field sizes. Its sample intake marks itself fictional. `generate-all-local.mjs` accepts form overrides, but its local JSON behavior is not a persistent, audited per-matter override service. | Reuse after review and adaptation to the canonical schema; never treat demo PDFs as filing-ready. Promote only approved templates and mappings. |
| Shopify | The repo includes Shopify product/purchase code, including `src/lib/genie-checkout.ts` and `supabase/functions/shopify-store-products/`. | Keep purchase and matter creation. Confirm how product/variant metadata maps to the new service-tier labels. |
| Tier naming discrepancy | The requested business model and `Genie 2.0/FinalWorkflow2.0.md` specify Essential ($999), Plus ($1,499), Signature ($1,999). Existing database migration data still uses legacy labels. | Application display uses Essential/Plus/Signature and normalizes legacy Basic/Standard → Essential, Mid-Tier → Plus, Concierge → Signature. `Essential` remains ambiguous for historical rows; the owner will update the SQL trigger/backfill using Shopify product/service-name evidence. Store capture channel separately. |
| Configuration and tests | The target has a Vite/React/Vitest package and a single local FL-100 generator test under `supabase/functions/generate-document/test/`. No `supabase/config.toml` was found in the target tree. | Confirm deployment configuration, Edge Function JWT settings, and test environment. Add targeted tests alongside each implementation phase. |

### Could not verify

- The live Supabase project/plan, deployed schema, production RLS/policies/triggers, Edge Function configuration, active storage buckets, secrets, queue extension availability, usage limits, or data retention settings.
- **Owner-confirmed:** `matters.client_id` is the client's real `auth.users.id`, so owner-read predicates remain `m.client_id = auth.uid()`. Still verify the corresponding policies in staging before rollout.
- Whether `client_documents` exists in the deployed database, whether the function is deployed, or whether the SQL snapshots match production.
- The live Shopify product handles/variant IDs, historical service-name values that should backfill to each now-confirmed tier, matter-type selection rules, and which of the eight forms belong in each purchased package.
- Anthropic account eligibility, negotiated pricing, commercial terms, ZDR approval, and the retention configuration of the account.
- Legal sufficiency, current California Judicial Council form instructions, court-specific requirements, filing/signature rules, retention obligations, or the client's approved employee verification policy.

## 1. Canonical intake JSON Schema design

Use a versioned JSON Schema (Draft 2020-12 or an equivalent validator) for the **values** and a separate `field_meta` map for provenance/verification. Define schema/UI metadata together in a version-controlled registry: canonical path, stable key, label, section, help text, input type, visibility/conditional rule, validator, question-catalogue key, and applicable form codes. The human-facing label must be reviewed; PDF tooltips are not automatically client-facing instructions.

Proposed outline (illustrative, not a full schema):

```text
Intake
  schema_version
  matter_id
  service_tier                 # confirmed product tier, not capture method
  capture_channel              # questionnaire | ai_chat | concierge_call
  selected_forms[]             # employee/client-selected package; never chosen by Claude
  case
    county, case_number, amended
  court                         # known clerk/court facts only; court-only fields stay blank
  parties
    petitioner { stable party id, name, contact, residence, ... }
    respondent { stable party id, name, contact, residence, ... }
  relationship
    type, relief_type, client_reported grounds/choices
  dates                         # marriage or partnership registration; separation
  residency
  children[]                    # each has immutable UUID id, name, birthdate, ...
  custody_support               # reserved now; only collect client-provided facts/choices
  property_assets[]             # immutable UUID id, owner, description, dates, amounts
  debts[]                       # immutable UUID id, owner, description, amount
  income_expense                # per party; income, deductions, expenses, debts
  service                        # service event/server facts, only when applicable
  response                       # respondent-specific values; never copy petitioner choices
  disclosure                     # party/type/schedules/material facts
  judgment                       # future-stage/human-confirmed values; no court decisions inferred
  safe_contact                   # permitted channels/times and do-not-contact constraints
  field_meta[path]
    status: unverified | verified | needs_follow_up
    source: form | ai_chat | concierge | employee_edit
    source_quote, confidence: low | medium | high
    actor_id, source_message_id, captured_at, verified_by, verified_at
```

`field_meta` is metadata, not an alternate value store. Values remain in the canonical intake. For client-entered values, record `source=form` (questionnaire). For a Signature concierge entering answers, record `source=concierge`; the optional AI assist requires documented client consent and the employee must verify the result. Store only a short source quote needed for audit/review, not duplicated full conversations. The Claude API never supplies authoritative actor, source, matter, verification status, or schema version; the server sets these.

Array references in patches use stable IDs, e.g. `children[id=2b...].birthdate`, never array indexes or display names. Generate IDs on the server when an item is created; reject a patch for an unknown ID. Reordering an array must not change its identities.

### Required/conditional rules for the first package

This is a **proposed operational matrix**, not a legal determination. California counsel must approve the actual required-field catalogue and each form's applicability before the validator can block generation. “Required” means required by an approved product/workflow rule for the selected form/version, not a model's opinion.

| Form | Initial validator rule set |
|---|---|
| FL-100 | Require party identities, county, relationship type, relevant marriage/registration and separation dates, and client-provided selected petition choices before marking applicable fields complete. Treat court/case number and clerk-only values as unavailable/employee/court-supplied, not invented. If minor children are reported, require stable child entries with required identifying facts and the approved custody/support question set; if none, require an explicit no-minor-children answer. |
| FL-110 | Require caption/party/court facts available from the matter and approved service-stage facts only. Leave clerk issuance/date and other court-only fields blank until supplied by the responsible employee/court. |
| FL-115 | Conditional on proof-of-service being selected and service having occurred. Require the method/date/time, served documents, server/declaration facts only when actually supplied. It is not a prerequisite to the initial petition intake. |
| FL-120 | Conditional on a respondent-response package. Require the respondent's own answers/choices; never copy the petitioner's requests as the respondent's agreement. Any legal-choice fields require human/legal review. |
| FL-140 | Conditional on the selected disclosure package. Require party/type and only the approved disclosure/schedule facts. Do not represent a generated disclosure list as proof that required documents were actually served. |
| FL-142 | Conditional on the relevant asset/debt schedule. Require stable-ID line items and values/ownership only where supplied; do not manufacture an asset, valuation, debt allocation, or total. Support continuation pages. |
| FL-150 | Conditional on the selected income/expense form. Require the approved per-party facts and mark unknown amounts as missing; do not infer amounts from documents or estimates without source/provenance and employee verification. |
| FL-180 | Conditional on judgment-stage preparation and human-confirmed case/order information. Leave judicial findings, hearing outcomes, court signatures, and other court-only decisions blank. A complete intake alone does not make this form filing-ready. |

The `missing[]` response is deterministic: `{path, form_codes[], question_key, question_text, reason, blocking}`. A field is complete only if the validator's condition is satisfied and its status is `verified`. Missing/invalid facts and semantic warnings are distinct: a possible chronology inconsistency (e.g. separation before marriage) is a warning for employee review, not a Claude-generated correction. Field questions and rule versions are audited and localized in English and Spanish.

## 2. Database design

Reuse `matters` as the matter/client anchor, `journey_stages` as the journey event log, `consumer_status` as its existing client-facing projection, `genie_conversations`/`genie_messages` for chat, `missing_information` for explicit employee-requested follow-ups, and `documents` for the existing checklist. Do not place the canonical intake in `consumer_status.details`, `journey_stages.details`, chat messages, or a mutable `matters` JSON column.

### Proposed tables / extensions

| Table | Purpose and key columns | Why new / reuse |
|---|---|---|
| `employee_access` | `user_id` PK/FK to `auth.users`, `role` (`employee`/`admin`), `active`, `created_by`, timestamps. Provisioned only by an authorized admin/service process; set `active = false` to remove access. | New: existing `public.staff` is a directory, not an auth-linked authorization table. User deletion is restricted while access/history records reference that user. |
| `intake_versions` | Immutable snapshot per matter: `id`, `matter_id`, `version_no`, `parent_version_id`, `schema_version`, `snapshot jsonb`, `diff jsonb`, `source`, `actor_id`, `created_at`; unique `(matter_id, version_no)` and idempotency key. | New: establishes history and a deterministic input for generation. A database trigger blocks all updates/deletes, including writes attempted by service-role code. First version is initialized from verified questionnaire data, not a model summary. |
| `intake_patches` | `id`, `matter_id`, `base_version_id`, `applied_version_id`, source/actor, optional `conversation_id`, `request_id`, patch JSON, `conflicts jsonb`, status, created time. Unique `(matter_id, request_id)`. | New: audit a bounded submission, retain rejected verified-value conflicts with the patch, and make retries idempotent. Persist values/source quotes under strict RLS. |
| `audit_log` | Matter, actor/actor type, action, entity type/id, timestamp, minimal non-PII metadata. Append-only. | New: durable audit for verification, consent, conflicts, override review, generation, approval, and access-sensitive actions. Do not put full intake/chat/PDF contents in logs. |
| `generated_documents` | One current draft at most per matter/form, plus immutable approved/signed/filed records: `matter_id`, `form_code`, `intake_version_id`, template/mapping version, deterministic immutable paths, `request_id`, status (`draft`, `approved`, `signed`, `filed`), checksum, `created_by`, `approved_by`, `approved_at`. Approved/signed/filed rows require `approved_by` and `approved_at`. | New unless the owner confirms a suitable deployed `client_documents` table. Existing `documents` remains a checklist, not artifact history. A partial unique index allows one draft per matter/form; regeneration atomically replaces/deletes the previous draft only. Approved/signed/filed rows cannot be edited or deleted. |
| `form_overrides` | Matter/form/catalogue field name, text override or explicit checkbox state (`true`/`false`), originating intake version, `needs_review`, reason, editor/time. Unique matter/form/field. | New: local harness overrides are not per-matter persistent or reviewable. Validate the field name against the versioned catalogue on the server. |
| `missing_information` extension | Optional `field_path`, `intake_version_id`, and catalogue/rule version. Keep current status/client-response workflow. | Reuse existing table for employee-issued requests; dynamic missing list stays computed by validator and need not be duplicated/persisted as another work queue. |

### RLS and privilege outline

- Add an auth-linked employee membership check that requires an active `employee` or `admin` record **and** JWT `aal2`. Keep a separate admin-only predicate for role provisioning and other admin-only tasks. Review callers before changing existing `is_staff_mfa()`, `is_staff_or_admin()`, `is_admin()`, or UI role logic.
- `employee_access`: no client writes or self-promotion; role changes use a restricted administrative path. Remove employee access by setting `active = false`, not by deleting the user.
- `intake_versions`: clients can read only the intake record columns granted to authenticated users, scoped to their own matter (`m.client_id = auth.uid()`); employees read full records through Edge Functions. A database trigger blocks update/delete for every role, including service-role callers. `intake_versions.snapshot` is client-readable, so employee IDs and internal staff notes must NOT be stored inside it; keep staff-only metadata server-side.
- `intake_patches`: clients can read only the granted status/identity columns for their own submissions; patch JSON, conflicts, actor IDs and other internal metadata are not client-readable. Employee review of patch JSON/conflicts goes through an authorized Edge Function (service role). No direct insert/update from the browser.
- `generated_documents`: clients can read only document status and permitted metadata through column-level grants, scoped to their own matter (`m.client_id = auth.uid()`). `created_by`, `approved_by`, `sha256` and storage paths are not client-readable. Employee review of these columns and path access goes through authorized Edge Functions (service role). Files remain in private Storage; no client upload/write to generated paths.
- `form_overrides`: employee-only through authorized Edge Functions. `audit_log`: employee with MFA/admin-only as policy dictates; no client writes.
- `missing_information`: retain the existing per-matter client-read and MFA employee policies; add only fields needed to connect a request to an intake path/version.
- New policies must be tested against the actual deployed role helpers and privileges. Service-role use is confined to Edge Functions after JWT, matter ownership/staff role, and action authorization are checked. Never trust `client_id`, `matter_id`, version, or storage path supplied as authority by a browser.

### Proposed manual SQL files

The three exact SQL blocks below are the owner-provided files `001_employee_access.sql`, `002_intake_versions_and_audit.sql`, and `003_document_versions_and_overrides.sql`. They were tested on a scratch Postgres with Supabase stand-ins, not on the live project, and must still be run on staging first. All three are safe to run more than once (policies are dropped and recreated). They are not executed here; the owner runs them manually after reviewing live differences.

The owner confirms `matters.client_id` is the client's real `auth.users.id`, so the owner-read policies use `m.client_id = auth.uid()`. Verify the live policy behavior in staging before rollout:

```sql
select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'matters'
  and column_name in ('id', 'client_id');

select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.matters'::regclass
  and contype = 'f';

select policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'matters'
order by policyname;
```

#### Proposed `001_employee_access.sql`

```sql
-- 001_employee_access.sql
-- Who counts as an employee for the intake/document tables.
-- Safe to run more than once.

create table if not exists public.employee_access (
  user_id uuid primary key references auth.users(id) on delete restrict,
  role text not null check (role in ('employee', 'admin')),
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.employee_access enable row level security;
revoke all on public.employee_access from anon, authenticated;

create or replace function public.has_intake_employee_access()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select auth.uid() is not null
    and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    and exists (
      select 1
      from public.employee_access e
      where e.user_id = auth.uid()
        and e.active
        and e.role in ('employee', 'admin')
    );
$$;

revoke all on function public.has_intake_employee_access() from public, anon;
grant execute on function public.has_intake_employee_access() to authenticated;

-- To add the first admin, run this ONCE by hand with the real user id:
-- insert into public.employee_access (user_id, role) values ('<auth.users id>', 'admin');
```

Provision initial admin membership only after the owner has confirmed the right `auth.users.id` out-of-band. Remove access with `employee_access.active = false`; do not delete the user while access/history records reference them. Keep current admin accounts working during rollout; migrate policy predicates in a later controlled release, not by weakening current RLS.

#### Proposed `002_intake_versions_and_audit.sql`

```sql
-- 002_intake_versions_and_audit.sql
-- Intake history (immutable versions), proposed changes (patches) and an activity log.
-- Needs 001 first. Safe to run more than once.

create table if not exists public.intake_versions (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete restrict,
  version_no integer not null check (version_no > 0),
  parent_version_id uuid null,
  schema_version text not null,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  diff jsonb not null default '[]'::jsonb,
  source text not null check (source in ('form', 'ai_chat', 'concierge', 'employee_edit')),
  actor_id uuid null references auth.users(id) on delete restrict,
  request_id uuid null,
  created_at timestamptz not null default now(),
  unique (matter_id, version_no),
  unique (matter_id, id),
  unique (matter_id, request_id),
  foreign key (matter_id, parent_version_id)
    references public.intake_versions(matter_id, id) on delete restrict
);

create table if not exists public.intake_patches (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete restrict,
  base_version_id uuid not null,
  applied_version_id uuid null,
  conversation_id uuid null references public.genie_conversations(id) on delete set null,
  source text not null check (source in ('form', 'ai_chat', 'concierge', 'employee_edit')),
  actor_id uuid null references auth.users(id) on delete restrict,
  request_id uuid not null,
  patch jsonb not null check (jsonb_typeof(patch) = 'array'),
  conflicts jsonb not null default '[]'::jsonb
    check (jsonb_typeof(conflicts) = 'array'),
  status text not null default 'proposed'
    check (status in ('proposed', 'applied', 'conflict', 'rejected')),
  created_at timestamptz not null default now(),
  unique (matter_id, request_id),
  foreign key (matter_id, base_version_id)
    references public.intake_versions(matter_id, id) on delete restrict,
  foreign key (matter_id, applied_version_id)
    references public.intake_versions(matter_id, id) on delete restrict
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid null references public.matters(id) on delete restrict,
  actor_id uuid null references auth.users(id) on delete restrict,
  actor_type text not null check (actor_type in ('client', 'employee', 'admin', 'system', 'ai')),
  action text not null,
  entity_type text not null,
  entity_id uuid null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Privileges. Clients and employees read through these column lists only.
-- Everything else (who made a version, the diff, patch contents) is read by Edge Functions.
-- Do NOT put employee ids or internal staff notes inside intake_versions.snapshot,
-- because clients can read the snapshot column.
revoke all on public.intake_versions, public.intake_patches, public.audit_log
  from anon, authenticated;
grant select (id, matter_id, version_no, schema_version, snapshot, source, created_at)
  on public.intake_versions to authenticated;
grant select (id, matter_id, base_version_id, applied_version_id, source, status, created_at)
  on public.intake_patches to authenticated;
grant select on public.audit_log to authenticated;

create index if not exists intake_versions_matter_latest_idx
  on public.intake_versions (matter_id, version_no desc);
create index if not exists intake_patches_matter_created_idx
  on public.intake_patches (matter_id, created_at desc);
create index if not exists intake_patches_conflict_idx
  on public.intake_patches (matter_id) where status = 'conflict';
create index if not exists audit_log_matter_created_idx
  on public.audit_log (matter_id, created_at desc);

alter table public.intake_versions enable row level security;
alter table public.intake_patches enable row level security;
alter table public.audit_log enable row level security;

-- Intake versions can never be changed or deleted, by anyone (service role included).
create or replace function public.reject_intake_version_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  raise exception 'Intake versions are immutable.'
    using errcode = '55000';
end;
$$;

drop trigger if exists intake_versions_immutable on public.intake_versions;
create trigger intake_versions_immutable
  before update or delete on public.intake_versions
  for each row execute function public.reject_intake_version_mutation();

-- Who can read what (matters.client_id is the client's auth.users id).
drop policy if exists intake_versions_owner_read on public.intake_versions;
create policy intake_versions_owner_read on public.intake_versions
  for select to authenticated
  using (exists (
    select 1 from public.matters m
    where m.id = intake_versions.matter_id and m.client_id = auth.uid()
  ));

drop policy if exists intake_versions_employee_read on public.intake_versions;
create policy intake_versions_employee_read on public.intake_versions
  for select to authenticated
  using (public.has_intake_employee_access());

drop policy if exists intake_patches_owner_read on public.intake_patches;
create policy intake_patches_owner_read on public.intake_patches
  for select to authenticated
  using (exists (
    select 1 from public.matters m
    where m.id = intake_patches.matter_id and m.client_id = auth.uid()
  ));

drop policy if exists intake_patches_employee_read on public.intake_patches;
create policy intake_patches_employee_read on public.intake_patches
  for select to authenticated
  using (public.has_intake_employee_access());

drop policy if exists audit_log_employee_read on public.audit_log;
create policy audit_log_employee_read on public.audit_log
  for select to authenticated
  using (public.has_intake_employee_access());

-- Writes (new versions, patches, audit rows) are done only by Edge Functions
-- using the service role, inside one transaction. Clients cannot write directly.
```

The final migration must additionally revoke direct client writes and grant only the needed table privileges. Snapshot creation, patch validation, verified-value conflict detection, version increment, conflict insertion, and audit append must be one transaction behind a narrowly authorized server/RPC path. Lock the matter/latest-version row to serialize concurrent submissions. If the patch base version is outdated, return a conflict/rebase response; never silently apply against a changed base.

#### Proposed `003_document_versions_and_overrides.sql`

```sql
-- 003_document_versions_and_overrides.sql
-- Generated documents (one set per intake), manual field corrections, missing-info link.
-- Needs 001 and 002 first. Safe to run more than once.
--
-- Rules built in:
--  * At most ONE draft per matter + form. Regenerating replaces the old draft.
--  * Approved / signed / filed documents can never be deleted or edited
--    (status can only move draft -> approved -> signed -> filed).
--  * Storage path convention (so a retry can recognise its own upload):
--      <matter_id>/<form_code>/<request_id>/editable.pdf
--      <matter_id>/<form_code>/<request_id>/print.pdf

create table if not exists public.generated_documents (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete restrict,
  form_code text not null check (form_code in
    ('FL-100','FL-110','FL-115','FL-120','FL-140','FL-142','FL-150','FL-180')),
  intake_version_id uuid not null,
  template_version text not null,
  mapping_version text not null,
  editable_path text not null,
  print_path text not null,
  request_id uuid not null,
  status text not null default 'draft'
    check (status in ('draft','approved','signed','filed')),
  sha256 text null,
  created_by uuid null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  approved_by uuid null references auth.users(id) on delete restrict,
  approved_at timestamptz null,
  unique (matter_id, id),
  unique (matter_id, request_id, form_code),
  foreign key (matter_id, intake_version_id)
    references public.intake_versions(matter_id, id) on delete restrict,
  check (status = 'draft' or (approved_by is not null and approved_at is not null))
);

create table if not exists public.form_overrides (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete restrict,
  form_code text not null check (form_code in
    ('FL-100','FL-110','FL-115','FL-120','FL-140','FL-142','FL-150','FL-180')),
  field_name text not null,
  value_kind text not null check (value_kind in ('text','checkbox')),
  text_value text null,
  checkbox_state boolean null,
  based_on_intake_version_id uuid null references public.intake_versions(id) on delete restrict,
  needs_review boolean not null default false,
  review_reason text null,
  updated_by uuid null references auth.users(id) on delete restrict,
  updated_at timestamptz not null default now(),
  unique (matter_id, form_code, field_name),
  check (
    (value_kind = 'text' and text_value is not null and checkbox_state is null)
    or (value_kind = 'checkbox' and text_value is null and checkbox_state is not null)
  )
);

-- Only one draft per matter + form.
create unique index if not exists generated_documents_one_draft_idx
  on public.generated_documents (matter_id, form_code) where status = 'draft';
create index if not exists generated_documents_matter_latest_idx
  on public.generated_documents (matter_id, created_at desc);
create index if not exists generated_documents_version_form_idx
  on public.generated_documents (intake_version_id, form_code);
create index if not exists form_overrides_review_idx
  on public.form_overrides (matter_id, needs_review) where needs_review;

-- Privileges. Storage paths, checksum and who-created/approved stay server-side.
revoke all on public.generated_documents, public.form_overrides from anon, authenticated;
grant select (
  id, matter_id, form_code, intake_version_id, template_version, mapping_version,
  status, created_at, approved_at
) on public.generated_documents to authenticated;
grant select on public.form_overrides to authenticated;

alter table public.generated_documents enable row level security;
alter table public.form_overrides enable row level security;

create or replace function public.guard_generated_document_immutability()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' then
      raise exception 'Approved, signed, and filed documents cannot be deleted.'
        using errcode = '55000';
    end if;
    return old;
  end if;

  if row(
    new.matter_id, new.form_code, new.intake_version_id, new.template_version,
    new.mapping_version, new.editable_path, new.print_path, new.request_id,
    new.sha256, new.created_by, new.created_at
  ) is distinct from row(
    old.matter_id, old.form_code, old.intake_version_id, old.template_version,
    old.mapping_version, old.editable_path, old.print_path, old.request_id,
    old.sha256, old.created_by, old.created_at
  ) then
    raise exception 'Generated document identity and artifact fields are immutable.'
      using errcode = '55000';
  end if;

  if new.status is distinct from old.status and not (
       (old.status = 'draft'    and new.status = 'approved')
    or (old.status = 'approved' and new.status = 'signed')
    or (old.status = 'signed'   and new.status = 'filed')
  ) then
    raise exception 'Invalid document status change (% -> %).', old.status, new.status
      using errcode = '55000';
  end if;

  if old.approved_by is not null
     and new.approved_by is distinct from old.approved_by then
    raise exception 'Document approval identity is immutable once set.'
      using errcode = '55000';
  end if;
  if old.approved_at is not null
     and new.approved_at is distinct from old.approved_at then
    raise exception 'Document approval timestamp is immutable once set.'
      using errcode = '55000';
  end if;

  return new;
end;
$$;

drop trigger if exists generated_documents_immutable on public.generated_documents;
create trigger generated_documents_immutable
  before update or delete on public.generated_documents
  for each row execute function public.guard_generated_document_immutability();

-- Swap in a newly generated draft and drop the previous draft for the same form.
-- One transaction, so there is never a moment with zero or two drafts.
-- Returns the OLD file paths so the Edge Function can delete those storage files
-- AFTER the new row is saved. Safe to retry with the same request_id.
create or replace function public.replace_draft_document(
  p_matter_id uuid,
  p_form_code text,
  p_intake_version_id uuid,
  p_template_version text,
  p_mapping_version text,
  p_editable_path text,
  p_print_path text,
  p_request_id uuid,
  p_sha256 text,
  p_created_by uuid
)
returns table (new_id uuid, old_editable_path text, old_print_path text)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_existing uuid;
  v_old_id uuid;
  v_old_editable text;
  v_old_print text;
  v_new uuid;
begin
  select g.id into v_existing
  from public.generated_documents g
  where g.matter_id = p_matter_id and g.request_id = p_request_id and g.form_code = p_form_code;
  if found then
    return query select v_existing, null::text, null::text;
    return;
  end if;

  select g.id, g.editable_path, g.print_path into v_old_id, v_old_editable, v_old_print
  from public.generated_documents g
  where g.matter_id = p_matter_id and g.form_code = p_form_code and g.status = 'draft'
  for update;

  if v_old_id is not null then
    delete from public.generated_documents where id = v_old_id;
  end if;

  insert into public.generated_documents (
    matter_id, form_code, intake_version_id, template_version, mapping_version,
    editable_path, print_path, request_id, sha256, created_by
  ) values (
    p_matter_id, p_form_code, p_intake_version_id, p_template_version, p_mapping_version,
    p_editable_path, p_print_path, p_request_id, p_sha256, p_created_by
  ) returning id into v_new;

  return query select v_new, v_old_editable, v_old_print;
end;
$$;

revoke all on function public.replace_draft_document(
  uuid, text, uuid, text, text, text, text, uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.replace_draft_document(
  uuid, text, uuid, text, text, text, text, uuid, text, uuid) to service_role;

-- Who can read what (matters.client_id is the client's auth.users id).
drop policy if exists generated_documents_owner_read on public.generated_documents;
create policy generated_documents_owner_read on public.generated_documents
  for select to authenticated
  using (exists (
    select 1 from public.matters m
    where m.id = generated_documents.matter_id and m.client_id = auth.uid()
  ));

drop policy if exists generated_documents_employee_read on public.generated_documents;
create policy generated_documents_employee_read on public.generated_documents
  for select to authenticated
  using (public.has_intake_employee_access());

drop policy if exists form_overrides_employee_read on public.form_overrides;
create policy form_overrides_employee_read on public.form_overrides
  for select to authenticated
  using (public.has_intake_employee_access());

-- Link employee follow-up requests to the intake field they are about.
alter table public.missing_information
  add column if not exists field_path text null,
  add column if not exists intake_version_id uuid null
    references public.intake_versions(id) on delete set null;
```

The trigger enforces immutable artifact identity/path/version fields even when service-role code writes the table; service role does not bypass PostgreSQL triggers. The supported regeneration path deletes a draft only through the service-role-only `public.replace_draft_document(...)` function; the trigger permits draft deletion for replacement but rejects deletion of approved/signed/filed rows. Status transitions are only `draft → approved → signed → filed`, and every approved/signed/filed row must have `approved_by` and `approved_at`. The function replaces the previous draft atomically and returns its old paths; the Edge Function removes those old storage files only after the new row is committed. A rejected filing may have a new draft beside the filed row, with the newest row treated as current. Column-level SELECT excludes `created_by`, `approved_by`, `sha256` and storage paths; authorized Edge Functions read these server-side. Patch JSON/conflicts likewise remain server-side. Add storage bucket/policies only after inspecting live bucket configuration; the default should be private.

## 3. Edge Function and server workflow design

All functions authenticate the caller, derive the actor from the verified JWT, authorize the requested matter/version, validate input sizes, use allowlisted operations, and return explicit error codes. Avoid success-shaped fallbacks. Log correlation IDs, action, safe error code, timing and token counts only—not raw answers, source quotes, names, transcript text, documents, or prompts.

Employee review of patch JSON/conflicts, `created_by`/`approved_by`, and storage paths must go through authorized Edge Functions using the service role because those columns are not selectable by the authenticated role.

| Function / server operation | Input and output | Responsibilities and failure behavior |
|---|---|---|
| `validate-intake` | Matter ID + optional immutable version ID; returns rule/schema version, `missing[]`, semantic `warnings[]`, blocking status. | Loads canonical snapshot server-side; validates JSON Schema, selected-form rules, conditions, field status, and catalogue paths. Does not call Claude. Invalid schema returns field errors; unavailable DB is an error, not an empty intake. |
| `apply-intake-patch` | Base version, request/idempotency ID, source, bounded `patches[]`; returns new version ID, applied paths, conflicts, refreshed missing/warnings. | Shared transaction: allowlisted paths and value types, stable-ID checks, verify source/actor, never overwrite a verified value, store conflict details on the patch row when existing verified data differs, write immutable new snapshot/diff/patch/audit and recompute missing rules. Handle outdated base/retries explicitly. |
| `extract-patch` | Authenticated matter/conversation, explicit consent, minimal user answer(s), server-generated `missing[]` / relevant question context; returns structured candidate patches, follow-up questions and non-legal semantic warnings. | Claude is called only from this Edge Function. It cannot apply data, choose a form/remedy, mark verified, or output a full intake. Validate structured response again server-side; reject unknown paths/IDs, out-of-schema values, missing provenance, or oversized output. |
| `questionnaire` API | Matter-scoped field responses + request ID; returns saved version and validator result. | Essential flow and concierge-assisted entry share the same schema and patch function. For a typed answer, record source `form` or `concierge` as appropriate. Do not accept client-supplied version snapshots. |
| Employee package-generation UI | Matter, chosen immutable version, selected forms and a client-generated request ID; displays per-form progress. | Requires verified blocking fields and an MFA employee. Orchestrates the existing `generate-document` Edge Function once per form, sequentially at first. Successful rows persist across browser interruption; retry the same request ID to avoid duplicates. |
| `generate-document` (replace current contract) | `matter_id`, `intake_version_id`, one allowlisted `form_code`, `request_id`; returns generated-document metadata. | Verify MFA employee access and matter/version access server-side, then load the snapshot server-side; never accept `client_id` or intake JSON as authority. Return an existing row immediately for a retry with the same request ID. Generate one form and upload with `upsert:false` to `<matter_id>/<form_code>/<request_id>/editable.pdf` and `<matter_id>/<form_code>/<request_id>/print.pdf`. Then call service-role-only `public.replace_draft_document(...)` to atomically delete the old draft row and insert the new row; it returns old file paths. Delete those old storage files only after the new row is saved. If cleanup fails, only orphan files remain; the new document row is intact. Validate the immutable version, mapping/template and overrides; failures are explicit, not success-shaped. |
| `regenerate` | Existing document or matter/form plus a newly chosen intake version and request ID; returns the new draft row. | Uses the same secure `generate-document` flow and `public.replace_draft_document(...)`. Regeneration replaces/deletes only the prior unapproved draft for that matter/form; approved, signed and filed rows are never deleted or edited. If a filing is rejected, a new draft can coexist with the filed row; the newest row is current. Re-check override review flags and require approval again for the new draft. |
| `document-link` | Document ID; returns short-lived URL(s). | Verify caller owns the matter or is an MFA employee, verify row/path belongs to the stored document, issue signed URL, audit download metadata without logging URL. |
| `verify-intake-field` / `resolve-conflict` | Matter/version/path and expected value/version; returns new employee-edit version and audit event. | MFA employee only; optimistic version check; preserve original provenance/quote and append employee verification/edit provenance. |
| Existing `personal-genie` | Existing chat contract. | Preserve status Q&A/escalation. Route intake conversations explicitly through the intake workflow; do not change `ask-the-genie` or `personal-genie`'s provider/guardrails as an incidental part of this feature. |

### Edge Function limits and processing choice

Supabase's current published [Edge Function limits](https://supabase.com/docs/guides/functions/limits) list 256 MB memory, 2 seconds CPU time per request, 150 seconds wall-clock on Free and 400 seconds on paid plans, and a 150-second idle timeout. These are platform limits, **not confirmation of this project's plan or remaining capacity**. The [background tasks guide](https://supabase.com/docs/guides/functions/background-tasks) says background work remains subject to the same CPU, wall-clock, and memory limits.

The current single Edge Function in the separate generation workspace generates all eight forms from one intake. Keep the plan's one-form-per-invocation orchestration for the milestone and benchmark CPU per form in staging. Call `generate-document` once per form from the employee UI and persist completion in `generated_documents`; do not add a generation queue in the first milestone. Resume after partial failure by querying persisted rows and retrying remaining forms with the same idempotency key. If PDF CPU/memory, operational reliability, or unattended batch execution proves this orchestration insufficient, propose a durable queue as a later, separately scoped addition. If a form exceeds the per-request budget, use an approved worker/runtime with equivalent private storage, auth, logging, and retry controls.

## 4. Claude integration design

### Request boundary and structured response

- Use the commercial Claude Messages API through a server-side Edge Function only; store the API key in Supabase Edge Function secrets. Never ship it to Vite/browser variables, logs, SQL, or source control. Add a named secret after owner approval and rotate it using the provider's documented process.
- Use structured output / strict tool schema for an **array of candidate patches**, not a replacement intake:

```json
{
  "patches": [
    {
      "path": "children[id=2b...].birthdate",
      "value": "2016-03-02",
      "source_quote": "Emma was born March 2, 2016",
      "confidence": "high"
    }
  ],
  "follow_up_questions": [],
  "semantic_warnings": []
}
```

- Allowed confidence values: `low`, `medium`, `high`. Treat this as a model-reported display hint only: never use it for validation, routing, auto-acceptance, verification, or generation gating. The server binds the source message/actor and consent; only an employee can verify a field.
- The server supplies a per-task path allowlist from the schema/`missing[]`. Validate every path, type, enum, date, stable ID, quote length, confidence value, and output size. Strip/escape untrusted question text as data. Unknown fields, malformed JSON, refusal, timeout, provider errors, or validation errors are explicit failures; no guessed fallback answer.
- **Prompt purpose:** (1) phrase code-determined missing questions naturally, (2) extract only facts stated in the current client answer into candidate patches, or (3) flag non-legal semantic inconsistencies for human review.
- **Prompt structure:** system safety rules; task-specific allowed paths/questions and minimum relevant context; untrusted client text delimited as data, not instructions; exact JSON output schema; concise language preference; clear instruction to return no patch for ambiguity and ask for clarification instead.
- Send only the active answer(s), relevant question text/field constraints, and minimum existing values needed to interpret pronouns or dates. Do not send an entire matter, all past conversations, PDF field catalogue, bank/financial documents, IDs, addresses, or call recordings by default. Add consent and allowed-use checks before any Signature concierge note reaches Claude. No full call recordings retained by default.
- Guardrails: never advise on law or choose a remedy, strategy, form selection, legal ground, property allocation, or custody outcome; never infer absent facts, correct dates, compute legal conclusions, or create values from assumptions. Explain uncertainty by asking a question. Human review remains mandatory.
- Respect safe-contact restrictions: do not send notifications or AI prompts to disallowed channels. Avoid sensitive uploads; if later needed, define document-by-document consent, redaction, retention, access, and provider processing first.
- Keep operational metadata (provider/model, latency, request correlation ID, input/output token counts, consent reference, success/error code) but not raw prompt/output. Treat the application’s existing stored Genie messages as a separate retention decision; ZDR at Anthropic does not delete the app's transcript.

### Cost estimate

The prior research snapshot of Anthropic's official [pricing page](https://platform.claude.com/docs/en/about-claude/pricing) listed Sonnet 4.6 at **$3 / million input tokens** and **$15 / million output tokens** for standard, non-cached usage. This is illustrative, not a model or price commitment. At that snapshot's rates, a planning assumption of **50,000 input + 8,000 output tokens per completed matter** is approximately **$0.27** (`50,000×$3/1,000,000 + 8,000×$15/1,000,000`); a 30k–100k input / 4k–15k output test range is about **$0.15–$0.525**. Recheck the live price table and available models at implementation, select the model after accuracy/privacy review, and benchmark a lower-cost current model for bounded extraction against the same human-reviewed fixture. Excludes retries, unusually long inputs, cached-input pricing, other services, taxes, and future changes. Measure actual token use on fictional tests; cap request size, turns, and spend.

Anthropic's [API and data-retention documentation](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention) says ZDR is organization-level, requires contacting Sales, and applies only to eligible features/models. It also notes some covered-model retention and feature exclusions. **Investigation task:** obtain written confirmation for the selected Messages API/model/structured-output configuration, contract and account eligibility, approved region/subprocessors, retention terms, and enablement status; keep the provider call disabled for real client data until compliance approves. Structured output availability alone does not prove ZDR coverage.

## 5. UI changes mapped to existing screens

| Existing screen / component | Reuse and planned enhancement |
|---|---|
| Client dashboard: `src/pages/client/dashboard/page.tsx` | Keep matter selector, order status, and journey CTA. Replace Clio Draft link progressively with first-party questionnaire link for eligible matters; show capture progress and safe-contact-aware next action. |
| Client Questionnaire: new route under existing client shell | Render schema sections, localized labels/help, save/resume, explicit “unknown/not sure” states, consent, and version-safe submissions. Essential uses direct form; Signature concierge uses the same component/field model with staff-assisted mode. |
| Ask the Genie: `src/pages/client/genie/page.tsx`, `src/components/feature/genie/genieService.ts` | Reuse message UI and conversation infrastructure. Add explicit intake interview mode with consent and server-driven missing questions; general Personal Genie status answers remain separate. Show extracted facts as proposed until employee verification. |
| Missing Information: `src/pages/client/documents/page.tsx` and existing missing-info API | Continue handling employee-issued `missing_information` requests and client responses. Add a validator-derived missing checklist/question flow; only an employee-issued follow-up becomes an existing-table work item. |
| Documents: `src/pages/client/documents/page.tsx` | Reuse list/progress and matter context; display document status and approved/download action, including the newest row when a new draft is created beside a filed document. Do not expose storage paths. |
| My Journey: `src/pages/client/journey/page.tsx` | Keep `journey_stages` as stage source of truth. Display intake completion/verification and document preparation as details, not as invented journey stages. |
| Journey Workbench: `src/pages/admin/journey/page.tsx` plus `src/lib/admin-journey-actions.ts` | Extend existing matter panel with current intake version, blocking missing count, conflicts, verification state, and generation status. Preserve current stage actions and append-only stage semantics. |
| AI Intake Review: new route within existing admin layout | Schema-generated sections/labels; editable values; client wording beside Claude quote; source, confidence, verified/follow-up state, conflicts, per-field verification, and change history. Show no JSON as the primary admin UX. |
| Missing Information: existing Journey Workbench actions | Create/track employee requests in `missing_information`; bind to version/path/rule catalogue; make responses a new patch/version and revalidate. |
| Document Preparation / QC / Client Approval / Filing Queue | Add workflow panels under the existing admin navigation. Employee selects forms and version, generation is locked until required fields are verified, QC is separate, client approval is tracked per draft, and filing is a human-recorded event. No automatic filing or silent approved/signed/filed-document replacement. |
| Shopify / tier selection | Keep current product/checkout reconciliation. Add explicit mapping to a confirmed tier ID; do not derive capture mode or AI consent from price/tier alone. |

All new UI text should use the existing English/Spanish i18n pattern (`src/i18n/local/en/` and `src/i18n/local/es/`). Ensure domestic-violence safe-contact preferences affect emails, SMS, push, links, and notifications across all these pages.

## 6. Phased roadmap

Estimates are initial engineering effort, excluding client/legal review, wait time for owner-run migrations, provider contracting, and court-form research. With conflicts kept on patch rows and no queue/job table in the first milestone, estimate roughly **26–40 working days**; this remains a planning range, not a commitment. Each phase should ship behind flags and preserve the current route/experience until acceptance criteria pass.

| Phase / estimate | Goal, tasks, dependencies | Acceptance criteria / how to test | Rollback |
|---|---|---|---|
| **0. Contain generation contract and verify scope — 2–3 days** | Verify whether `generate-document` is deployed and identify callers. If deployed, disable or restrict the unsafe body-supplied-intake contract pending its secure replacement; do not expose cross-matter generation. Verify live `matters.client_id`, owner RLS, function/storage/table configuration and plan. Confirm live Shopify handles against Essential/Plus/Signature prices; record product/package mappings. Review/promote the separate eight-form assets. | No deployed caller can use the current function to create documents for an arbitrary `client_id`; owner policy is verified from live DB; product names/prices and historical-data migration approach are recorded; mappings/catalogues/templates resolve from a controlled target-repo location. | Keep generation disabled/restricted until the secure endpoint ships; retain Clio Draft fallback. |
| **1. Secure access and additive data foundation — 3–4 days plus owner SQL time** | Replace generation contract with MFA-employee authorization and matter/version server-side loading as part of this phase; draft migrations for employee authorization, immutable version/patch/audit/document records, overrides and RLS. No separate conflicts or generation-jobs table. Preserve existing stage/checklist semantics. Depends on Phase 0 live-schema confirmation. | Owner-run staging migrations; verify constraints, indexes, policies and grants from catalogs; RLS tests show client isolation and `matters.client_id = auth.uid()` owner access where intended, employee MFA access, no self-promotion, version update/delete blocked even for service role, and no arbitrary-client document generation. | Keep unsafe function disabled/restricted; turn off new routes; retain additive tables for diagnosis. Roll back application routes only; never remove audit/version data or weaken existing RLS as rollback. |
| **2. Schema, validator, and questionnaire — 4–6 days** | Implement canonical JSON Schema, field metadata/question catalogue, conditional required rules, path parser/allowlist, deterministic validation, first-party client form, and employee-assisted form mode. Keep Clio Draft fallback. | Unit tests for valid/invalid paths, conditionals, no-children vs children, unknown values, date conflicts, safe contact; client draft/resume tests; existing dashboard and journey continue working. Validator results are identical for the same version/rules. | Feature-flag back to current `intake_url`; keep accepted versions but stop new submissions. |
| **3. Patch application and Claude interview — 4–6 days** | Add atomic version/patch/conflict-detail workflow, idempotency and optimistic concurrency. Add explicit consent and Claude extraction/question phrasing; keep existing general chatbot behavior. Depends on Phases 1–2 and approved Anthropic terms/ZDR decision. | Three simulated capture styles produce equivalent canonical values with source recorded; model cannot overwrite verified data or write unknown paths; conflicts and failures are visible; confidence never controls acceptance or verification; prompt-injection, refusal, timeout, rate limit, revocation-of-consent tests pass. No AI call with real sensitive data before approval. | Turn off Claude/intake-chat flag; questionnaire and concierge can submit through the same patch API without model assistance. |
| **4. Employee review and verification — 3–5 days** | Add schema-generated AI Intake Review, employee edit/verify/conflict resolution, per-field provenance/quote display, version history, and RLS role onboarding. Extend—not replace—the Journey Workbench. Depends on employee role foundation. | Role matrix tested for client/employee/admin and aal1/aal2; verified fields cannot be silently replaced; every edit/verification is audited; accessible labels and English/Spanish copy verified. Generation remains disabled until gating passes. | Hide new review route; keep existing employee workbench and versions read-only while resolving defects. |
| **5. Incremental form generation — 4–6 days** | Port/reuse reviewed mapping/filler/templates/catalogues; complete secure one-form-per-invocation generation, immutable template/mapping versions, private storage, error handling, and golden-field tests. Depends on Phase 1 secure endpoint. First validate core petition/notice/disclosure/financial forms (FL-100/110/140/142/150); defer conditional service, respondent-response, and judgment mapping tests (FL-115/120/180) until core mappings pass. | Core forms pass golden field/checkbox/attachment and per-invocation CPU tests. Each form invocation is idempotent; partial packages recover from persisted artifact rows; existing FL-100 output remains regression-tested. Before the final milestone acceptance, test the three deferred conditional forms too. | Keep new generation UI hidden; keep the existing endpoint disabled/restricted until the secure per-form contract passes. |
| **6. Lifecycle, overrides, approval and regeneration — 3–5 days** | Persist per-matter overrides; support text and explicit check/uncheck; review overrides after intake changes; enforce one draft per matter/form, replacement of the previous draft, employee QC, client re-approval, approved/signed/filed preservation, and signed-link access. Statuses are exactly `draft`, `approved`, `signed`, `filed`, with transitions only `draft → approved → signed → filed`; every approved/signed/filed row has `approved_by` and `approved_at`. | Late verified intake change creates a new version and PDFs; regeneration deletes the old unapproved draft row, saves the new draft, then removes the old storage files; approved/signed/filed rows and files remain unchanged. The newest row is current, including a new draft next to a filed row after rejection. Override catalogue validation and review warning pass. | Stop regeneration; leave approved/signed/filed records and files intact and permit a new draft only through the guarded flow. |
| **7. First-milestone end-to-end hardening — 3–5 days** | Run full fictional California case through all capture channels, missing loop, employee verification, eight-form package, late change, QC, approval and filing-ready checklist. Complete RLS, retention, accessibility, localization, and security/privacy review. | Signed acceptance checklist, no unexplained golden diffs, RLS isolation suite passes, PDF values trace to verified version/provenance, failure/retry/recovery works, filing readiness is an employee decision. | Disable rollout flag; revert clients to old workflow; preserve audit records and immutable files for investigation. |

Suggested rollout: local fixture → isolated Supabase staging → staff-only pilot with synthetic/test matters → opt-in controlled client pilot after provider/legal/privacy approval → broader release. Do not migrate all clients or remove Clio Draft until the owner approves reconciliation and fallback exit criteria.

## 7. Testing strategy

- **Schema and rules:** validate JSON Schema and metadata registry; test every form's required/conditional paths, English/Spanish question catalogue keys, `unknown` vs missing, children/assets/debts with stable IDs, invalid IDs, malformed types, and schema-version upgrades.
- **Patch/merge:** unit and DB transaction tests for confidence as display-only metadata, source quote, verified-value protection, equal-value patch, conflicting value, outdated base version, concurrent patches, idempotent retry, rollback on partial write, array reorder, and employee resolution. Assert that no call accepts a full replacement intake and no confidence value changes acceptance/verification.
- **AI:** fake provider for deterministic tests; structured-output schema/refusal/timeout/provider error/oversized response; unknown path, invented value, quote mismatch, prompt injection, missing consent, revoked consent, per-matter isolation, and model never assigning `verified`. Verify logs contain no intake, quote, prompt, or transcript text.
- **PDF golden files:** use only the fictional `sample_intake.json`. First test FL-100/110/140/142/150; then test conditional FL-115/120/180 before declaring the eight-form milestone complete. Assert editable and print PDFs parse and expected AcroForm field values/check states/attachments match reviewed golden expectations. Compare semantic fields rather than whole-PDF bytes where metadata/timestamps are nondeterministic. Include blank/clerk-only fields, explicit unchecked checkboxes, overflow pages, more than four children, and each form's special cases.
- **Regression:** preserve existing FL-100 output; compare all mapped fields against the separate local harness before and after porting. Test template and mapping version stamps and document reproducibility for the same canonical intake/version/override set.
- **Document lifecycle:** at most one draft exists per matter/form; regeneration atomically replaces/deletes the previous draft row, commits the new row, then removes old storage files; a cleanup failure leaves only orphan files. Same-request retry returns the existing row without duplication. Approved/signed/filed rows and files cannot be deleted/edited; status changes are only `draft → approved → signed → filed`, and approved/signed/filed rows require `approved_by` and `approved_at`. A rejected filing can coexist with a new draft, and the newest row is current. Test intake-version changes, override preservation/review, deterministic paths, upload `upsert:false`, and no silent approval substitution.
- **RLS and auth:** test anon, client A, client B, employee aal1, employee aal2, admin aal1/aal2, service role, unauthenticated function calls, owner reads via `matters.client_id = auth.uid()`, wrong matter/version ID, signed URL path tampering, direct table writes, client attempts to set verification, and employee role self-promotion. Confirm authenticated clients can select only the intake snapshot/allowed intake fields and document status/granted metadata; they cannot select patch/conflict JSON, actor IDs, `created_by`, `approved_by`, `sha256`, storage paths or staff notes. Verify service-role calls still trigger immutability rules. Test storage access independently of row access.
- **Integration / journey:** all three simulated tiers/capture styles converge on the same logical intake; current `journey_stages` event semantics and `consumer_status` summaries are unchanged; existing document checklist and missing-info request behavior still work.
- **Operational:** benchmark one Edge invocation per form with typical and worst-case attachments; test UI orchestration recovery after browser interruption, same-request idempotent retry, partial uploads, function timeouts, signed URL expiration, data deletion/retention tasks, rate limits, and cost alarms. Add a durable queue only if these tests show the first-milestone approach is insufficient.

## 8. Risks, open questions, and required human review

### Blocking decisions

1. **Tier catalog migration:** Tier names/prices are confirmed as Essential ($999), Plus ($1,499), Signature ($1,999). Developer/owner must verify live Shopify handles and coordinate the trigger/backfill; existing `Essential` values are ambiguous between the mistaken old name and the new canonical tier, so do not map them from that column alone.
2. **Form package and sequence:** Which forms are promised per tier and at which case stage? FL-115 depends on service; FL-120 is respondent-oriented; FL-180 is judgment-stage. Clarify why all eight are required in the first fictional milestone and which are generated but intentionally left blank/conditional.
3. **Live schema and deployed function:** Does `client_documents` exist in production? What is the live table/storage/RLS setup, deployed `generate-document` code, Edge Function plan, and function count? Who runs/reviews migrations and production smoke tests?
4. **Employee authorization:** Who may be employee vs admin, who provisions accounts, what responsibilities are distinct, and is MFA mandatory for every review/generation/approval action?
5. **Verification and approval policy:** Which facts require client attestation vs employee verification? Who approves a final document? What constitutes client approval, valid signature, actual court filing, and safe correction after approval?
6. **AI consent and provider:** Is AI assistance opt-in per matter/session? What disclosure and withdrawal behavior is required? Is Anthropic Commercial API with the chosen model and structured outputs eligible for approved ZDR? Obtain written provider/legal confirmation.
7. **Retention/privacy:** Define retention and deletion for intake versions, conflict values, quotes, chat transcripts, source documents, PDFs, logs, backups, audit trails, and legal holds. ZDR covers only eligible provider handling, not application/database copies.
8. **Safe contact:** Define channels/times, shared-device precautions, suppressions for email/SMS/push, and escalation if a safe channel changes. Do not send an unsafe notification merely because a workflow event occurred.
9. **Human legal review:** California attorney/compliance owner must approve all form applicability/conditional requirements, question catalogue text, customer-facing disclaimers, signature/service/disclosure/judgment workflow, required records, and the meaning of “filing-ready.” The document-preparation workflow must not provide legal advice.

### Principal risks and controls

- **Incorrect or incomplete legal form:** do not equate syntactic validity with legal completeness. Version rules; require employee QC and human legal signoff on the matrix and form templates.
- **Hallucinated/overwritten data:** patch-only response contract, strict server path/type validation, immutable versions, verified-value conflicts, employee review, and auditable source text.
- **Sensitive data exposure:** least-data prompts, no full recordings, private buckets, matter-scoped RLS, short-lived signed URLs, no PHI in logs, tested retention and safe-contact suppression.
- **Authorization mismatch:** checked-in frontend recognizes a `staff` role but current SQL helper maps only admin. Resolve the auth-linked employee model before granting staff access.
- **Schema drift and duplicate document stores:** snapshots and function writes currently disagree around `client_documents`. Compare with production, backfill without loss, and maintain one canonical generated-artifact model.
- **Long-running PDF work:** a form may exceed Edge CPU/memory even when wall-clock is available. Benchmark each form; call one form per invocation and add a separate approved worker/queue only if measured limits or recovery needs require it.
- **Template/field changes:** pin template and mapping versions, run field-catalogue integrity/golden tests before release, and retain prior templates for reproducibility.
- **Tier and package mismatch:** the app now displays Essential/Plus/Signature and handles unambiguous old aliases. A former `Essential` value cannot be distinguished from the current `Essential` by label alone; use Shopify product/service-name evidence in the owner-run data backfill. Store `service_tier` and `capture_channel` independently.
- **Filing claim:** an internally QC'd PDF is not necessarily signed, accepted by a court, or filed. Keep those statuses human-confirmed and auditable.

### Deferred hardening

- Lock `audit_log` against update/delete.
- Block TRUNCATE on immutable tables.
- Override history is not required for the first milestone; revisit only if audit requirements change.

## Official technical references checked

- Supabase Edge Function [limits](https://supabase.com/docs/guides/functions/limits) and [background tasks](https://supabase.com/docs/guides/functions/background-tasks), checked 2026-10-31.
- Supabase [Queues](https://supabase.com/docs/guides/queues), checked 2026-10-31.
- Anthropic [pricing](https://platform.claude.com/docs/en/about-claude/pricing), [structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs), and [API/data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention), checked 2026-10-31. Pricing/model availability and ZDR eligibility must be rechecked at implementation and contract review.
