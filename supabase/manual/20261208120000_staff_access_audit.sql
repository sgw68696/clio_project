-- ═══════════════════════════════════════════════════════════════
-- STAFF ACCESS AUDIT (read-only). Safe on production, staging or local.
--
-- Works BEFORE and AFTER the department-dashboard migrations
-- (20261207120000 / 20261207130000). It only needs the Phase 3 tables
-- staff_ops_roles and case_assignments, which are live today.
--
-- Supabase SQL editor shows only the LAST result, so run each numbered
-- query on its own. With psql all results print:
--   psql "$DB_URL" -X -f supabase/manual/20261208120000_staff_access_audit.sql
--
-- Output contains staff e-mails: do not commit or share the results.
-- Passwords are never readable (Supabase stores only hashes).
-- ═══════════════════════════════════════════════════════════════

-- ── 1. Staff accounts and their roles ──────────────────────────
-- ops_roles uses the live names: approver = Case Manager.
-- mfa_enrolled = false → this account sees no staff data (aal2 required).
-- app_role = 'staff' → can open the portal UI, but the database only
-- recognises 'admin', so it sees nothing.
select u.email,
       u.raw_app_meta_data ->> 'role'                              as app_role,
       coalesce(u.raw_user_meta_data ->> 'display_name',
                u.raw_user_meta_data ->> 'full_name')              as name,
       u.created_at::date                                          as created,
       u.last_sign_in_at,
       exists (select 1 from auth.mfa_factors f
                where f.user_id = u.id and f.status = 'verified')  as mfa_enrolled,
       (select string_agg(r.role || case when r.is_active then '' else ' (inactive)' end, ', ' order by r.role)
          from public.staff_ops_roles r where r.user_id = u.id)    as ops_roles,
       (select count(*) from public.case_assignments a
         where a.user_id = u.id and a.is_active)                   as active_case_assignments
  from auth.users u
 where u.raw_app_meta_data ->> 'role' in ('admin', 'staff')
    or exists (select 1 from public.staff_ops_roles r where r.user_id = u.id)
 order by u.email;

-- ── 2. Accounts per login role (catches unexpected values) ─────
select coalesce(raw_app_meta_data ->> 'role', '(none = client)') as app_role,
       count(*)                                                as accounts
  from auth.users
 group by 1
 order by 2 desc;

-- ── 3. Is the self-grant hole (S1) live? Is the department
--       migration deployed? ─────────────────────────────────────
-- If staff_ops_roles_admin_insert / _admin_update appear with
-- is_staff_mfa(), any MFA admin can grant themselves Approver today.
select 'policy'                      as kind,
       policyname                    as name,
       cmd,
       coalesce(with_check, qual)    as detail
  from pg_policies
 where schemaname = 'public' and tablename = 'staff_ops_roles'
union all
select 'department migration', 'staff_access table', null,
       case when to_regclass('public.staff_access') is null then 'NOT deployed' else 'deployed' end;

-- Owner / Operations Manager holders: see 20261208120001_dept_tables_inspect.sql
-- (runs only after the department migrations are deployed).
