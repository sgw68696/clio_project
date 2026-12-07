-- Read-only verification for Phase 3.2b operational checklists.
-- This script performs no INSERT, UPDATE, DELETE, or DDL.

-- Required tables, column definitions, and row-level security state.
select
  c.table_name,
  c.column_name,
  c.data_type,
  c.is_nullable,
  c.column_default,
  cls.relrowsecurity as row_level_security_enabled
from information_schema.columns as c
join pg_class as cls on cls.relname = c.table_name
join pg_namespace as ns on ns.oid = cls.relnamespace and ns.nspname = c.table_schema
where c.table_schema = 'public'
  and c.table_name in ('checklist_template_items', 'case_tasks', 'case_ops_events')
order by c.table_name, c.ordinal_position;

-- Constraints, indexes, and trigger inventory.
select conrelid::regclass as table_name, conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid in (
  to_regclass('public.checklist_template_items'),
  to_regclass('public.case_tasks'),
  to_regclass('public.case_ops_events')
)
order by table_name::text, conname;

select schemaname, tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('checklist_template_items', 'case_tasks', 'case_ops_events')
order by tablename, indexname;

select tgrelid::regclass as table_name, tgname, pg_get_triggerdef(oid) as definition
from pg_trigger
where tgrelid in (
  to_regclass('public.case_tasks'),
  to_regclass('public.case_ops_events')
)
  and not tgisinternal
order by table_name::text, tgname;

-- Direct table privileges: authenticated has SELECT only; anon, service_role,
-- and PUBLIC have no access. Authenticated clients receive no rows because the
-- SELECT policies require is_staff_mfa().
select
  table_name,
  has_table_privilege('authenticated', format('public.%I', table_name), 'SELECT') as authenticated_select_granted,
  not has_table_privilege('authenticated', format('public.%I', table_name), 'INSERT') as authenticated_insert_denied,
  not has_table_privilege('authenticated', format('public.%I', table_name), 'UPDATE') as authenticated_update_denied,
  not has_table_privilege('authenticated', format('public.%I', table_name), 'DELETE') as authenticated_delete_denied,
  not has_table_privilege('anon', format('public.%I', table_name), 'SELECT') as anon_select_denied,
  not has_table_privilege('service_role', format('public.%I', table_name), 'SELECT') as service_role_select_denied,
  not has_table_privilege('service_role', format('public.%I', table_name), 'INSERT') as service_role_insert_denied,
  not has_table_privilege('service_role', format('public.%I', table_name), 'UPDATE') as service_role_update_denied,
  not has_table_privilege('service_role', format('public.%I', table_name), 'DELETE') as service_role_delete_denied,
  not exists (
    select 1
    from aclexplode(coalesce(cls.relacl, acldefault('r', cls.relowner))) as acl
    where acl.grantee = 0
  ) as public_has_no_table_grants
from (values ('checklist_template_items'), ('case_tasks'), ('case_ops_events')) as t(table_name)
join pg_class as cls on cls.oid = to_regclass(format('public.%I', t.table_name));

-- RLS policies: each new table should have only the MFA staff SELECT policy,
-- and no direct write or client-read policy.
select policyname, tablename, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('checklist_template_items', 'case_tasks', 'case_ops_events')
order by tablename, policyname;

select table_name,
  exists (
    select 1 from pg_policies p
     where p.schemaname = 'public' and p.tablename = table_name
       and p.cmd = 'SELECT' and coalesce(p.qual, '') ilike '%is_staff_mfa%'
  ) as staff_mfa_read_policy_exists,
  not exists (
    select 1 from pg_policies p
     where p.schemaname = 'public' and p.tablename = table_name
       and p.cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
  ) as no_direct_write_policy
from (values ('checklist_template_items'), ('case_tasks'), ('case_ops_events')) as t(table_name);

-- RPC/helper signatures, security attributes, fixed search paths, and bodies.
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
    'normalize_service_tier',
    'generate_case_tasks',
    'add_case_task',
    'update_case_task',
    'touch_case_task_updated_at',
    'prevent_case_ops_event_mutation'
  )
order by p.proname;

-- RPC ACLs: authenticated may call the guarded write functions; anon and
-- PUBLIC may not. The RPC bodies enforce the required operational roles.
select
  p.proname,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_cannot_execute,
  not exists (
    select 1
    from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) as acl
    where acl.grantee = 0 and acl.privilege_type = 'EXECUTE'
  ) as public_cannot_execute
from pg_proc as p
join pg_namespace as n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('generate_case_tasks', 'add_case_task', 'update_case_task')
order by p.proname;

-- This file inspects the client-denying RLS policy but does not impersonate a
-- client. Confirm that case tasks, template items, and events return no rows
-- from an authenticated client session after setup.
