-- ═══════════════════════════════════════════════════════════════
-- DEPARTMENT TEST ACCOUNTS: one login per dashboard (STAGING / DEV ONLY)
--
-- Never run this on production. The repo's .env and linked project point
-- at production, which is also what `npm run dev` (localhost:3000) uses.
-- Run it on a staging or dev project that already has 20261207120000 and
-- 20261207130000 applied. Step 2 refuses to run if they are missing.
--
-- Before running:
--   1. Supabase Dashboard → Authentication → Users → Add user → Create new
--      user, once for each e-mail below. Tick "Auto Confirm User" and choose
--      the password yourself. Passwords are never stored in this repo.
--   2. To use other e-mails, change them in BOTH step 1 and step 2.
--
-- The SQL editor shows only the last result, so run one numbered step at a
-- time. Steps 1 and 3 are read-only. Step 2 changes data, in one
-- transaction: any error means nothing changed.
--
-- What step 2 sets up (it reuses the existing roles; nothing new):
--   Operations            → staff_access 'ops_manager' (full oversight)
--   Intake & Call Center  → staff_ops_roles 'intake_agent'
--   Document Preparation  → staff_ops_roles 'preparer'
--   Quality Control       → staff_ops_roles 'qc_reviewer'
--   Genie Gold Review     → staff_access 'owner'. Only the Owner approves, and
--                           only ONE active Owner may exist. If an Owner
--                           already exists it is kept unchanged, and Gold
--                           Review is tested with that Owner's login.
-- Existing grants (the Owner, Tosin's Operations access, anyone else's
-- roles) are never changed or removed.
-- ═══════════════════════════════════════════════════════════════

-- ── 1. Precheck (read-only) ────────────────────────────────────
-- Expect: migrations 'deployed', every account 'exists', and no
-- 'client account' warnings.
with wanted(department, email) as (values
  ('Operations',           'operations@dept.ldg.test'),
  ('Intake & Call Center', 'intake@dept.ldg.test'),
  ('Document Preparation', 'preparation@dept.ldg.test'),
  ('Quality Control',      'qc@dept.ldg.test'),
  ('Genie Gold Review',    'goldreview@dept.ldg.test'))
select w.department, w.email,
       case when u.id is null then 'MISSING: create it in Authentication → Users'
            else 'exists' end                                       as account,
       u.email_confirmed_at is not null                             as confirmed,
       u.raw_app_meta_data ->> 'role'                               as app_role,
       exists (select 1 from auth.mfa_factors f
                where f.user_id = u.id and f.status = 'verified')   as mfa_enrolled,
       case when exists (select 1 from public.clients c where c.user_id = u.id)
            then 'client account: do not use' end                   as warning,
       case when to_regclass('public.staff_access') is null
            then 'NOT deployed: apply the department migrations first'
            else 'deployed' end                                     as migrations
  from wanted w
  left join auth.users u on lower(u.email) = lower(w.email);

-- ── 2. Set up the five accounts (changes data) ─────────────────
do $$
declare
  -- Type STAGING after checking you are in the staging/dev project.
  c_confirm constant text := 'REPLACE_WITH_STAGING';
  c_accounts constant jsonb := jsonb_build_object(
    'operations',  'operations@dept.ldg.test',
    'intake',      'intake@dept.ldg.test',
    'preparation', 'preparation@dept.ldg.test',
    'qc',          'qc@dept.ldg.test',
    'gold_review', 'goldreview@dept.ldg.test');
  c_roles constant jsonb := jsonb_build_object(
    'intake', 'intake_agent', 'preparation', 'preparer', 'qc', 'qc_reviewer');
  v_ids jsonb := '{}'::jsonb;
  v_id uuid;
  v_owner uuid;
  v_gold uuid;
  v_ops uuid;
  r record;
begin
  if c_confirm <> 'STAGING' then
    raise exception 'Edit c_confirm to STAGING once you have checked this is not production. Nothing changed.';
  end if;
  if to_regclass('public.staff_access') is null or to_regprocedure('public.my_staff_profile()') is null then
    raise exception 'Department migrations 20261207120000/130000 are not applied here. Nothing changed.';
  end if;

  for r in select key, value from jsonb_each_text(c_accounts) loop
    select id into v_id from auth.users where lower(email) = lower(r.value);
    if v_id is null then
      raise exception 'Account % does not exist. Create it in Authentication → Users first. Nothing changed.', r.value;
    end if;
    if exists (select 1 from public.clients c where c.user_id = v_id) then
      raise exception '% is a client account. Use a separate staff e-mail. Nothing changed.', r.value;
    end if;
    if exists (select 1 from jsonb_each_text(v_ids) e where e.value = v_id::text) then
      raise exception 'Each department needs its own account (% is used twice). Nothing changed.', r.value;
    end if;
    v_ids := v_ids || jsonb_build_object(r.key, v_id);
  end loop;

  -- Admin portal login (the database recognises only 'admin').
  update auth.users
     set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
   where id in (select value::uuid from jsonb_each_text(v_ids))
     and coalesce(raw_app_meta_data ->> 'role', '') <> 'admin';

  -- Genie Gold Review = the Owner. Keep an existing Owner untouched.
  v_gold := (v_ids ->> 'gold_review')::uuid;
  select user_id into v_owner from public.staff_access where access_level = 'owner' and is_active;
  if v_owner is null then
    insert into public.staff_access (user_id, access_level, granted_by, note)
    values (v_gold, 'owner', null, 'staging test account: Genie Gold Review');
    insert into public.staff_role_events (actor_id, target_user_id, action, role, details)
    values (null, v_gold, 'access_granted', 'owner', jsonb_build_object('source', '20261208130000_dept_test_accounts.sql'));
    v_owner := v_gold;
    raise notice 'Genie Gold Review: % is now the Owner.', c_accounts ->> 'gold_review';
  elsif v_owner <> v_gold then
    raise notice 'An Owner already exists (%) and was kept. Gold Review approval is Owner-only, so test Gold Review with that login; % gets no access.',
      (select email from auth.users where id = v_owner), c_accounts ->> 'gold_review';
  end if;

  -- Operations = Operations Manager (alongside Tosin, never replacing).
  v_ops := (v_ids ->> 'operations')::uuid;
  if not exists (select 1 from public.staff_access where user_id = v_ops) then
    insert into public.staff_access (user_id, access_level, granted_by, note)
    values (v_ops, 'ops_manager', v_owner, 'staging test account: Operations');
    insert into public.staff_role_events (actor_id, target_user_id, action, role, details)
    values (v_owner, v_ops, 'access_granted', 'ops_manager', jsonb_build_object('source', '20261208130000_dept_test_accounts.sql'));
  elsif exists (select 1 from public.staff_access where user_id = v_ops and access_level = 'ops_manager' and not is_active) then
    update public.staff_access set is_active = true where user_id = v_ops;
    insert into public.staff_role_events (actor_id, target_user_id, action, role, details)
    values (v_owner, v_ops, 'access_granted', 'ops_manager', jsonb_build_object('source', '20261208130000_dept_test_accounts.sql'));
  end if;

  -- Intake, Preparation, QC: one department role each.
  for r in select key, value as role from jsonb_each_text(c_roles) loop
    v_id := (v_ids ->> r.key)::uuid;
    if exists (select 1 from public.staff_access where user_id = v_id and is_active) then
      raise exception '% already has Owner/Operations access, so it would see every department. Use another e-mail. Nothing changed.', c_accounts ->> r.key;
    end if;
    if not exists (select 1 from public.staff_ops_roles where user_id = v_id and role = r.role and is_active) then
      insert into public.staff_ops_roles (user_id, email, display_name, role, is_active, assigned_by)
      select u.id, u.email,
             coalesce(u.raw_user_meta_data ->> 'display_name', u.raw_user_meta_data ->> 'full_name', initcap(r.key) || ' test'),
             r.role, true, v_owner
        from auth.users u where u.id = v_id
      on conflict (user_id, role) do update set is_active = true;
      insert into public.staff_role_events (actor_id, target_user_id, action, role, details)
      values (v_owner, v_id, 'ops_role_granted', r.role, jsonb_build_object('source', '20261208130000_dept_test_accounts.sql'));
    end if;
  end loop;

  raise notice 'Done. Run step 3 to check.';
end $$;

-- ── 3. Verify (read-only) ──────────────────────────────────────
-- Expect for each row: app_role admin, the access/roles shown in the
-- header, expected_dashboard as listed. mfa_enrolled turns true after each
-- person's first login (the portal makes them enrol TOTP).
with wanted(department, email, expected_dashboard) as (values
  ('Operations',           'operations@dept.ldg.test',  '/admin/departments/operations'),
  ('Intake & Call Center', 'intake@dept.ldg.test',      '/admin/departments/intake'),
  ('Document Preparation', 'preparation@dept.ldg.test', '/admin/departments/preparation'),
  ('Quality Control',      'qc@dept.ldg.test',          '/admin/departments/qc'),
  ('Genie Gold Review',    'goldreview@dept.ldg.test',  '/admin/departments/gold_review'))
select w.department, w.email,
       u.raw_app_meta_data ->> 'role'                                         as app_role,
       a.access_level,
       (select string_agg(r.role, ', ' order by r.role)
          from public.staff_ops_roles r where r.user_id = u.id and r.is_active) as active_roles,
       exists (select 1 from auth.mfa_factors f
                where f.user_id = u.id and f.status = 'verified')             as mfa_enrolled,
       w.expected_dashboard,
       case
         when u.id is null then 'MISSING account'
         when coalesce(u.raw_app_meta_data ->> 'role', '') <> 'admin' then 'not admin'
         when w.department = 'Operations' and a.access_level is distinct from 'ops_manager' then 'expected ops_manager'
         when w.department = 'Genie Gold Review' and a.access_level is distinct from 'owner' then 'not the Owner: use the existing Owner login'
         when w.department in ('Intake & Call Center', 'Document Preparation', 'Quality Control')
              and (a.access_level is not null
                   or not exists (select 1 from public.staff_ops_roles r where r.user_id = u.id and r.is_active
                                    and r.role = case w.department when 'Intake & Call Center' then 'intake_agent'
                                                                   when 'Document Preparation' then 'preparer'
                                                                   else 'qc_reviewer' end))
           then 'wrong roles'
         else 'ok'
       end                                                                     as status
  from wanted w
  left join auth.users u on lower(u.email) = lower(w.email)
  left join public.staff_access a on a.user_id = u.id and a.is_active;

-- ── 4. Remove the test access later (optional, changes data) ───
-- Deactivates the test accounts' department roles and access. Role
-- history is kept. Delete the users themselves in Authentication → Users.
-- Uncomment to run:
-- update public.staff_ops_roles set is_active = false
--  where is_active and user_id in (select id from auth.users where email like '%@dept.ldg.test');
-- update public.staff_access set is_active = false
--  where is_active and user_id in (select id from auth.users where email like '%@dept.ldg.test');
