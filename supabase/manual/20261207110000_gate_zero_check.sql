-- ═══════════════════════════════════════════════════════════════
-- GATE ZERO (read-only). Run on the target BEFORE any migration.
--
--   psql "$STAGING_DB_URL" -X -f supabase/manual/20261207110000_gate_zero_check.sql
--
-- Section 1 says which migrations the CLI history records.
-- Section 2 says which Phase 3 objects really exist (history can drift).
-- Section 3 lists the policies the hardening migration expects to replace.
-- Section 4 flags blockers. Expected result for a GO: zero rows in 4.
-- Changes nothing.
-- ═══════════════════════════════════════════════════════════════

\echo '== 1. Recorded migration history (20261204* / 20261207*)'
select version, name
  from supabase_migrations.schema_migrations
 where version >= '20261204'
 order by version;

\echo '== 2. Phase 3 objects actually present'
select o.object, o.kind, o.present
  from (values
    ('staff_ops_roles', 'table', to_regclass('public.staff_ops_roles') is not null),
    ('case_assignments', 'table', to_regclass('public.case_assignments') is not null),
    ('checklist_template_items', 'table', to_regclass('public.checklist_template_items') is not null),
    ('case_tasks', 'table', to_regclass('public.case_tasks') is not null),
    ('case_ops_events', 'table', to_regclass('public.case_ops_events') is not null),
    ('case_documents', 'table', to_regclass('public.case_documents') is not null),
    ('case_document_versions', 'table', to_regclass('public.case_document_versions') is not null),
    ('case_qc_reviews', 'table', to_regclass('public.case_qc_reviews') is not null),
    ('my_ops_work()', 'function', to_regprocedure('public.my_ops_work(text)') is not null),
    ('matters.fw001_requested', 'column', exists (select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'matters' and column_name = 'fw001_requested')),
    ('lda_agreement_acceptances', 'table', to_regclass('public.lda_agreement_acceptances') is not null),
    ('calendly_bookings', 'table', to_regclass('public.calendly_bookings') is not null),
    ('calendly_meeting_transcripts', 'table', to_regclass('public.calendly_meeting_transcripts') is not null),
    ('staff_access (new — must be absent)', 'table', to_regclass('public.staff_access') is not null)
  ) as o(object, kind, present)
 order by o.present, o.object;

\echo '== 3. Existing policies on tables the hardening migration rewrites'
select tablename, policyname, cmd, qual
  from pg_policies
 where schemaname = 'public'
   and tablename in ('matters', 'journey_stages', 'missing_information', 'documents', 'consumer_status',
                     'clients', 'callback_requests', 'genie_conversations', 'genie_messages',
                     'calendly_bookings', 'calendly_meeting_transcripts', 'staff_ops_roles',
                     'case_assignments', 'case_tasks', 'case_ops_events', 'case_documents',
                     'case_document_versions', 'case_qc_reviews')
 order by tablename, policyname;

\echo '== 4. BLOCKERS (must be empty to proceed)'
with blockers(issue) as (
  select 'Phase 3 table missing: ' || t
    from unnest(array['staff_ops_roles', 'case_assignments', 'case_tasks', 'case_ops_events',
                      'case_documents', 'case_document_versions', 'case_qc_reviews']) as t
   where to_regclass('public.' || t) is null
     -- Missing Phase 3 is only a blocker if history claims it is applied.
     and exists (select 1 from supabase_migrations.schema_migrations where version like '20261204%')
  union all
  select 'History claims 20261204* applied but objects missing — DRIFT, reconcile first'
   where exists (select 1 from supabase_migrations.schema_migrations where version like '20261204%')
     and to_regclass('public.case_qc_reviews') is null
  union all
  select 'Objects exist but history does not record 20261204* — run supabase migration repair first'
   where to_regclass('public.case_qc_reviews') is not null
     and not exists (select 1 from supabase_migrations.schema_migrations where version like '20261204%')
  union all
  select 'staff_access already exists — department migrations may already be applied'
   where to_regclass('public.staff_access') is not null
  union all
  select 'Unexpected constraint name: staff_ops_roles_role_check missing'
   where to_regclass('public.staff_ops_roles') is not null
     and not exists (select 1 from pg_constraint where conname = 'staff_ops_roles_role_check')
  union all
  select 'Unexpected constraint name: case_assignments_role_check missing'
   where to_regclass('public.case_assignments') is not null
     and not exists (select 1 from pg_constraint where conname = 'case_assignments_role_check')
  union all
  select 'Unexpected constraint name: case_document_versions_status_check missing'
   where to_regclass('public.case_document_versions') is not null
     and not exists (select 1 from pg_constraint where conname = 'case_document_versions_status_check')
  union all
  select 'Bucket case-documents already exists and is PUBLIC'
   where exists (select 1 from storage.buckets where id = 'case-documents' and public)
  union all
  select 'Admin accounts with aal1-only usage cannot be detected here: confirm VITE_MFA_ENABLED=true on staging'
   where false
)
select issue from blockers;

\echo '== 5. Admin accounts (feed the Staff Mapping Report)'
select count(*) as admin_accounts
  from auth.users where coalesce(raw_app_meta_data ->> 'role', '') = 'admin';
