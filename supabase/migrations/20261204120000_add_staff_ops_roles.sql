-- Phase 3.1 operational role assignments. This file is supplied for manual
-- execution by the project owner; Codex did not run it.
begin;

create table public.staff_ops_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null,
  role text not null check (role in ('preparer', 'qc_reviewer', 'approver')),
  is_active boolean not null default true,
  assigned_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint staff_ops_roles_user_role_key unique (user_id, role)
);

alter table public.staff_ops_roles enable row level security;

create policy staff_ops_roles_read
  on public.staff_ops_roles
  for select
  to authenticated
  using (
    (user_id = auth.uid() and public.is_staff_or_admin())
    or public.is_staff_mfa()
  );

create policy staff_ops_roles_admin_insert
  on public.staff_ops_roles
  for insert
  to authenticated
  with check (public.is_staff_mfa());

create policy staff_ops_roles_admin_update
  on public.staff_ops_roles
  for update
  to authenticated
  using (public.is_staff_mfa())
  with check (public.is_staff_mfa());

grant select, insert, update on public.staff_ops_roles to authenticated;
revoke all on public.staff_ops_roles from public, anon;

create or replace function public.has_ops_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $function$
  select coalesce(public.is_staff_mfa(), false)
     and p_role in ('preparer', 'qc_reviewer', 'approver')
     and exists (
       select 1
       from public.staff_ops_roles as r
       where r.user_id = auth.uid()
         and r.role = p_role
         and r.is_active
     );
$function$;

create or replace function public.admin_assign_ops_role(p_email text, p_role text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_user auth.users%rowtype;
  v_assignment public.staff_ops_roles%rowtype;
  v_display_name text;
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Admin access with verified MFA is required to manage operational roles.'
      using errcode = '42501';
  end if;

  if p_role is null or p_role not in ('preparer', 'qc_reviewer', 'approver') then
    raise exception 'Invalid operational role. Choose preparer, qc_reviewer, or approver.'
      using errcode = '22023';
  end if;

  if nullif(trim(p_email), '') is null then
    raise exception 'Enter the staff user email address.' using errcode = '22023';
  end if;

  select u.*
    into v_user
    from auth.users as u
   where lower(u.email) = lower(trim(p_email))
   limit 1;

  if not found then
    raise exception 'User not found for email: %', trim(p_email) using errcode = 'P0002';
  end if;

  if coalesce(v_user.raw_app_meta_data ->> 'role', 'client') <> 'admin' then
    raise exception 'User is not an admin staff account. Operational role assignment requires app_metadata.role = admin.'
      using errcode = '42501';
  end if;

  v_display_name := coalesce(
    nullif(trim(v_user.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(v_user.raw_user_meta_data ->> 'name'), ''),
    nullif(trim(v_user.raw_user_meta_data ->> 'full_name'), ''),
    v_user.email
  );

  insert into public.staff_ops_roles as existing (
    user_id, email, display_name, role, is_active, assigned_by
  ) values (
    v_user.id, v_user.email, v_display_name, p_role, true, auth.uid()
  )
  on conflict (user_id, role) do update
    set email = excluded.email,
        display_name = excluded.display_name,
        is_active = true,
        assigned_by = excluded.assigned_by
  returning * into v_assignment;

  return jsonb_build_object(
    'id', v_assignment.id,
    'user_id', v_assignment.user_id,
    'email', v_assignment.email,
    'display_name', v_assignment.display_name,
    'role', v_assignment.role,
    'is_active', v_assignment.is_active,
    'assigned_by', v_assignment.assigned_by,
    'created_at', v_assignment.created_at
  );
end;
$function$;

create or replace function public.admin_deactivate_ops_role(p_user_id uuid, p_role text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_assignment public.staff_ops_roles%rowtype;
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Admin access with verified MFA is required to manage operational roles.'
      using errcode = '42501';
  end if;

  if p_role is null or p_role not in ('preparer', 'qc_reviewer', 'approver') then
    raise exception 'Invalid operational role. Choose preparer, qc_reviewer, or approver.'
      using errcode = '22023';
  end if;

  update public.staff_ops_roles as r
     set is_active = false
   where r.user_id = p_user_id
     and r.role = p_role
     and r.is_active
  returning * into v_assignment;

  if not found then
    raise exception 'No active operational role assignment found for this user and role.'
      using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'id', v_assignment.id,
    'user_id', v_assignment.user_id,
    'email', v_assignment.email,
    'display_name', v_assignment.display_name,
    'role', v_assignment.role,
    'is_active', v_assignment.is_active,
    'assigned_by', v_assignment.assigned_by,
    'created_at', v_assignment.created_at
  );
end;
$function$;

revoke all on function public.has_ops_role(text) from public, anon;
revoke all on function public.admin_assign_ops_role(text, text) from public, anon;
revoke all on function public.admin_deactivate_ops_role(uuid, text) from public, anon;
grant execute on function public.has_ops_role(text) to authenticated;
grant execute on function public.admin_assign_ops_role(text, text) to authenticated;
grant execute on function public.admin_deactivate_ops_role(uuid, text) to authenticated;

commit;
