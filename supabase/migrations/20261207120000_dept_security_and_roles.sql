-- ═══════════════════════════════════════════════════════════════
-- DEPARTMENT DASHBOARDS — SECURITY, ROLES AND CASE SCOPING (Scope A)
--
-- STAGING FIRST. Do not apply to production until Gate Zero has
-- confirmed which Phase 3 migrations (20261204*) are live, and the
-- owner has signed the Staff Mapping Report.
--
-- What this changes:
--   S1  staff_ops_roles can no longer be written directly; role grants go
--       through RPCs with a no-self-grant / no-escalation matrix.
--   S2  case data is visible to the Owner, the Operations Manager, or a
--       staff member actively assigned to that case. Nothing else.
--   S3  journey_stages INSERT is revoked; record_journey_stage is now
--       SECURITY DEFINER, scoped, and the approval / delivery stages are
--       owner-only (and blocked for department-workflow cases).
--   S4  every aal1 "admin_read" policy is dropped.
--   S5  clients read their journey through client_journey_stages(), which
--       never returns notes, updated_by or internal details. Internal notes
--       live in case_internal_notes, which clients cannot read at all.
--   S6  the Preparer and the QC Reviewer must be different people, both at
--       assignment time and at review time.
--   S10 assignment changes are written to case_ops_events.
--
-- NO ONE IS PROMOTED BY THIS MIGRATION. After it runs, every admin account
-- that has no staff_access row and no case assignment sees no case data.
-- The owner is bootstrapped by supabase/manual/20261207120003_bootstrap_owner.sql
-- (service role, owner-approved email only).
-- ═══════════════════════════════════════════════════════════════
begin;
alter table public.journey_stages
  add column if not exists exited_at timestamptz null;
-- ── 1. Access levels (owner / ops_manager) ─────────────────────
create table public.staff_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  access_level text not null check (access_level in ('owner', 'ops_manager')),
  is_active boolean not null default true,
  granted_by uuid references auth.users(id),
  granted_at timestamptz not null default now(),
  note text
);
create unique index staff_access_single_active_owner_idx
  on public.staff_access ((true)) where access_level = 'owner' and is_active;

create table public.staff_role_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  target_user_id uuid not null,
  action text not null,
  role text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.prevent_staff_role_event_mutation()
returns trigger language plpgsql set search_path = public, pg_temp as $function$
begin
  raise exception 'Staff role events are append-only.' using errcode = '55000';
end;
$function$;
create trigger staff_role_events_no_update before update on public.staff_role_events
  for each row execute function public.prevent_staff_role_event_mutation();
create trigger staff_role_events_no_delete before delete on public.staff_role_events
  for each row execute function public.prevent_staff_role_event_mutation();

alter table public.staff_access enable row level security;
alter table public.staff_role_events enable row level security;
revoke all on table public.staff_access from public, anon, authenticated;
revoke all on table public.staff_role_events from public, anon, authenticated;
grant select on table public.staff_access to authenticated;
grant select on table public.staff_role_events to authenticated;

-- ── 2. Intake Agent joins the operational roles ────────────────
alter table public.staff_ops_roles drop constraint staff_ops_roles_role_check;
alter table public.staff_ops_roles add constraint staff_ops_roles_role_check
  check (role in ('intake_agent', 'preparer', 'qc_reviewer', 'approver'));
alter table public.case_assignments drop constraint case_assignments_role_check;
alter table public.case_assignments add constraint case_assignments_role_check
  check (role in ('intake_agent', 'preparer', 'qc_reviewer', 'approver'));

-- Workflow columns. NULL ops_state / workflow_version 1 = legacy journey case,
-- untouched. Only start_case_workflow (next migration) moves a case to v2.
-- Not in any authenticated column grant: only SECURITY DEFINER RPCs write them.
alter table public.matters
  add column workflow_version smallint not null default 1,
  add column ops_state text null,
  add column ops_state_changed_at timestamptz null;
alter table public.matters add constraint matters_ops_state_check
  check (ops_state is null or ops_state in
    ('intake', 'preparation', 'qc', 'gold_review', 'released', 'completed'));
alter table public.matters add constraint matters_workflow_version_check
  check (workflow_version in (1, 2) and ((workflow_version = 2) = (ops_state is not null)));

-- ── 3. Permission helpers ──────────────────────────────────────
-- Every helper starts from is_staff_mfa(): an admin account at aal2.
create or replace function public.staff_access_level()
returns text language sql stable security definer set search_path = public, pg_temp as $function$
  select case when coalesce(public.is_staff_mfa(), false) then (
    select a.access_level from public.staff_access as a
     where a.user_id = auth.uid() and a.is_active
  ) end;
$function$;

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public, pg_temp as $function$
  select coalesce(public.staff_access_level() = 'owner', false);
$function$;

create or replace function public.is_ops_manager()
returns boolean language sql stable security definer set search_path = public, pg_temp as $function$
  select coalesce(public.staff_access_level() = 'ops_manager', false);
$function$;

create or replace function public.has_full_case_access()
returns boolean language sql stable security definer set search_path = public, pg_temp as $function$
  select coalesce(public.staff_access_level() in ('owner', 'ops_manager'), false);
$function$;

-- Active assignment AND the person still holds that operational role.
-- Deactivating someone's role removes their case access immediately.
create or replace function public.is_case_assignee(p_matter_id uuid, p_role text default null)
returns boolean language sql stable security definer set search_path = public, pg_temp as $function$
  select coalesce(public.is_staff_mfa(), false) and exists (
    select 1
      from public.case_assignments as a
      join public.staff_ops_roles as r
        on r.user_id = a.user_id and r.role = a.role and r.is_active
     where a.matter_id = p_matter_id
       and a.user_id = auth.uid()
       and a.is_active
       and (p_role is null or a.role = p_role)
  );
$function$;

create or replace function public.can_access_matter(p_matter_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $function$
  select p_matter_id is not null
     and (public.has_full_case_access() or public.is_case_assignee(p_matter_id));
$function$;

-- Assign staff, run the checklist, add documents on a case.
create or replace function public.can_manage_case(p_matter_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $function$
  select p_matter_id is not null
     and (public.has_full_case_access() or public.is_case_assignee(p_matter_id, 'approver'));
$function$;

create or replace function public.my_staff_profile()
returns jsonb language sql stable security definer set search_path = public, pg_temp as $function$
  select jsonb_build_object(
    'user_id', auth.uid(),
    'mfa_verified', coalesce(public.is_staff_mfa(), false),
    'access_level', public.staff_access_level(),
    'ops_roles', coalesce((
      select jsonb_agg(r.role order by r.role)
        from public.staff_ops_roles as r
       where r.user_id = auth.uid() and r.is_active
         and coalesce(public.is_staff_mfa(), false)
    ), '[]'::jsonb)
  );
$function$;

create policy staff_access_read on public.staff_access for select to authenticated
  using ((user_id = auth.uid() and public.is_staff_mfa()) or public.has_full_case_access());
create policy staff_role_events_read on public.staff_role_events for select to authenticated
  using (public.has_full_case_access());

-- ── 4. S1: no direct writes to staff_ops_roles ─────────────────
drop policy if exists staff_ops_roles_admin_insert on public.staff_ops_roles;
drop policy if exists staff_ops_roles_admin_update on public.staff_ops_roles;
revoke insert, update, delete on public.staff_ops_roles from authenticated;

create or replace function public.has_ops_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $function$
  select coalesce(public.is_staff_mfa(), false)
     and p_role in ('intake_agent', 'preparer', 'qc_reviewer', 'approver')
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
  if coalesce(public.has_full_case_access(), false) is not true then
    raise exception 'Only the Owner or the Operations Manager (with verified MFA) can manage operational roles.'
      using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('intake_agent', 'preparer', 'qc_reviewer', 'approver') then
    raise exception 'Invalid operational role. Choose intake_agent, preparer, qc_reviewer, or approver.'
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
  if v_user.id = auth.uid() then
    raise exception 'You cannot grant an operational role to yourself.' using errcode = '42501';
  end if;
  if p_role = 'approver' and not public.is_owner() then
    raise exception 'Only the Owner can grant the Case Manager role.' using errcode = '42501';
  end if;
  if not public.is_owner() and exists (
    select 1 from public.staff_access as a where a.user_id = v_user.id and a.is_active
  ) then
    raise exception 'Only the Owner can change the roles of the Owner or an Operations Manager.' using errcode = '42501';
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
  insert into public.staff_role_events (actor_id, target_user_id, action, role, details)
  values (auth.uid(), v_user.id, 'ops_role_granted', p_role, jsonb_build_object('email', v_user.email));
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
  if coalesce(public.has_full_case_access(), false) is not true then
    raise exception 'Only the Owner or the Operations Manager (with verified MFA) can manage operational roles.'
      using errcode = '42501';
  end if;
  if p_role = 'approver' and not public.is_owner() then
    raise exception 'Only the Owner can remove the Case Manager role.' using errcode = '42501';
  end if;
  if not public.is_owner() and p_user_id is distinct from auth.uid() and exists (
    select 1 from public.staff_access as a where a.user_id = p_user_id and a.is_active
  ) then
    raise exception 'Only the Owner can change the roles of the Owner or an Operations Manager.' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('intake_agent', 'preparer', 'qc_reviewer', 'approver') then
    raise exception 'Invalid operational role. Choose intake_agent, preparer, qc_reviewer, or approver.'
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
  insert into public.staff_role_events (actor_id, target_user_id, action, role, details)
  values (auth.uid(), p_user_id, 'ops_role_deactivated', p_role, '{}'::jsonb);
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


-- Owner-only: grant or remove Operations Manager. Nobody can grant 'owner'
-- through the app; the owner row is created by the manual bootstrap script.
create or replace function public.owner_set_staff_access(p_email text, p_access_level text, p_active boolean default true)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $function$
declare
  v_user auth.users%rowtype;
begin
  if not public.is_owner() then
    raise exception 'Only the Owner (with verified MFA) can manage Operations Manager access.' using errcode = '42501';
  end if;
  if p_access_level is distinct from 'ops_manager' then
    raise exception 'Only the ops_manager access level can be granted in the app.' using errcode = '42501';
  end if;
  select u.* into v_user from auth.users as u where lower(u.email) = lower(btrim(p_email)) limit 1;
  if not found then
    raise exception 'User not found for email: %', btrim(p_email) using errcode = 'P0002';
  end if;
  if v_user.id = auth.uid() then
    raise exception 'You cannot change your own access level.' using errcode = '42501';
  end if;
  if coalesce(v_user.raw_app_meta_data ->> 'role', 'client') <> 'admin' then
    raise exception 'User is not an admin staff account.' using errcode = '42501';
  end if;
  if exists (select 1 from public.staff_access where user_id = v_user.id and access_level = 'owner') then
    raise exception 'The Owner access level cannot be changed in the app.' using errcode = '42501';
  end if;
  insert into public.staff_access (user_id, access_level, is_active, granted_by, granted_at)
  values (v_user.id, 'ops_manager', coalesce(p_active, true), auth.uid(), now())
  on conflict (user_id) do update
    set is_active = excluded.is_active, granted_by = excluded.granted_by, granted_at = excluded.granted_at;
  insert into public.staff_role_events (actor_id, target_user_id, action, role, details)
  values (auth.uid(), v_user.id,
          case when coalesce(p_active, true) then 'access_granted' else 'access_revoked' end,
          'ops_manager', jsonb_build_object('email', v_user.email));
  return jsonb_build_object('user_id', v_user.id, 'email', v_user.email,
                            'access_level', 'ops_manager', 'is_active', coalesce(p_active, true));
end;
$function$;

-- Team page: who holds what. Owner / ops manager only.
create or replace function public.list_staff_team()
returns table (user_id uuid, email text, display_name text, access_level text, ops_roles text[])
language plpgsql stable security definer set search_path = public, pg_temp as $function$
begin
  if not public.has_full_case_access() then
    raise exception 'Only the Owner or the Operations Manager can view the team.' using errcode = '42501';
  end if;
  return query
  select u.id, u.email::text,
         coalesce(max(r.display_name), u.email)::text,
         max(a.access_level) filter (where a.is_active)::text,
         coalesce(array_agg(distinct r.role) filter (where r.is_active), array[]::text[])
    from auth.users as u
    left join public.staff_ops_roles as r on r.user_id = u.id
    left join public.staff_access as a on a.user_id = u.id
   where coalesce(u.raw_app_meta_data ->> 'role', '') = 'admin'
   group by u.id, u.email
   order by 3;
end;
$function$;

create or replace function public.assign_case_role(
  p_matter_id uuid,
  p_role text,
  p_user_id uuid,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_assignment_id uuid;
begin
  if coalesce(public.can_manage_case(p_matter_id), false) is not true then
    raise exception 'The Owner, the Operations Manager or the assigned Case Manager (with verified MFA) is required to manage case assignments.'
      using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('intake_agent', 'preparer', 'qc_reviewer', 'approver') then
    raise exception 'Invalid case role. Choose intake_agent, preparer, qc_reviewer, or approver.'
      using errcode = '22023';
  end if;
  perform 1
    from public.matters
   where id = p_matter_id
   for update;
  if not found then
    raise exception 'Matter not found.' using errcode = 'P0002';
  end if;
  if p_user_id is null or not exists (
    select 1
      from public.staff_ops_roles as ops
     where ops.user_id = p_user_id
       and ops.role = p_role
       and ops.is_active
  ) then
    raise exception 'The selected user does not hold an active % operational role.', p_role
      using errcode = '23514';
  end if;
  if p_role = 'approver' and not public.has_full_case_access() then
    raise exception 'Only the Owner or the Operations Manager can assign the Case Manager.' using errcode = '42501';
  end if;
  -- S6: the Preparer and the QC Reviewer must be different people.
  if p_role in ('preparer', 'qc_reviewer') and exists (
    select 1 from public.case_assignments as other
     where other.matter_id = p_matter_id and other.user_id = p_user_id and other.is_active
       and other.role in ('preparer', 'qc_reviewer') and other.role <> p_role
  ) then
    raise exception 'The Preparer and the QC Reviewer must be different people on the same case.'
      using errcode = '23514';
  end if;
  update public.case_assignments as assignment
     set is_active = false,
         ended_at = now(),
         ended_by = auth.uid()
   where assignment.matter_id = p_matter_id
     and assignment.role = p_role
     and assignment.is_active;
  insert into public.case_assignments (
    matter_id, role, user_id, notes, assigned_by, assigned_at, is_active
  ) values (
    p_matter_id, p_role, p_user_id, nullif(trim(p_notes), ''), auth.uid(), now(), true
  )
  returning id into v_assignment_id;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (p_matter_id, 'case_role_assigned', 'case_assignment', v_assignment_id, auth.uid(),
          jsonb_build_object('role', p_role, 'user_id', p_user_id));
  return v_assignment_id;
end;
$function$;

create or replace function public.unassign_case_role(p_matter_id uuid, p_role text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_assignment_id uuid;
begin
  if coalesce(public.can_manage_case(p_matter_id), false) is not true then
    raise exception 'The Owner, the Operations Manager or the assigned Case Manager (with verified MFA) is required to manage case assignments.'
      using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('intake_agent', 'preparer', 'qc_reviewer', 'approver') then
    raise exception 'Invalid case role. Choose intake_agent, preparer, qc_reviewer, or approver.'
      using errcode = '22023';
  end if;
  perform 1
    from public.matters
   where id = p_matter_id
   for update;
  if not found then
    raise exception 'Matter not found.' using errcode = 'P0002';
  end if;
  if p_role = 'approver' and not public.has_full_case_access() then
    raise exception 'Only the Owner or the Operations Manager can remove the Case Manager.' using errcode = '42501';
  end if;
  update public.case_assignments as assignment
     set is_active = false,
         ended_at = now(),
         ended_by = auth.uid()
   where assignment.matter_id = p_matter_id
     and assignment.role = p_role
     and assignment.is_active
  returning id into v_assignment_id;
  if not found then
    raise exception 'No active assignment exists for this matter and role.'
      using errcode = 'P0002';
  end if;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (p_matter_id, 'case_role_unassigned', 'case_assignment', v_assignment_id, auth.uid(),
          jsonb_build_object('role', p_role));
  return v_assignment_id;
end;
$function$;

create or replace function public.list_ops_staff(p_role text)
returns table (user_id uuid, email text, display_name text)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $function$
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to list operational staff.'
      using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('intake_agent', 'preparer', 'qc_reviewer', 'approver') then
    raise exception 'Invalid operational role. Choose intake_agent, preparer, qc_reviewer, or approver.'
      using errcode = '22023';
  end if;
  return query
  select ops.user_id, ops.email, ops.display_name
    from public.staff_ops_roles as ops
   where ops.role = p_role
     and ops.is_active
   order by ops.display_name, ops.email;
  return;
end;
$function$;

create or replace function public.generate_case_tasks(p_matter_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_service_tier text;
  v_fw001_requested boolean;
  v_created_count integer := 0;
begin
  if coalesce(public.can_manage_case(p_matter_id), false) is not true then
    raise exception 'The Owner, the Operations Manager or the assigned Case Manager (with verified MFA) is required to generate a checklist.'
      using errcode = '42501';
  end if;
  select m.service_tier, m.fw001_requested
    into v_service_tier, v_fw001_requested
    from public.matters as m
   where m.id = p_matter_id
   for update;
  if not found then
    raise exception 'Matter not found.' using errcode = 'P0002';
  end if;
  v_service_tier := public.normalize_service_tier(v_service_tier);
  if v_service_tier is null then
    raise exception 'This case has no recognized service tier. Set its package before generating the checklist.'
      using errcode = '22023';
  end if;
  insert into public.case_tasks (
    matter_id, template_item_id, title, category, sort_order, required_role,
    owner_user_id
  )
  select
    p_matter_id,
    template.id,
    template.title,
    template.category,
    template.sort_order,
    template.default_role,
    assignment.user_id
  from public.checklist_template_items as template
  left join lateral (
    select ca.user_id
      from public.case_assignments as ca
     where ca.matter_id = p_matter_id
       and ca.role = template.default_role
       and ca.is_active
     order by ca.assigned_at desc
     limit 1
  ) as assignment on true
  where template.is_active
    and v_service_tier = any(template.applies_tiers)
    and (
      template.condition = 'always'
      or (template.condition = 'fw001' and v_fw001_requested is true)
    )
  on conflict (matter_id, template_item_id)
    where template_item_id is not null
    do nothing;
  get diagnostics v_created_count = row_count;
  insert into public.case_ops_events (
    matter_id, event_type, entity_type, entity_id, actor_id, details
  ) values (
    p_matter_id,
    'checklist_generated',
    'case',
    p_matter_id,
    auth.uid(),
    jsonb_build_object(
      'created_count', v_created_count,
      'service_tier', v_service_tier,
      'fw001_requested', v_fw001_requested
    )
  );
  return v_created_count;
end;
$function$;

create or replace function public.add_case_task(
  p_matter_id uuid,
  p_title text,
  p_category text,
  p_owner uuid default null,
  p_due date default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_task_id uuid;
  v_sort_order integer;
begin
  if coalesce(public.can_manage_case(p_matter_id), false) is not true then
    raise exception 'The Owner, the Operations Manager or the assigned Case Manager (with verified MFA) is required to add a checklist task.'
      using errcode = '42501';
  end if;
  perform 1 from public.matters where id = p_matter_id for update;
  if not found then
    raise exception 'Matter not found.' using errcode = 'P0002';
  end if;
  if nullif(btrim(p_title), '') is null then
    raise exception 'Task title is required.' using errcode = '22023';
  end if;
  if p_category is null or p_category not in ('Intake', 'Preparation', 'QC', 'Approval', 'Delivery', 'Filing', 'Closure') then
    raise exception 'Choose a valid task category.' using errcode = '22023';
  end if;
  if p_owner is not null and not exists (
    select 1 from public.staff_ops_roles as ops
     where ops.user_id = p_owner and ops.is_active
  ) then
    raise exception 'The selected owner does not hold an active operational role.' using errcode = '23514';
  end if;
  select coalesce(max(task.sort_order), 0) + 1
    into v_sort_order
    from public.case_tasks as task
   where task.matter_id = p_matter_id
     and task.category = p_category;
  insert into public.case_tasks (
    matter_id, title, category, sort_order, owner_user_id, due_date, created_by
  ) values (
    p_matter_id, btrim(p_title), p_category, v_sort_order, p_owner, p_due, auth.uid()
  ) returning id into v_task_id;
  insert into public.case_ops_events (
    matter_id, event_type, entity_type, entity_id, actor_id, details
  ) values (
    p_matter_id, 'task_created', 'case_task', v_task_id, auth.uid(),
    jsonb_build_object(
      'title', btrim(p_title), 'category', p_category,
      'owner_user_id', p_owner, 'due_date', p_due
    )
  );
  return v_task_id;
end;
$function$;

create or replace function public.update_case_task(p_task_id uuid, p_patch jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_task public.case_tasks%rowtype;
  v_updated public.case_tasks%rowtype;
  v_is_approver boolean;
  v_has_active_ops_role boolean;
  v_new_status text;
  v_new_owner uuid;
  v_key text;
  v_before jsonb := '{}'::jsonb;
  v_after jsonb := '{}'::jsonb;
  v_changed_fields jsonb := '[]'::jsonb;
  v_before_row jsonb;
  v_after_row jsonb;
  v_event_type text := 'task_updated';
  v_allowed_keys text[] := array[
    'status', 'owner_user_id', 'due_date', 'blocker_note',
    'completion_note', 'evidence_ref'
  ];
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to update checklist tasks.'
      using errcode = '42501';
  end if;
  select exists (
    select 1 from public.staff_ops_roles as ops
     where ops.user_id = auth.uid() and ops.is_active
  ) into v_has_active_ops_role;
  if not v_has_active_ops_role and not coalesce(public.has_full_case_access(), false) then
    raise exception 'An active operational role is required to update checklist tasks.'
      using errcode = '42501';
  end if;
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' or p_patch = '{}'::jsonb then
    raise exception 'Provide at least one checklist field to update.' using errcode = '22023';
  end if;
  for v_key in select jsonb_object_keys(p_patch) loop
    if not (v_key = any(v_allowed_keys)) then
      raise exception 'Unsupported checklist field: %', v_key using errcode = '22023';
    end if;
  end loop;
  select task.* into v_task
    from public.case_tasks as task
   where task.id = p_task_id
   for update;
  if not found then
    raise exception 'Checklist task not found.' using errcode = 'P0002';
  end if;
  v_is_approver := coalesce(public.can_manage_case(v_task.matter_id), false);
  if not v_is_approver and not exists (
    select 1 from public.case_assignments as assignment
     where assignment.matter_id = v_task.matter_id
       and assignment.user_id = auth.uid()
       and assignment.is_active
  ) then
    raise exception 'You must be an active assignee on this case or an approver to update its checklist.'
      using errcode = '42501';
  end if;
  v_new_status := case when p_patch ? 'status' then p_patch ->> 'status' else v_task.status end;
  if p_patch ? 'status' and (
    v_new_status is null
    or v_new_status not in ('not_started', 'in_progress', 'blocked', 'done', 'cancelled')
  ) then
    raise exception 'Choose a valid task status.' using errcode = '22023';
  end if;
  if v_task.status = 'done' and p_patch ? 'status'
     and v_new_status <> 'done' and not v_is_approver then
    raise exception 'Only an approver can move a completed task back to another status.'
      using errcode = '42501';
  end if;
  if p_patch ? 'status' and v_new_status = 'done' and v_task.required_role is not null
     and not exists (
       select 1 from public.case_assignments as assignment
        where assignment.matter_id = v_task.matter_id
          and assignment.role = v_task.required_role
          and assignment.user_id = auth.uid()
          and assignment.is_active
     ) then
    raise exception 'Only the active % assigned to this case can mark this task done.', v_task.required_role
      using errcode = '42501';
  end if;
  if v_new_status = 'blocked'
     and nullif(btrim(case when p_patch ? 'blocker_note' then p_patch ->> 'blocker_note' else v_task.blocker_note end), '') is null then
    raise exception 'Add a blocker note before setting this task to blocked.' using errcode = '23514';
  end if;
  if v_new_status = 'cancelled'
     and nullif(btrim(case when p_patch ? 'completion_note' then p_patch ->> 'completion_note' else v_task.completion_note end), '') is null then
    raise exception 'Add a cancellation reason in the completion note before cancelling this task.' using errcode = '23514';
  end if;
  v_new_owner := case
    when p_patch ? 'owner_user_id' then nullif(p_patch ->> 'owner_user_id', '')::uuid
    else v_task.owner_user_id
  end;
  if p_patch ? 'owner_user_id'
     and v_new_owner is distinct from v_task.owner_user_id
     and v_new_owner is not null
     and not exists (
       select 1 from public.staff_ops_roles as ops
        where ops.user_id = v_new_owner and ops.is_active
     ) then
    raise exception 'A new task owner must hold an active operational role.' using errcode = '23514';
  end if;
  v_before_row := to_jsonb(v_task);
  update public.case_tasks as task
     set status = case when p_patch ? 'status' then p_patch ->> 'status' else task.status end,
         owner_user_id = case when p_patch ? 'owner_user_id' then v_new_owner else task.owner_user_id end,
         due_date = case when p_patch ? 'due_date' then nullif(p_patch ->> 'due_date', '')::date else task.due_date end,
         blocker_note = case when p_patch ? 'blocker_note' then p_patch ->> 'blocker_note' else task.blocker_note end,
         completion_note = case when p_patch ? 'completion_note' then p_patch ->> 'completion_note' else task.completion_note end,
         evidence_ref = case when p_patch ? 'evidence_ref' then p_patch ->> 'evidence_ref' else task.evidence_ref end,
         completed_by = case
           when p_patch ? 'status' and v_new_status is distinct from task.status and v_new_status = 'done' then auth.uid()
           when p_patch ? 'status' and v_new_status is distinct from task.status and task.status = 'done' then null
           else task.completed_by
         end,
         completed_at = case
           when p_patch ? 'status' and v_new_status is distinct from task.status and v_new_status = 'done' then now()
           when p_patch ? 'status' and v_new_status is distinct from task.status and task.status = 'done' then null
           else task.completed_at
         end
   where task.id = p_task_id
  returning task.* into v_updated;
  v_after_row := to_jsonb(v_updated);
  for v_key in select jsonb_object_keys(p_patch) loop
    if (v_before_row -> v_key) is distinct from (v_after_row -> v_key) then
      v_before := v_before || jsonb_build_object(v_key, v_before_row -> v_key);
      v_after := v_after || jsonb_build_object(v_key, v_after_row -> v_key);
      v_changed_fields := v_changed_fields || jsonb_build_array(v_key);
    end if;
  end loop;
  if v_task.status is distinct from v_updated.status
     and (v_task.status = 'done' or v_updated.status = 'done') then
    foreach v_key in array array['completed_by', 'completed_at'] loop
      v_before := v_before || jsonb_build_object(v_key, v_before_row -> v_key);
      v_after := v_after || jsonb_build_object(v_key, v_after_row -> v_key);
      v_changed_fields := v_changed_fields || jsonb_build_array(v_key);
    end loop;
  end if;
  if jsonb_array_length(v_changed_fields) = 0 then
    return p_task_id;
  end if;
  if v_task.owner_user_id is distinct from v_updated.owner_user_id then
    v_event_type := 'task_owner_changed';
  end if;
  insert into public.case_ops_events (
    matter_id, event_type, entity_type, entity_id, actor_id, details
  ) values (
    v_task.matter_id, v_event_type, 'case_task', p_task_id, auth.uid(),
    jsonb_build_object(
      'before', v_before,
      'after', v_after,
      'changed_fields', v_changed_fields
    )
  );
  return p_task_id;
end;
$function$;

create or replace function public.add_case_document(
  p_matter_id uuid,
  p_name text,
  p_form_code text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_document_id uuid;
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to add a case document.' using errcode = '42501';
  end if;
  if not coalesce(public.can_manage_case(p_matter_id), false)
     and not exists (
       select 1 from public.case_assignments as assignment
        where assignment.matter_id = p_matter_id
          and assignment.user_id = auth.uid()
          and assignment.role = 'preparer'
          and assignment.is_active
     ) then
    raise exception 'An active Preparer assignment or Approver operational role is required to add a case document.' using errcode = '42501';
  end if;
  if nullif(btrim(p_name), '') is null then
    raise exception 'Enter a document or form name.' using errcode = '22023';
  end if;
  perform 1 from public.matters where id = p_matter_id;
  if not found then raise exception 'Matter not found.' using errcode = 'P0002'; end if;
  begin
    insert into public.case_documents (matter_id, name, form_code, created_by)
    values (p_matter_id, btrim(p_name), nullif(btrim(p_form_code), ''), auth.uid())
    returning id into v_document_id;
  exception when unique_violation then
    raise exception 'A document with this name already exists on this case.' using errcode = '23505';
  end;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (p_matter_id, 'case_document_added', 'case_document', v_document_id, auth.uid(),
    jsonb_build_object('name', btrim(p_name), 'form_code', nullif(btrim(p_form_code), '')));
  return v_document_id;
end;
$function$;

create or replace function public.add_document_version(
  p_document_id uuid,
  p_reference text,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_document public.case_documents%rowtype;
  v_version_id uuid;
  v_version_no integer;
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to add a document version.' using errcode = '42501';
  end if;
  select document.* into v_document
    from public.case_documents as document
   where document.id = p_document_id
   for update;
  if not found then raise exception 'Case document not found.' using errcode = 'P0002'; end if;
  if not coalesce(public.can_manage_case(v_document.matter_id), false)
     and not exists (
       select 1 from public.case_assignments as assignment
        where assignment.matter_id = v_document.matter_id
          and assignment.user_id = auth.uid()
          and assignment.role = 'preparer'
          and assignment.is_active
     ) then
    raise exception 'An active Preparer assignment or Approver operational role is required to add a document version.' using errcode = '42501';
  end if;
  if nullif(btrim(p_reference), '') is null or length(btrim(p_reference)) not between 3 and 1000 then
    raise exception 'The reference must contain between 3 and 1000 characters.' using errcode = '22023';
  end if;
  if lower(btrim(p_reference)) like 'javascript:%'
     or lower(btrim(p_reference)) like 'data:%'
     or lower(btrim(p_reference)) like 'vbscript:%' then
    raise exception 'The reference cannot use a javascript:, data:, or vbscript: scheme.' using errcode = '22023';
  end if;
  select coalesce(max(version.version_no), 0) + 1 into v_version_no
    from public.case_document_versions as version
   where version.document_id = p_document_id;
  update public.case_document_versions as version
     set status = 'superseded'
   where version.document_id = p_document_id
     and version.status <> 'superseded';
  insert into public.case_document_versions (
    document_id, matter_id, version_no, reference, version_note, prepared_by, prepared_at, status
  ) values (
    p_document_id, v_document.matter_id, v_version_no, btrim(p_reference), nullif(btrim(p_note), ''), auth.uid(), now(), 'draft'
  ) returning id into v_version_id;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_document.matter_id, 'document_version_added', 'case_document_version', v_version_id, auth.uid(),
    jsonb_build_object('document_id', p_document_id, 'version_no', v_version_no, 'reference', btrim(p_reference)));
  return v_version_id;
end;
$function$;

create or replace function public.mark_version_ready_for_qc(p_version_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_version public.case_document_versions%rowtype;
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to mark a version ready for QC.' using errcode = '42501';
  end if;
  select version.* into v_version
    from public.case_document_versions as version
   where version.id = p_version_id;
  if not found then raise exception 'Document version not found.' using errcode = 'P0002'; end if;
  perform 1 from public.case_documents where id = v_version.document_id for update;
  select version.* into v_version
    from public.case_document_versions as version
   where version.id = p_version_id
   for update;
  if not coalesce(public.can_manage_case(v_version.matter_id), false)
     and not exists (
       select 1 from public.case_assignments as assignment
        where assignment.matter_id = v_version.matter_id
          and assignment.user_id = auth.uid()
          and assignment.role = 'preparer'
          and assignment.is_active
     ) then
    raise exception 'An active Preparer assignment or Approver operational role is required to send a version to QC.' using errcode = '42501';
  end if;
  if v_version.status <> 'draft' then
    raise exception 'Only a draft version can be marked ready for QC.' using errcode = '55000';
  end if;
  if exists (
    select 1 from public.case_document_versions as later
     where later.document_id = v_version.document_id and later.version_no > v_version.version_no
  ) then
    raise exception 'Only the latest document version can be marked ready for QC.' using errcode = '55000';
  end if;
  update public.case_document_versions set status = 'ready_for_qc' where id = p_version_id;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_version.matter_id, 'document_version_ready_for_qc', 'case_document_version', p_version_id, auth.uid(),
    jsonb_build_object('document_id', v_version.document_id, 'version_no', v_version.version_no));
  return p_version_id;
end;
$function$;

create or replace function public.submit_qc_review(
  p_version_id uuid,
  p_outcome text,
  p_checks jsonb,
  p_comments text default null,
  p_issues text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_version public.case_document_versions%rowtype;
  v_review_id uuid;
  v_required_keys text[] := array[
    'client_details', 'service_and_package', 'required_documents',
    'matches_source', 'formatting_complete', 'no_unresolved_issues'
  ];
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to submit a QC review.' using errcode = '42501';
  end if;
  select version.* into v_version
    from public.case_document_versions as version
   where version.id = p_version_id;
  if not found then raise exception 'Document version not found.' using errcode = 'P0002'; end if;
  perform 1 from public.case_documents where id = v_version.document_id for update;
  select version.* into v_version
    from public.case_document_versions as version
   where version.id = p_version_id
   for update;
  if not exists (
    select 1 from public.case_assignments as assignment
     where assignment.matter_id = v_version.matter_id
       and assignment.user_id = auth.uid()
       and assignment.role = 'qc_reviewer'
       and assignment.is_active
  ) then
    raise exception 'Only the active QC Reviewer assigned to this case can submit a QC review.' using errcode = '42501';
  end if;
  if v_version.status <> 'ready_for_qc' then
    raise exception 'Only a version marked ready for QC can be reviewed.' using errcode = '55000';
  end if;
  if exists (
    select 1 from public.case_document_versions as later
     where later.document_id = v_version.document_id and later.version_no > v_version.version_no
  ) then
    raise exception 'Only the latest document version can be reviewed.' using errcode = '55000';
  end if;
  -- S6: independent QC. The person who prepared the version, or the
  -- case's active Preparer, can never review it.
  if auth.uid() = v_version.prepared_by or exists (
    select 1 from public.case_assignments as preparer
     where preparer.matter_id = v_version.matter_id and preparer.user_id = auth.uid()
       and preparer.role = 'preparer' and preparer.is_active
  ) then
    raise exception 'Independent QC is required: you prepared this document, so you cannot review it.'
      using errcode = '42501';
  end if;
  if p_outcome is null or p_outcome not in ('pass', 'fail') then
    raise exception 'Choose Pass or Fail for the QC outcome.' using errcode = '22023';
  end if;
  if p_checks is null or jsonb_typeof(p_checks) <> 'object'
     or (select count(*) from jsonb_object_keys(p_checks)) <> 6
     or exists (select 1 from unnest(v_required_keys) as required(key) where not (p_checks ? required.key))
     or exists (
       select 1 from unnest(v_required_keys) as required(key)
        where jsonb_typeof(p_checks -> required.key) <> 'boolean'
     ) then
    raise exception 'Provide exactly the six QC checks, each with a true or false value.' using errcode = '22023';
  end if;
  if p_outcome = 'pass' and exists (
    select 1 from unnest(v_required_keys) as required(key) where p_checks -> required.key <> 'true'::jsonb
  ) then
    raise exception 'A QC review can pass only when all six checks are true.' using errcode = '23514';
  end if;
  if p_outcome = 'fail' and nullif(btrim(p_issues), '') is null then
    raise exception 'Describe the issues before failing this QC review.' using errcode = '23514';
  end if;
  insert into public.case_qc_reviews (
    matter_id, document_version_id, reviewer_id, outcome, checks, comments, issues, same_person_as_preparer, reviewed_at
  ) values (
    v_version.matter_id, p_version_id, auth.uid(), p_outcome, p_checks,
    nullif(btrim(p_comments), ''), nullif(btrim(p_issues), ''),
    auth.uid() = v_version.prepared_by, now()
  ) returning id into v_review_id;
  update public.case_document_versions
     set status = case when p_outcome = 'pass' then 'qc_passed' else 'qc_failed' end
   where id = p_version_id;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_version.matter_id, 'document_qc_review_submitted', 'case_qc_review', v_review_id, auth.uid(),
    jsonb_build_object(
      'document_version_id', p_version_id,
      'version_no', v_version.version_no,
      'outcome', p_outcome,
      'same_person_as_preparer', auth.uid() = v_version.prepared_by
    ));
  return v_review_id;
end;
$function$;

create or replace function public.my_ops_work(p_scope text default 'mine')
returns table (
  matter_id uuid,
  client_display_name text,
  client_email text,
  service_name text,
  service_tier text,
  my_roles text[],
  assigned_preparer text,
  assigned_qc_reviewer text,
  assigned_approver text,
  task_count bigint,
  open_task_count bigint,
  my_open_task_count bigint,
  my_overdue_count bigint,
  blocked_count bigint,
  qc_waiting_count bigint,
  has_checklist boolean
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $function$
begin
  if p_scope is null or p_scope not in ('mine', 'all') then
    raise exception 'Choose a valid work queue scope: mine or all.' using errcode = '22023';
  end if;
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to view the operational work queue.' using errcode = '42501';
  end if;
  if not public.has_full_case_access() and not exists (
    select 1
      from public.staff_ops_roles as ops
     where ops.user_id = auth.uid()
       and ops.is_active
  ) then
    raise exception 'An active operational role is required to view the work queue.' using errcode = '42501';
  end if;
  if p_scope = 'all' and not public.has_full_case_access() then
    raise exception 'Only the Owner or the Operations Manager can view all cases.' using errcode = '42501';
  end if;
  return query
  with scoped_matters as (
    select m.id, m.client_id, m.service_name, m.service_tier, m.matter_type, m.created_at
      from public.matters as m
     where (
       p_scope = 'mine'
       and public.is_case_assignee(m.id)
     ) or (
       p_scope = 'all'
       and (
         exists (
           select 1 from public.case_assignments as assigned
            where assigned.matter_id = m.id and assigned.is_active
         )
         or exists (select 1 from public.case_tasks as task where task.matter_id = m.id)
       )
     )
  ),
  task_counts as (
    select task.matter_id,
           count(*)::bigint as task_count,
           count(*) filter (where task.status not in ('done', 'cancelled'))::bigint as open_task_count,
           count(*) filter (
             where task.owner_user_id = auth.uid()
               and task.status not in ('done', 'cancelled')
           )::bigint as my_open_task_count,
           count(*) filter (
             where task.owner_user_id = auth.uid()
               and task.status not in ('done', 'cancelled')
               and task.due_date < current_date
           )::bigint as my_overdue_count,
           count(*) filter (where task.status = 'blocked')::bigint as blocked_count
      from public.case_tasks as task
      join scoped_matters as scoped on scoped.id = task.matter_id
     group by task.matter_id
  ),
  my_case_roles as (
    select assignment.matter_id,
           array_agg(assignment.role order by assignment.role)::text[] as roles
      from public.case_assignments as assignment
      join scoped_matters as scoped on scoped.id = assignment.matter_id
     where assignment.user_id = auth.uid()
       and assignment.is_active
     group by assignment.matter_id
  ),
  qc_waiting as (
    select version.matter_id, count(*)::bigint as qc_waiting_count
      from public.case_document_versions as version
      join scoped_matters as scoped on scoped.id = version.matter_id
      join public.case_assignments as reviewer
        on reviewer.matter_id = version.matter_id
       and reviewer.user_id = auth.uid()
       and reviewer.role = 'qc_reviewer'
       and reviewer.is_active
     where version.status = 'ready_for_qc'
       and not exists (
         select 1 from public.case_document_versions as later
          where later.document_id = version.document_id
            and later.version_no > version.version_no
       )
     group by version.matter_id
  )
  select scoped.id,
         coalesce(
           nullif(btrim(client.display_name), ''),
           nullif(btrim(concat_ws(' ', client.first_name, client.last_name)), ''),
           client.email
         )::text,
         client.email::text,
         coalesce(scoped.service_name, scoped.matter_type)::text,
         scoped.service_tier::text,
         coalesce(my_case_roles.roles, array[]::text[]),
         preparer.display_name::text,
         qc_reviewer.display_name::text,
         approver.display_name::text,
         coalesce(task_counts.task_count, 0)::bigint,
         coalesce(task_counts.open_task_count, 0)::bigint,
         coalesce(task_counts.my_open_task_count, 0)::bigint,
         coalesce(task_counts.my_overdue_count, 0)::bigint,
         coalesce(task_counts.blocked_count, 0)::bigint,
         coalesce(qc_waiting.qc_waiting_count, 0)::bigint,
         coalesce(task_counts.task_count, 0) > 0
    from scoped_matters as scoped
    left join public.clients as client on client.user_id = scoped.client_id
    left join my_case_roles on my_case_roles.matter_id = scoped.id
    left join task_counts on task_counts.matter_id = scoped.id
    left join qc_waiting on qc_waiting.matter_id = scoped.id
    left join lateral (
      select ops.display_name
        from public.case_assignments as assignment
        join public.staff_ops_roles as ops
          on ops.user_id = assignment.user_id
         and ops.role = 'preparer'
         and ops.is_active
       where assignment.matter_id = scoped.id
         and assignment.role = 'preparer'
         and assignment.is_active
       order by assignment.assigned_at desc nulls last
       limit 1
    ) as preparer on true
    left join lateral (
      select ops.display_name
        from public.case_assignments as assignment
        join public.staff_ops_roles as ops
          on ops.user_id = assignment.user_id
         and ops.role = 'qc_reviewer'
         and ops.is_active
       where assignment.matter_id = scoped.id
         and assignment.role = 'qc_reviewer'
         and assignment.is_active
       order by assignment.assigned_at desc nulls last
       limit 1
    ) as qc_reviewer on true
    left join lateral (
      select ops.display_name
        from public.case_assignments as assignment
        join public.staff_ops_roles as ops
          on ops.user_id = assignment.user_id
         and ops.role = 'approver'
         and ops.is_active
       where assignment.matter_id = scoped.id
         and assignment.role = 'approver'
         and assignment.is_active
       order by assignment.assigned_at desc nulls last
       limit 1
    ) as approver on true
   order by coalesce(task_counts.my_overdue_count, 0) desc,
            coalesce(qc_waiting.qc_waiting_count, 0) desc,
            scoped.created_at desc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.record_journey_stage(
  p_matter_id uuid,
  p_stage text,
  p_details jsonb DEFAULT '{}'::jsonb,
  p_intake_url text DEFAULT NULL::text,
  p_clear_intake_url boolean DEFAULT false
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_now      timestamptz := now();
  v_user     uuid        := auth.uid();
  v_affected integer;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'You must be signed in to record a stage.');
  END IF;
  IF NOT public.is_staff_mfa() THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Admin access requires two-factor verification. Complete MFA and try again.'
    );
  END IF;
  -- 1b. Case scope (S2). SECURITY DEFINER bypasses RLS, so check here.
  IF NOT public.can_access_matter(p_matter_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'You are not assigned to this case.');
  END IF;

  -- 1c. Approval and delivery stages (S3). On a department-workflow case
  --     only the workflow RPCs write them. On a legacy case only the Owner.
  IF p_stage IN ('Genie Gold Review', 'Genie Final Check', 'Genie Portal', 'Wish Granted') THEN
    IF EXISTS (SELECT 1 FROM public.matters WHERE id = p_matter_id AND workflow_version = 2) THEN
      RETURN jsonb_build_object('ok', false, 'error',
        'This case uses the department workflow. Final Check, Portal and Wish Granted are recorded by Gold Review, release and completion.');
    END IF;
    IF NOT public.is_owner() THEN
      RETURN jsonb_build_object('ok', false, 'error',
        'Only the Owner can record the Gold Review, Final Check, Portal and Wish Granted stages.');
    END IF;
  END IF;

  IF p_stage IS NULL OR p_stage <> ALL (ARRAY[
    'Genie Welcome', 'Genie Discovery', 'Genie Received', 'Genie Gold Review',
    'Genie Follow-Up', 'Genie Workshop', 'Genie Final Check',
    'Genie Portal', 'Wish Granted'
  ]) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', format('"%s" is not a Genie Journey stage.', coalesce(p_stage, '(null)'))
    );
  END IF;
  IF p_stage = 'Genie Discovery' AND NOT coalesce(p_clear_intake_url, false) THEN
    IF p_intake_url IS NULL OR btrim(p_intake_url) = '' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'Paste the Clio Draft questionnaire link first.'
      );
    END IF;
    IF btrim(p_intake_url) !~* '^https://[^[:space:]]+$' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'Questionnaire links must be a full https:// address.'
      );
    END IF;
  END IF;
  UPDATE public.matters
     SET intake_url          = CASE
                                 WHEN coalesce(p_clear_intake_url, false)
                                   THEN NULL
                                 WHEN p_stage = 'Genie Received'
                                   THEN NULL
                                 WHEN p_stage = 'Genie Discovery'
                                   THEN btrim(p_intake_url)
                                 ELSE intake_url END,
         intake_submitted_at = CASE WHEN p_stage = 'Genie Received'
                                       AND intake_submitted_at IS NULL
                                    THEN v_now
                                    ELSE intake_submitted_at END,
         updated_at          = v_now
   WHERE id = p_matter_id;
  GET DIAGNOSTICS v_affected = ROW_COUNT;
  IF v_affected = 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Could not update the matter. It may not exist or you may not have access.'
    );
  END IF;
  INSERT INTO public.journey_stages (matter_id, stage, status, details, updated_by)
  VALUES (
    p_matter_id,
    p_stage,
    'completed',
    coalesce(p_details, '{}'::jsonb) || jsonb_build_object('recorded_at', v_now)
      || CASE
           WHEN coalesce(p_clear_intake_url, false) OR p_stage = 'Genie Received'
             THEN jsonb_build_object('intake_url_cleared', true)
           ELSE '{}'::jsonb
         END,
    v_user::text
  );
  RETURN jsonb_build_object('ok', true, 'stage', p_stage, 'recorded_at', v_now);
EXCEPTION
  WHEN insufficient_privilege THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Not permitted to record this stage.');
  WHEN check_violation THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'That questionnaire link was rejected by the database. Check it is a working https address.'
    );
  WHEN others THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Could not record the stage: ' || SQLERRM
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_make_order_references(p_supabase_matter_ids uuid[])
 RETURNS TABLE(supabase_matter_id uuid, shopify_order_id text, clio_matter_id text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_staff_mfa() THEN
    RAISE EXCEPTION 'Admin access requires verified MFA.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN QUERY
  SELECT DISTINCT ON (tracking.supabase_matter_id)
    tracking.supabase_matter_id,
    tracking.order_id,
    tracking.matter_id
  FROM public.make_order_tracking AS tracking
  WHERE tracking.supabase_matter_id = ANY(p_supabase_matter_ids)
    AND public.can_access_matter(tracking.supabase_matter_id)
  ORDER BY tracking.supabase_matter_id, tracking.created_at DESC, tracking.id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.send_genie_admin_message(
  p_conversation_id uuid,
  p_content text
)
RETURNS public.genie_messages
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_message public.genie_messages;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_full_case_access() THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;
  IF p_content IS NULL OR char_length(btrim(p_content)) = 0 OR char_length(p_content) > 10000 THEN
    RAISE EXCEPTION 'message must contain 1 to 10000 characters' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1
      FROM public.genie_conversations
     WHERE id = p_conversation_id
       AND status IN ('open', 'escalated')
  ) THEN
    RAISE EXCEPTION 'conversation is unavailable' USING ERRCODE = 'P0002';
  END IF;
  INSERT INTO public.genie_messages (conversation_id, role, content)
  VALUES (p_conversation_id, 'admin', btrim(p_content))
  RETURNING * INTO v_message;
  RETURN v_message;
END;
$$;

create or replace function public.resolve_calendly_meeting_transcript(
  p_transcript_id uuid,
  p_booking_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_uri text;
  v_client_id uuid;
  v_matter_id uuid;
begin
  if coalesce(public.has_full_case_access(), false) is not true then
    raise exception 'verified staff access required' using errcode = '42501';
  end if;
  select transcript.calendly_event_uri
    into v_event_uri
    from public.calendly_meeting_transcripts as transcript
   where transcript.id = p_transcript_id
     and transcript.match_status = 'needs_review';
  if v_event_uri is null then
    raise exception 'transcript is not awaiting review' using errcode = 'P0002';
  end if;
  select booking.client_id, booking.matter_id
    into v_client_id, v_matter_id
    from public.calendly_bookings as booking
    join public.matters as matter
      on matter.id = booking.matter_id
     and matter.client_id = booking.client_id
   where booking.id = p_booking_id
     and booking.calendly_event_uri = v_event_uri;
  if v_client_id is null or v_matter_id is null then
    raise exception 'booking does not match the transcript event and client case'
      using errcode = '22023';
  end if;
  update public.calendly_meeting_transcripts
     set booking_id = p_booking_id,
         client_id = v_client_id,
         matter_id = v_matter_id,
         match_status = 'matched',
         updated_at = now()
   where id = p_transcript_id
     and match_status = 'needs_review';
end;
$$;


-- ── 5. S2 + S4: scoped staff policies ──────────────────────────
-- matters
drop policy if exists matters_admin_read on public.matters;
drop policy if exists matters_staff_select on public.matters;
drop policy if exists matters_staff_update on public.matters;
create policy matters_staff_scoped_select on public.matters for select to authenticated
  using (public.can_access_matter(id));
create policy matters_staff_scoped_update on public.matters for update to authenticated
  using (public.can_access_matter(id)) with check (public.can_access_matter(id));

-- journey_stages: staff read their cases; nobody inserts directly (S3);
-- clients read through client_journey_stages() (S5).
drop policy if exists stages_admin_read on public.journey_stages;
drop policy if exists journey_stages_staff_select on public.journey_stages;
drop policy if exists journey_stages_staff_insert on public.journey_stages;
drop policy if exists journey_stages_client_read on public.journey_stages;
revoke insert on public.journey_stages from authenticated;
create policy journey_stages_staff_scoped_select on public.journey_stages for select to authenticated
  using (public.can_access_matter(matter_id));

-- missing_information: notes ARE client-facing ("Team note" in the client
-- documents page), so the client read policy stays.
drop policy if exists missing_info_admin_read on public.missing_information;
drop policy if exists missing_information_staff_all on public.missing_information;
create policy missing_information_staff_scoped_all on public.missing_information for all to authenticated
  using (public.can_access_matter(matter_id)) with check (public.can_access_matter(matter_id));

drop policy if exists documents_staff_all on public.documents;
create policy documents_staff_scoped_all on public.documents for all to authenticated
  using (public.can_access_matter(matter_id)) with check (public.can_access_matter(matter_id));

drop policy if exists status_admin_read on public.consumer_status;
drop policy if exists consumer_status_staff_select on public.consumer_status;
create policy consumer_status_staff_scoped_select on public.consumer_status for select to authenticated
  using (public.has_full_case_access() or public.can_access_matter(matter_id));

drop policy if exists clients_admin_read on public.clients;
drop policy if exists clients_staff_select on public.clients;
create policy clients_staff_scoped_select on public.clients for select to authenticated
  using (
    public.has_full_case_access()
    or exists (select 1 from public.matters as m
                where m.client_id = clients.user_id and public.is_case_assignee(m.id))
  );

drop policy if exists callback_requests_staff_select on public.callback_requests;
drop policy if exists callback_requests_staff_update on public.callback_requests;
create policy callback_requests_staff_scoped_select on public.callback_requests for select to authenticated
  using (public.has_full_case_access() or public.can_access_matter(matter_id));
create policy callback_requests_staff_scoped_update on public.callback_requests for update to authenticated
  using (public.has_full_case_access() or public.can_access_matter(matter_id))
  with check (public.has_full_case_access() or public.can_access_matter(matter_id));

-- Chat transcripts, meeting transcripts and signed agreements: Owner and
-- Operations Manager only. Never part of a department queue.
drop policy if exists conversations_admin_read on public.genie_conversations;
drop policy if exists conversations_admin_update on public.genie_conversations;
create policy conversations_full_access_read on public.genie_conversations for select to authenticated
  using (public.has_full_case_access());
create policy conversations_full_access_update on public.genie_conversations for update to authenticated
  using (public.has_full_case_access()) with check (public.has_full_case_access());
drop policy if exists messages_admin_read on public.genie_messages;
create policy messages_full_access_read on public.genie_messages for select to authenticated
  using (public.has_full_case_access());

drop policy if exists calendly_bookings_admin_read on public.calendly_bookings;
create policy calendly_bookings_staff_scoped_read on public.calendly_bookings for select to authenticated
  using (public.has_full_case_access() or public.can_access_matter(matter_id));
drop policy if exists calendly_meeting_transcripts_staff_read on public.calendly_meeting_transcripts;
create policy calendly_meeting_transcripts_full_access_read on public.calendly_meeting_transcripts
  for select to authenticated using (public.has_full_case_access());
-- checkout_step3_consent.sql has no timestamp prefix, so it may have been
-- applied by hand. Only touch the table if it exists.
do $$
begin
  if to_regclass('public.lda_agreement_acceptances') is not null then
    execute 'drop policy if exists "Staff can read LDA agreements" on public.lda_agreement_acceptances';
    execute 'create policy lda_agreements_full_access_read on public.lda_agreement_acceptances
               for select to authenticated using (public.has_full_case_access())';
  end if;
end $$;

-- Phase 3 case tables
drop policy if exists case_assignments_staff_read on public.case_assignments;
create policy case_assignments_scoped_read on public.case_assignments for select to authenticated
  using (public.can_access_matter(matter_id));
drop policy if exists case_tasks_staff_read on public.case_tasks;
create policy case_tasks_scoped_read on public.case_tasks for select to authenticated
  using (public.can_access_matter(matter_id));
drop policy if exists case_ops_events_staff_read on public.case_ops_events;
create policy case_ops_events_scoped_read on public.case_ops_events for select to authenticated
  using (public.can_access_matter(matter_id));
drop policy if exists case_documents_staff_read on public.case_documents;
create policy case_documents_scoped_read on public.case_documents for select to authenticated
  using (public.can_access_matter(matter_id));
drop policy if exists case_document_versions_staff_read on public.case_document_versions;
create policy case_document_versions_scoped_read on public.case_document_versions for select to authenticated
  using (public.can_access_matter(matter_id));
drop policy if exists case_qc_reviews_staff_read on public.case_qc_reviews;
create policy case_qc_reviews_scoped_read on public.case_qc_reviews for select to authenticated
  using (public.can_access_matter(matter_id));

-- ── 6. S5: internal notes and the client-safe journey read ─────
create table public.case_internal_notes (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  author_id uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index case_internal_notes_matter_idx on public.case_internal_notes (matter_id, created_at desc);
create trigger case_internal_notes_no_update before update on public.case_internal_notes
  for each row execute function public.prevent_case_ops_event_mutation();
create trigger case_internal_notes_no_delete before delete on public.case_internal_notes
  for each row execute function public.prevent_case_ops_event_mutation();
alter table public.case_internal_notes enable row level security;
revoke all on table public.case_internal_notes from public, anon, authenticated;
grant select on table public.case_internal_notes to authenticated;
-- No client policy exists, so a client can never read a row.
create policy case_internal_notes_scoped_read on public.case_internal_notes for select to authenticated
  using (public.can_access_matter(matter_id));

create or replace function public.add_case_internal_note(p_matter_id uuid, p_body text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $function$
declare
  v_id uuid;
begin
  if not public.can_access_matter(p_matter_id) then
    raise exception 'You are not assigned to this case.' using errcode = '42501';
  end if;
  if nullif(btrim(p_body), '') is null or char_length(btrim(p_body)) > 5000 then
    raise exception 'A note must contain 1 to 5000 characters.' using errcode = '22023';
  end if;
  insert into public.case_internal_notes (matter_id, body, author_id)
  values (p_matter_id, btrim(p_body), auth.uid()) returning id into v_id;
  return v_id;
end;
$function$;

-- The client portal's only read path to journey_stages. No notes, no
-- updated_by, and details reduced to the one key the timeline uses.
create or replace function public.client_journey_stages(p_matter_id uuid)
returns table (id uuid, matter_id uuid, stage text, status text, details jsonb,
               entered_at timestamptz, exited_at timestamptz)
language sql stable security definer set search_path = public, pg_temp as $function$
  select js.id, js.matter_id, js.stage, js.status,
         jsonb_strip_nulls(jsonb_build_object('event', js.details -> 'event')),
         js.entered_at, js.exited_at
    from public.journey_stages as js
    join public.matters as m on m.id = js.matter_id
   where js.matter_id = p_matter_id
     and m.client_id = auth.uid()
   order by js.entered_at;
$function$;

-- ── 7. Grants ──────────────────────────────────────────────────
revoke all on function public.prevent_staff_role_event_mutation() from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array[
    'public.staff_access_level()', 'public.is_owner()', 'public.is_ops_manager()',
    'public.has_full_case_access()', 'public.is_case_assignee(uuid, text)',
    'public.can_access_matter(uuid)', 'public.can_manage_case(uuid)', 'public.my_staff_profile()',
    'public.owner_set_staff_access(text, text, boolean)', 'public.list_staff_team()',
    'public.add_case_internal_note(uuid, text)', 'public.client_journey_stages(uuid)',
    'public.record_journey_stage(uuid, text, jsonb, text, boolean)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

commit;
