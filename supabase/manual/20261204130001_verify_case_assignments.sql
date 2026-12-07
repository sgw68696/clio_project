-- Read-only verification for Phase 3.2a case assignments.
-- This script performs no INSERT, UPDATE, DELETE, or DDL.

-- Table columns, constraints, index, trigger, and RLS state.
select
  c.column_name,
  c.data_type,
  c.is_nullable,
  c.column_default,
  t.relrowsecurity as row_level_security_enabled
from information_schema.columns as c
join pg_class as t on t.relname = c.table_name
join pg_namespace as n
  on n.oid = t.relnamespace
 and n.nspname = c.table_schema
where c.table_schema = 'public'
  and c.table_name = 'case_assignments'
order by c.ordinal_position;

select
  to_regclass('public.case_assignments') is not null as table_exists,
  to_regclass('public.case_assignments_one_active_role_per_matter_idx') is not null as active_role_unique_index_exists,
  exists (
    select 1 from pg_trigger
    where tgrelid = to_regclass('public.case_assignments')
      and tgname = 'case_assignments_independence_guard'
      and not tgisinternal
  ) as independence_trigger_exists;

-- ACLs: authenticated has SELECT only; anon, service_role, and PUBLIC have no
-- table access.
select
  has_table_privilege('authenticated', 'public.case_assignments', 'SELECT') as authenticated_select_granted,
  not has_table_privilege('authenticated', 'public.case_assignments', 'INSERT') as authenticated_insert_denied,
  not has_table_privilege('authenticated', 'public.case_assignments', 'UPDATE') as authenticated_update_denied,
  not has_table_privilege('authenticated', 'public.case_assignments', 'DELETE') as authenticated_delete_denied,
  not has_table_privilege('anon', 'public.case_assignments', 'SELECT') as anon_select_denied,
  not has_table_privilege('anon', 'public.case_assignments', 'INSERT') as anon_insert_denied,
  not has_table_privilege('anon', 'public.case_assignments', 'UPDATE') as anon_update_denied,
  not has_table_privilege('anon', 'public.case_assignments', 'DELETE') as anon_delete_denied,
  not has_table_privilege('service_role', 'public.case_assignments', 'SELECT') as service_role_select_denied,
  not has_table_privilege('service_role', 'public.case_assignments', 'INSERT') as service_role_insert_denied,
  not has_table_privilege('service_role', 'public.case_assignments', 'UPDATE') as service_role_update_denied,
  not has_table_privilege('service_role', 'public.case_assignments', 'DELETE') as service_role_delete_denied,
  not exists (
    select 1
    from aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) as acl
    where acl.grantee = 0
  ) as public_has_no_table_grants
from pg_class as c
join pg_namespace as n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'case_assignments';

-- RLS policy: staff-MFA SELECT only; no client read policy or direct write
-- policy should exist.
select
  policyname,
  cmd,
  roles,
  qual,
  with_check,
  cmd = 'SELECT'
    and coalesce(qual, '') ilike '%is_staff_mfa%'
    and with_check is null as staff_mfa_read_policy
from pg_policies
where schemaname = 'public'
  and tablename = 'case_assignments'
order by policyname;

select
  exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'case_assignments'
      and cmd = 'SELECT'
      and coalesce(qual, '') ilike '%is_staff_mfa%'
      and with_check is null
  ) as staff_mfa_select_policy_exists,
  not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'case_assignments'
      and cmd = 'SELECT'
      and coalesce(qual, '') not ilike '%is_staff_mfa%'
  ) as no_non_staff_read_policy,
  not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'case_assignments'
      and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
  ) as no_direct_write_policy;

-- Function signatures, security-definer state, fixed search paths, and bodies.
select
  p.proname,
  p.prosecdef as security_definer,
  p.provolatile as volatility,
  p.proconfig as function_settings,
  pg_get_function_arguments(p.oid) as arguments,
  pg_get_function_result(p.oid) as result,
  pg_get_functiondef(p.oid) as definition
from pg_proc as p
join pg_namespace as n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'assign_case_role',
    'unassign_case_role',
    'list_ops_staff',
    'enforce_case_assignment_independence'
  )
order by p.proname;

-- RPC execute grants: authenticated can call the protected functions; anon
-- and PUBLIC cannot. Function bodies enforce staff MFA and approver role where
-- required.
select
  p.proname,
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
  and p.proname in ('assign_case_role', 'unassign_case_role', 'list_ops_staff')
order by p.proname;

-- Authenticated clients share the SELECT grant but receive no rows because
-- is_staff_mfa() is false for them. Confirm that behavior manually with a
-- client login; this read-only script does not impersonate a client.
