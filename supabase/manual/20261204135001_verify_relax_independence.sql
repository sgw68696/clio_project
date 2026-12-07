-- Read-only verification for the Phase 3.2a independence relaxation.
-- This file performs no INSERT, UPDATE, DELETE, or DDL.

select
  to_regclass('public.case_assignments') is not null as case_assignments_exists,
  not exists (
    select 1
    from pg_trigger
    where tgrelid = to_regclass('public.case_assignments')
      and tgname = 'case_assignments_independence_guard'
      and not tgisinternal
  ) as independence_trigger_absent,
  to_regprocedure('public.assign_case_role(uuid,text,uuid,text)') is not null as assign_function_exists;

select
  p.prosecdef as security_definer,
  coalesce(p.proconfig, array[]::text[]) @> array['search_path=public, pg_temp']::text[] as fixed_search_path,
  pg_get_function_identity_arguments(p.oid) = 'uuid, text, uuid, text' as same_function_signature
from pg_proc as p
join pg_namespace as n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'assign_case_role'
  and pg_get_function_identity_arguments(p.oid) = 'uuid, text, uuid, text';

select
  p.prosecdef as security_definer,
  p.proconfig as function_settings,
  pg_get_function_arguments(p.oid) as function_arguments,
  pg_get_function_result(p.oid) as function_result,
  pg_get_functiondef(p.oid) as function_definition
from pg_proc as p
join pg_namespace as n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'assign_case_role'
  and pg_get_function_identity_arguments(p.oid) = 'uuid, text, uuid, text';

-- The table remains SELECT-only for authenticated staff. Authenticated and anon
-- must have no direct write privileges, regardless of operational role.
select
  has_table_privilege('authenticated', 'public.case_assignments', 'SELECT') as authenticated_select_granted,
  not has_table_privilege('authenticated', 'public.case_assignments', 'INSERT') as authenticated_insert_denied,
  not has_table_privilege('authenticated', 'public.case_assignments', 'UPDATE') as authenticated_update_denied,
  not has_table_privilege('authenticated', 'public.case_assignments', 'DELETE') as authenticated_delete_denied,
  not has_table_privilege('anon', 'public.case_assignments', 'SELECT') as anon_select_denied,
  not has_table_privilege('anon', 'public.case_assignments', 'INSERT') as anon_insert_denied,
  not has_table_privilege('anon', 'public.case_assignments', 'UPDATE') as anon_update_denied,
  not has_table_privilege('anon', 'public.case_assignments', 'DELETE') as anon_delete_denied;

-- RPC ACL remains authenticated-only (PUBLIC and anon cannot execute it).
select
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute,
  not exists (
    select 1
    from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) as acl
    where acl.grantee = 0
      and acl.privilege_type = 'EXECUTE'
  ) as public_cannot_execute
from pg_proc as p
join pg_namespace as n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'assign_case_role'
  and pg_get_function_identity_arguments(p.oid) = 'uuid, text, uuid, text';
