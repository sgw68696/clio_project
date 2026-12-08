begin;

do $$
begin
  if to_regclass('public.staff_access') is null
     or to_regclass('public.staff_ops_roles') is null then
    raise exception 'Department migrations missing: staff_access/staff_ops_roles not found. Nothing changed.';
  end if;
end $$;

create temporary table _wanted_accounts_wanted_accounts (
  email text primary key,
  password text not null,
  display_name text not null,
  app_role text not null,
  access_level text,
  ops_role text,
  is_client boolean not null default false,
  client_display_name text,
  first_name text,
  last_name text
) on commit drop;

insert into _wanted_accounts
  (email, password, display_name, app_role, access_level, ops_role,
   is_client, client_display_name, first_name, last_name)
values
  ('goldreview@dept.ldg.test',  'Gold!Local2026#A',    'Gold Review (Owner)', 'admin',  'owner',       null,           false, null, null, null),
  ('operations@dept.ldg.test',  'Ops!Local2026#A',     'Operations Test',     'admin',  'ops_manager', null,           false, null, null, null),
  ('intake@dept.ldg.test',      'Intake!Local2026#A',  'Intake Test',         'admin',  null,          'intake_agent', false, null, null, null),
  ('preparation@dept.ldg.test', 'Prep!Local2026#A',    'Preparation Test',    'admin',  null,          'preparer',     false, null, null, null),
  ('qc@dept.ldg.test',          'QC!Local2026#A',      'QC Test',             'admin',  null,          'qc_reviewer',  false, null, null, null),
  ('client1@test.ldg.test',     'ClientOne!Local2026#A','Client One',         'client', null,          null,           true,  'Client One', 'Client', 'One'),
  ('client2@test.ldg.test',     'ClientTwo!Local2026#A','Client Two',         'client', null,          null,           true,  'Client Two', 'Client', 'Two');

create temporary table _created_users (
  user_id uuid primary key,
  email text not null
) on commit drop;

-- Create only missing auth.users
with missing as (
  select w.*
  from _wanted_accounts w
  where not exists (
    select 1 from auth.users u
    where lower(u.email) = lower(w.email)
  )
), inserted as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
  )
  select
    '00000000-0000-0000-0000-000000000000'::uuid,
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    w.email,
    extensions.crypt(w.password, extensions.gen_salt('bf', 10)),
    now(), now(), now(),
    jsonb_build_object(
      'provider', 'email',
      'providers', jsonb_build_array('email'),
      'role', w.app_role
    ),
    jsonb_build_object(
      'display_name', w.display_name,
      'email_verified', true
    ),
    false,
    false
  from missing w
  returning id, email
)
insert into _created_users (user_id, email)
select id, email from inserted;

-- Password identity for GoTrue login
insert into auth.identities (
  provider_id, user_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
select
  u.id::text,
  u.id,
  jsonb_build_object(
    'sub', u.id::text,
    'email', u.email,
    'email_verified', true,
    'phone_verified', false
  ),
  'email',
  now(), now(), now()
from auth.users u
join _wanted_accounts w on lower(w.email) = lower(u.email)
where not exists (
  select 1 from auth.identities i
  where i.user_id = u.id and i.provider = 'email'
);

-- Trigger creates a clients row for every auth user; remove it for new staff
delete from public.clients c
using _created_users cu
join _wanted_accounts w on lower(w.email) = lower(cu.email)
where c.user_id = cu.user_id
  and not w.is_client;

-- Client records
insert into public.clients (user_id, email, display_name, first_name, last_name)
select u.id, u.email, w.client_display_name, w.first_name, w.last_name
from auth.users u
join _wanted_accounts w on lower(w.email) = lower(u.email)
where w.is_client
on conflict (user_id) do update
set email = coalesce(public.clients.email, excluded.email),
    display_name = coalesce(public.clients.display_name, excluded.display_name),
    first_name = coalesce(public.clients.first_name, excluded.first_name),
    last_name = coalesce(public.clients.last_name, excluded.last_name),
    updated_at = now();

-- Keep app_metadata role correct for admin portals
update auth.users u
set raw_app_meta_data =
      coalesce(u.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object(
           'provider', 'email',
           'providers', jsonb_build_array('email'),
           'role', w.app_role
         ),
    updated_at = now()
from _wanted_accounts w
where lower(u.email) = lower(w.email)
  and coalesce(u.raw_app_meta_data ->> 'role', '') is distinct from w.app_role;

-- Owner: only one active owner allowed
do $$
declare
  v_gold uuid;
  v_owner uuid;
begin
  select u.id into v_gold
  from auth.users u
  where lower(u.email) = lower('goldreview@dept.ldg.test');

  select a.user_id into v_owner
  from public.staff_access a
  where a.access_level = 'owner' and a.is_active
  limit 1;

  if v_owner is null then
    insert into public.staff_access (user_id, access_level, granted_by, note)
    values (v_gold, 'owner', null, 'production test account: Genie Gold Review')
    on conflict (user_id) do update
      set access_level = 'owner',
          is_active = true,
          note = excluded.note,
          granted_at = now();
    raise notice 'Owner granted to goldreview@dept.ldg.test';
  elsif v_owner <> v_gold then
    raise notice 'Existing active owner % kept; goldreview was not granted owner.',
      (select email from auth.users where id = v_owner);
  end if;
end $$;

-- Operations manager
insert into public.staff_access (user_id, access_level, granted_by, note)
select
  u.id,
  'ops_manager',
  (select a.user_id from public.staff_access a
    where a.access_level = 'owner' and a.is_active limit 1),
  'production test account: Operations'
from auth.users u
where lower(u.email) = lower('operations@dept.ldg.test')
on conflict (user_id) do update
  set is_active = true,
      note = excluded.note
  where public.staff_access.access_level = 'ops_manager';

-- Department roles
insert into public.staff_ops_roles
  (user_id, email, display_name, role, is_active, assigned_by)
select
  u.id,
  u.email,
  w.display_name,
  w.ops_role,
  true,
  (select a.user_id from public.staff_access a
    where a.access_level = 'owner' and a.is_active limit 1)
from auth.users u
join _wanted_accounts w on lower(w.email) = lower(u.email)
where w.ops_role is not null
  and not exists (
    select 1 from public.staff_access a
    where a.user_id = u.id and a.is_active
  )
on conflict (user_id, role) do update
  set email = excluded.email,
      display_name = excluded.display_name,
      is_active = true,
      assigned_by = coalesce(public.staff_ops_roles.assigned_by, excluded.assigned_by);

-- Final result
select
  w.email,
  u.id is not null as user_exists,
  u.email_confirmed_at is not null as confirmed,
  case
    when u.encrypted_password is null then null
    else extensions.crypt(w.password, u.encrypted_password) = u.encrypted_password
  end as password_matches,
  u.raw_app_meta_data ->> 'role' as app_role,
  a.access_level,
  r.role as ops_role,
  c.user_id is not null as client_row
from _wanted_accounts w
left join auth.users u on lower(u.email) = lower(w.email)
left join public.staff_access a on a.user_id = u.id and a.is_active
left join public.staff_ops_roles r on r.user_id = u.id and r.is_active
left join public.clients c on c.user_id = u.id
order by w.email;

commit;


----------

update auth.users
set confirmation_token        = coalesce(confirmation_token, ''),
    recovery_token            = coalesce(recovery_token, ''),
    email_change_token_current = coalesce(email_change_token_current, ''),
    email_change_token_new    = coalesce(email_change_token_new, ''),
    email_change              = coalesce(email_change, ''),
    phone_change_token        = coalesce(phone_change_token, ''),
    phone_change              = coalesce(phone_change, ''),
    reauthentication_token    = coalesce(reauthentication_token, ''),
    updated_at                = now()
where lower(email) in (
  'goldreview@dept.ldg.test',
  'operations@dept.ldg.test',
  'intake@dept.ldg.test',
  'preparation@dept.ldg.test',
  'qc@dept.ldg.test',
  'client1@test.ldg.test',
  'client2@test.ldg.test'
)
and (
  confirmation_token is null
  or recovery_token is null
  or email_change_token_current is null
  or email_change_token_new is null
  or email_change is null
  or phone_change_token is null
  or phone_change is null
  or reauthentication_token is null
);