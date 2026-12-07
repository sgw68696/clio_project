-- Read-only verification queries for the Phase 3.1 staff operational roles.
-- This script intentionally performs no INSERT, UPDATE, DELETE, or DDL.

-- Table columns, constraints, and row security state.
select
  c.column_name,
  c.data_type,
  c.is_nullable,
  c.column_default,
  t.relrowsecurity as row_level_security_enabled
from information_schema.columns as c
join pg_class as t
  on t.relname = c.table_name
join pg_namespace as n
  on n.oid = t.relnamespace
 and n.nspname = c.table_schema
where c.table_schema = 'public'
  and c.table_name = 'staff_ops_roles'
order by c.ordinal_position;

-- Compact presence/gate checks. These inspect installed metadata only; they do
-- not impersonate a user or attempt any write.
select
  to_regclass('public.staff_ops_roles') is not null as table_exists,
  exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'staff_ops_roles'
      and cmd = 'INSERT'
      and coalesce(with_check, '') ilike '%is_staff_mfa%'
  ) as insert_requires_staff_mfa,
  exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'staff_ops_roles'
      and cmd = 'UPDATE'
      and coalesce(qual, '') ilike '%is_staff_mfa%'
      and coalesce(with_check, '') ilike '%is_staff_mfa%'
  ) as update_requires_staff_mfa,
  to_regprocedure('public.has_ops_role(text)') is not null as has_ops_role_exists,
  to_regprocedure('public.admin_assign_ops_role(text,text)') is not null as assign_rpc_exists,
  to_regprocedure('public.admin_deactivate_ops_role(uuid,text)') is not null as deactivate_rpc_exists;

-- Policies. Insert/update must be gated by the existing MFA helper; reads
-- allow an admin with MFA to see the role directory and staff to read own rows.
select
  policyname,
  cmd,
  roles,
  qual,
  with_check,
  case
    when cmd in ('INSERT', 'UPDATE')
      and coalesce(with_check, '') ilike '%is_staff_mfa%'
      then 'PASS: write policy checks existing MFA staff helper'
    when cmd = 'SELECT'
      then 'INFO: inspect row predicate; admin directory and own-row access expected'
    else 'CHECK: unexpected policy predicate'
  end as verification
from pg_policies
where schemaname = 'public'
  and tablename = 'staff_ops_roles'
order by policyname;

-- Function security attributes and definitions. The definitions should show
-- the MFA check and active role lookup, and SECURITY DEFINER with fixed paths.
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
    'has_ops_role',
    'admin_assign_ops_role',
    'admin_deactivate_ops_role'
  )
order by p.proname;

-- Function execute grants: authenticated should be granted access; PUBLIC and
-- anon should not. RLS/RPC checks enforce that non-admins cannot write.
select
  p.proname,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute,
  exists (
    select 1
    from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) as acl
    where acl.grantee = 0
      and acl.privilege_type = 'EXECUTE'
  ) as public_can_execute
from pg_proc as p
join pg_namespace as n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'has_ops_role',
    'admin_assign_ops_role',
    'admin_deactivate_ops_role'
  )
order by p.proname;

-- RLS policy inspection proves the write policies are bound to is_staff_mfa;
-- a successful/non-admin write simulation would require a write attempt and is
-- intentionally left to the manual application test, not this read-only file.
