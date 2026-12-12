begin;

-- Owner-only user/role management + Genie Gold Review as assignable department role.
-- Staging/local only. Preserves existing data/workflows.

-- 1) Role management RPCs: Owner only (remove Operations Manager role-management privilege).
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
  if not public.is_owner() then
    raise exception 'Only the Owner (with verified MFA) can manage department roles.'
      using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('intake_agent', 'preparer', 'qc_reviewer', 'approver') then
    raise exception 'Invalid operational role. Choose intake_agent, preparer, qc_reviewer, or approver.'
      using errcode = '22023';
  end if;
  if nullif(trim(p_email), '') is null then
    raise exception 'Enter the staff user email address.' using errcode = '22023';
  end if;
  select u.* into v_user from auth.users as u where lower(u.email) = lower(trim(p_email)) limit 1;
  if not found then
    raise exception 'User not found for email: %', trim(p_email) using errcode = 'P0002';
  end if;
  if coalesce(v_user.raw_app_meta_data ->> 'role', 'client') <> 'admin' then
    raise exception 'User is not an admin staff account. Department role assignment requires app_metadata.role = admin.'
      using errcode = '42501';
  end if;
  if v_user.id = auth.uid() then
    raise exception 'You cannot grant a department role to yourself.' using errcode = '42501';
  end if;
  if exists (select 1 from public.staff_access where user_id = v_user.id and access_level = 'owner' and is_active) then
    raise exception 'The Owner account cannot be assigned department roles here.' using errcode = '42501';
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
    'id', v_assignment.id, 'user_id', v_assignment.user_id, 'email', v_assignment.email,
    'display_name', v_assignment.display_name, 'role', v_assignment.role,
    'is_active', v_assignment.is_active, 'assigned_by', v_assignment.assigned_by, 'created_at', v_assignment.created_at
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
  if not public.is_owner() then
    raise exception 'Only the Owner (with verified MFA) can manage department roles.'
      using errcode = '42501';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'You cannot change your own department roles.' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('intake_agent', 'preparer', 'qc_reviewer', 'approver') then
    raise exception 'Invalid operational role. Choose intake_agent, preparer, qc_reviewer, or approver.'
      using errcode = '22023';
  end if;
  if exists (select 1 from public.staff_access where user_id = p_user_id and access_level = 'owner' and is_active) then
    raise exception 'The Owner account cannot be changed here.' using errcode = '42501';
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
    'id', v_assignment.id, 'user_id', v_assignment.user_id, 'email', v_assignment.email,
    'display_name', v_assignment.display_name, 'role', v_assignment.role,
    'is_active', v_assignment.is_active, 'assigned_by', v_assignment.assigned_by, 'created_at', v_assignment.created_at
  );
end;
$function$;

create or replace function public.list_staff_team()
returns table (user_id uuid, email text, display_name text, access_level text, ops_roles text[])
language plpgsql stable security definer set search_path = public, pg_temp as $function$
begin
  if not public.is_owner() then
    raise exception 'Only the Owner can view staff management.' using errcode = '42501';
  end if;
  return query
  select u.id, u.email::text,
         coalesce(max(r.display_name), nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), u.email)::text,
         max(a.access_level) filter (where a.is_active)::text,
         coalesce(array_agg(distinct r.role) filter (where r.is_active), array[]::text[])
    from auth.users as u
    left join public.staff_ops_roles as r on r.user_id = u.id
    left join public.staff_access as a on a.user_id = u.id
   where coalesce(u.raw_app_meta_data ->> 'role', '') = 'admin'
   group by u.id, u.email, u.raw_user_meta_data
   order by 3;
end;
$function$;

-- Owner-only account directory for User Management UI (includes disabled state).
create or replace function public.owner_list_staff_accounts()
returns table (
  user_id uuid,
  email text,
  display_name text,
  access_level text,
  ops_roles text[],
  is_disabled boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language plpgsql stable security definer set search_path = public, pg_temp as $function$
begin
  if not public.is_owner() then
    raise exception 'Only the Owner can view staff accounts.' using errcode = '42501';
  end if;
  return query
  select u.id,
         u.email::text,
         coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), u.email)::text,
         max(a.access_level) filter (where a.is_active)::text,
         coalesce(array_agg(distinct r.role) filter (where r.is_active), array[]::text[]),
         (u.banned_until is not null and u.banned_until > now()) as is_disabled,
         u.created_at,
         u.last_sign_in_at
    from auth.users as u
    left join public.staff_ops_roles as r on r.user_id = u.id
    left join public.staff_access as a on a.user_id = u.id
   where coalesce(u.raw_app_meta_data ->> 'role', '') = 'admin'
   group by u.id, u.email, u.raw_user_meta_data, u.banned_until, u.created_at, u.last_sign_in_at
   order by coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), u.email);
end;
$function$;

-- 2) Genie Gold Review department queue: allow assigned approver (Case Manager/Gold Review reviewer)
--    in addition to Owner/Ops Manager. Final approval/release/revoke remain Owner-only by existing RPCs.
create or replace function public.department_queue(p_department text)
returns table (
  matter_id uuid, case_ref text, client_label text, service_name text, service_tier text,
  ops_state text, state_since timestamptz, intake_agent_name text, preparer_name text,
  qc_reviewer_name text, required_docs bigint, docs_ready bigint, docs_qc_passed bigint,
  docs_approved bigint, is_mine boolean, can_open boolean
)
language plpgsql stable security definer set search_path = public, pg_temp as $function$
declare
  v_state text;
  v_role text;
  v_full boolean := public.has_full_case_access();
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required.' using errcode = '42501';
  end if;
  case p_department
    when 'operations' then v_state := null; v_role := null;
    when 'intake' then v_state := 'intake'; v_role := 'intake_agent';
    when 'preparation' then v_state := 'preparation'; v_role := 'preparer';
    when 'qc' then v_state := 'qc'; v_role := 'qc_reviewer';
    when 'gold_review' then v_state := 'gold_review'; v_role := 'approver';
    else raise exception 'Unknown department.' using errcode = '22023';
  end case;
  if p_department = 'operations' and not v_full then
    raise exception 'Only the Owner or the Operations Manager can open this dashboard.' using errcode = '42501';
  end if;
  if p_department = 'gold_review' and not (v_full or exists (
    select 1 from public.staff_ops_roles where user_id = auth.uid() and role = 'approver' and is_active
  )) then
    raise exception 'Only the Owner, Operations Manager, or assigned Genie Gold Review reviewer can open this dashboard.' using errcode = '42501';
  end if;
  if p_department not in ('operations', 'gold_review') and not v_full and not exists (
    select 1 from public.staff_ops_roles where user_id = auth.uid() and role = v_role and is_active
  ) then
    raise exception 'You do not hold a role in this department.' using errcode = '42501';
  end if;

  return query
  with scoped as (
    select m.*, public.is_case_assignee(m.id) as mine
      from public.matters as m
     where m.workflow_version = 2
       and (v_state is null or m.ops_state = v_state)
  ), docs as (
    select d.matter_id,
           count(*) filter (where d.is_required) as required_docs,
           count(*) filter (where d.is_required and v.status in ('ready_for_qc', 'qc_passed')) as docs_ready,
           count(*) filter (where d.is_required and v.status = 'qc_passed') as docs_qc_passed,
           count(*) filter (where d.is_required and exists (
             select 1 from public.case_final_approvals as fa
              where fa.document_version_id = v.id and fa.decision = 'approved'
                and fa.invalidated_at is null and fa.sha256 = v.sha256)) as docs_approved
      from public.case_documents as d
      join scoped on scoped.id = d.matter_id
      left join lateral (
        select x.id, x.status, x.sha256 from public.case_document_versions as x
         where x.document_id = d.id order by x.version_no desc limit 1
      ) as v on true
     group by d.matter_id
  )
  select s.id,
         upper(left(s.id::text, 8)),
         case when v_full or s.mine then coalesce(
           nullif(btrim(c.display_name), ''),
           nullif(btrim(concat_ws(' ', c.first_name, left(c.last_name, 1))), ''),
           'Client') end::text,
         coalesce(s.service_name, s.matter_type)::text,
         s.service_tier::text,
         s.ops_state::text,
         s.ops_state_changed_at,
         (select r.display_name from public.case_assignments a join public.staff_ops_roles r
             on r.user_id = a.user_id and r.role = a.role
           where a.matter_id = s.id and a.role = 'intake_agent' and a.is_active limit 1)::text,
         (select r.display_name from public.case_assignments a join public.staff_ops_roles r
             on r.user_id = a.user_id and r.role = a.role
           where a.matter_id = s.id and a.role = 'preparer' and a.is_active limit 1)::text,
         (select r.display_name from public.case_assignments a join public.staff_ops_roles r
             on r.user_id = a.user_id and r.role = a.role
           where a.matter_id = s.id and a.role = 'qc_reviewer' and a.is_active limit 1)::text,
         coalesce(docs.required_docs, 0)::bigint,
         coalesce(docs.docs_ready, 0)::bigint,
         coalesce(docs.docs_qc_passed, 0)::bigint,
         coalesce(docs.docs_approved, 0)::bigint,
         s.mine,
         v_full or s.mine
    from scoped as s
    left join public.clients as c on c.user_id = s.client_id
    left join docs on docs.matter_id = s.id
   where v_full or s.mine
      or (v_role is not null and not exists (
            select 1 from public.case_assignments a
             where a.matter_id = s.id and a.role = v_role and a.is_active))
   order by s.ops_state_changed_at nulls last, s.created_at;
end;
$function$;

-- 3) Make deactivated admin accounts fail staff access checks (defense in depth).
create or replace function public.is_staff_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $function$
  select public.get_user_role() = 'admin'
     and not exists (
       select 1 from auth.users u
        where u.id = auth.uid()
          and u.banned_until is not null
          and u.banned_until > now()
     );
$function$;

create or replace function public.is_staff_mfa()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $function$
  select public.is_staff_or_admin()
     and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$function$;

-- Expose disabled flag for session guard; keep existing keys.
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
    ), '[]'::jsonb),
    'is_disabled', exists (
      select 1 from auth.users u where u.id = auth.uid() and u.banned_until is not null and u.banned_until > now()
    )
  );
$function$;

revoke all on function public.owner_list_staff_accounts() from public, anon;
grant execute on function public.owner_list_staff_accounts() to authenticated;

commit;
