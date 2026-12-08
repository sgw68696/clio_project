-- ═══════════════════════════════════════════════════════════════
-- VERIFY (read-only) after 20261207120000 + 20261207130000.
-- Every row should show ok = true.
-- ═══════════════════════════════════════════════════════════════
with checks(name, ok) as (values
  ('staff_access exists',              to_regclass('public.staff_access') is not null),
  ('single active owner',              (select count(*) from public.staff_access where access_level = 'owner' and is_active) <= 1),
  ('no direct staff_ops_roles writes', not exists (select 1 from pg_policies where tablename = 'staff_ops_roles' and cmd in ('INSERT', 'UPDATE'))),
  ('authenticated cannot insert roles', not has_table_privilege('authenticated', 'public.staff_ops_roles', 'INSERT')),
  ('no aal1 admin_read policies',      not exists (select 1 from pg_policies where schemaname = 'public'
                                         and policyname in ('matters_admin_read','stages_admin_read','missing_info_admin_read','status_admin_read','clients_admin_read','clients_staff_select'))),
  ('no client journey table read',     not exists (select 1 from pg_policies where tablename = 'journey_stages' and policyname = 'journey_stages_client_read')),
  ('no journey INSERT for authenticated', not has_table_privilege('authenticated', 'public.journey_stages', 'INSERT')),
  ('record_journey_stage is definer',  (select prosecdef from pg_proc where proname = 'record_journey_stage')),
  ('internal notes have no client policy', not exists (select 1 from pg_policies where tablename = 'case_internal_notes' and qual not like '%can_access_matter%')),
  ('finalize is service-role only',    not has_function_privilege('authenticated', 'public.internal_finalize_version(uuid, text, bigint)', 'EXECUTE')),
  ('bucket is private',                (select not public from storage.buckets where id = 'case-documents')),
  ('no storage update/delete policy',  not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
                                         and policyname like 'case_documents_bucket%' and cmd in ('UPDATE', 'DELETE'))),
  ('owner-only approval trigger',      exists (select 1 from pg_trigger where tgname = 'case_final_approvals_rules')),
  ('legacy cases untouched',           not exists (select 1 from public.matters where workflow_version = 1 and ops_state is not null))
)
select name, ok from checks order by ok, name;
