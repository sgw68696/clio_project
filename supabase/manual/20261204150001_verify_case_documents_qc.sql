-- Read-only verification for Phase 3.3. Run manually after the setup migration.

select table_name, column_name, data_type, is_nullable
  from information_schema.columns
 where table_schema = 'public'
   and table_name in ('case_documents', 'case_document_versions', 'case_qc_reviews')
 order by 1, 2;

select schemaname, tablename, policyname, cmd, roles, qual, with_check
  from pg_policies
 where schemaname = 'public'
   and tablename in ('case_documents', 'case_document_versions', 'case_qc_reviews')
 order by 1, 2, 3;

select count(distinct tablename) = 3 as all_three_tables_have_staff_mfa_read_policy
  from pg_policies
 where schemaname = 'public'
   and tablename in ('case_documents', 'case_document_versions', 'case_qc_reviews')
   and cmd = 'SELECT'
   and coalesce(qual, '') ilike '%is_staff_mfa%';

select c.relname as table_name,
       has_table_privilege('anon', c.oid, 'SELECT') as anon_can_select,
       has_table_privilege('anon', c.oid, 'INSERT') as anon_can_insert,
       has_table_privilege('anon', c.oid, 'UPDATE') as anon_can_update,
       has_table_privilege('anon', c.oid, 'DELETE') as anon_can_delete,
       has_table_privilege('authenticated', c.oid, 'SELECT') as authenticated_can_select,
       has_table_privilege('authenticated', c.oid, 'INSERT') as authenticated_can_insert,
       has_table_privilege('authenticated', c.oid, 'UPDATE') as authenticated_can_update,
       has_table_privilege('authenticated', c.oid, 'DELETE') as authenticated_can_delete,
       not has_table_privilege('anon', c.oid, 'SELECT')
         and not has_table_privilege('anon', c.oid, 'INSERT')
         and not has_table_privilege('anon', c.oid, 'UPDATE')
         and not has_table_privilege('anon', c.oid, 'DELETE') as anon_has_no_table_access,
       has_table_privilege('authenticated', c.oid, 'SELECT')
         and not has_table_privilege('authenticated', c.oid, 'INSERT')
         and not has_table_privilege('authenticated', c.oid, 'UPDATE')
         and not has_table_privilege('authenticated', c.oid, 'DELETE') as authenticated_has_select_only
  from pg_class as c
  join pg_namespace as n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname in ('case_documents', 'case_document_versions', 'case_qc_reviews')
 order by 1;

select p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as is_security_definer,
       p.proconfig as function_settings,
       has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute
  from pg_proc as p
  join pg_namespace as n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in (
     'add_case_document', 'add_document_version',
     'mark_version_ready_for_qc', 'submit_qc_review'
   )
 order by 1, 2;

select c.relname as table_name,
       t.tgname as trigger_name,
       pg_get_triggerdef(t.oid) as trigger_definition
  from pg_trigger as t
  join pg_class as c on c.oid = t.tgrelid
  join pg_namespace as n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname in ('case_document_versions', 'case_qc_reviews')
   and not t.tgisinternal
 order by 1, 2;
