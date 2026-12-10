begin;

-- A checklist belongs to case staff assignments: its category determines the
-- responsible role and therefore its owner. Intake is a first-class role here.
alter table public.case_tasks
  drop constraint if exists case_tasks_required_role_check;
alter table public.case_tasks
  add constraint case_tasks_required_role_check
  check (required_role in ('intake_agent', 'preparer', 'qc_reviewer', 'approver'));

update public.case_tasks as task
   set required_role = case task.category
     when 'Intake' then 'intake_agent'
     when 'Preparation' then 'preparer'
     when 'QC' then 'qc_reviewer'
     else 'approver'
   end;

create or replace function public.sync_case_task_owners_for_assignment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_matter_id uuid;
  v_role text;
  v_task public.case_tasks%rowtype;
  v_owner uuid;
begin
  for v_matter_id, v_role in
    select distinct changed.matter_id, changed.role
      from (values (new.matter_id, new.role), (old.matter_id, old.role)) as changed(matter_id, role)
     where changed.matter_id is not null
       and changed.role is not null
  loop
    for v_task in
      select task.*
        from public.case_tasks as task
       where task.matter_id = v_matter_id
         and task.required_role = v_role
    loop
      select assignment.user_id into v_owner
        from public.case_assignments as assignment
        join public.staff_ops_roles as ops
          on ops.user_id = assignment.user_id
         and ops.role = assignment.role
         and ops.is_active
       where assignment.matter_id = v_matter_id
         and assignment.role = v_role
         and assignment.is_active
       order by assignment.assigned_at desc nulls last
       limit 1;

      if v_task.owner_user_id is distinct from v_owner then
        update public.case_tasks set owner_user_id = v_owner, updated_at = now()
         where id = v_task.id;
        insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
        values (
          v_matter_id, 'task_owner_changed', 'case_task', v_task.id, auth.uid(),
          jsonb_build_object(
            'before', jsonb_build_object('owner_user_id', v_task.owner_user_id),
            'after', jsonb_build_object('owner_user_id', v_owner),
            'changed_fields', jsonb_build_array('owner_user_id'),
            'source', 'case_assignment'
          )
        );
      end if;
    end loop;
  end loop;
  return null;
end;
$function$;

drop trigger if exists case_assignment_sync_checklist_owners on public.case_assignments;
create constraint trigger case_assignment_sync_checklist_owners
after insert or update of matter_id, role, user_id, is_active on public.case_assignments
deferrable initially deferred
for each row execute function public.sync_case_task_owners_for_assignment();

-- Repair existing generated checklist owners to match the current assignment.
update public.case_tasks as task
   set owner_user_id = (
     select assignment.user_id
       from public.case_assignments as assignment
       join public.staff_ops_roles as ops
         on ops.user_id = assignment.user_id
        and ops.role = assignment.role
        and ops.is_active
      where assignment.matter_id = task.matter_id
        and assignment.role = task.required_role
        and assignment.is_active
      order by assignment.assigned_at desc nulls last
      limit 1
   );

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
  v_missing_roles text[];
begin
  if coalesce(public.can_manage_case(p_matter_id), false) is not true then
    raise exception 'The Owner, Operations Manager, or assigned Case Manager is required to generate a checklist.'
      using errcode = '42501';
  end if;

  select array_agg(required.role order by required.role)
    into v_missing_roles
    from unnest(array['intake_agent', 'preparer', 'qc_reviewer', 'approver']::text[]) as required(role)
   where not exists (
     select 1
       from public.case_assignments as assignment
       join public.staff_ops_roles as ops
         on ops.user_id = assignment.user_id
        and ops.role = assignment.role
        and ops.is_active
      where assignment.matter_id = p_matter_id
        and assignment.role = required.role
        and assignment.is_active
   );
  if v_missing_roles is not null then
    raise exception 'Assign Intake Agent, Preparer, QC Reviewer, and Case Manager above before generating the checklist. Missing: %', array_to_string(v_missing_roles, ', ')
      using errcode = '23514';
  end if;

  select m.service_tier, m.fw001_requested
    into v_service_tier, v_fw001_requested
    from public.matters as m
   where m.id = p_matter_id
   for update;
  if not found then raise exception 'Matter not found.' using errcode = 'P0002'; end if;

  v_service_tier := public.normalize_service_tier(v_service_tier);
  if v_service_tier is null then
    raise exception 'This case has no recognized service tier. Set its package before generating the checklist.'
      using errcode = '22023';
  end if;

  insert into public.case_tasks (
    matter_id, template_item_id, title, category, sort_order, required_role, owner_user_id
  )
  select p_matter_id, template.id, template.title, template.category, template.sort_order,
         responsibility.role, assignment.user_id
    from public.checklist_template_items as template
    cross join lateral (
      select case template.category
        when 'Intake' then 'intake_agent'
        when 'Preparation' then 'preparer'
        when 'QC' then 'qc_reviewer'
        else 'approver'
      end as role
    ) as responsibility
    join lateral (
      select ca.user_id
        from public.case_assignments as ca
        join public.staff_ops_roles as ops
          on ops.user_id = ca.user_id
         and ops.role = ca.role
         and ops.is_active
       where ca.matter_id = p_matter_id
         and ca.role = responsibility.role
         and ca.is_active
       order by ca.assigned_at desc nulls last
       limit 1
    ) as assignment on true
   where template.is_active
     and v_service_tier = any(template.applies_tiers)
     and (template.condition = 'always' or (template.condition = 'fw001' and v_fw001_requested is true))
  on conflict (matter_id, template_item_id) where template_item_id is not null
  do update set required_role = excluded.required_role,
                owner_user_id = excluded.owner_user_id,
                updated_at = now();

  get diagnostics v_created_count = row_count;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (p_matter_id, 'checklist_generated', 'case', p_matter_id, auth.uid(),
    jsonb_build_object('created_count', v_created_count, 'service_tier', v_service_tier,
      'fw001_requested', v_fw001_requested));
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
  v_role text;
  v_owner uuid;
  v_missing_roles text[];
begin
  if coalesce(public.can_manage_case(p_matter_id), false) is not true then
    raise exception 'The Owner, Operations Manager, or assigned Case Manager is required to add a checklist task.'
      using errcode = '42501';
  end if;
  if nullif(btrim(p_title), '') is null then raise exception 'Task title is required.' using errcode = '22023'; end if;
  if p_category is null or p_category not in ('Intake', 'Preparation', 'QC', 'Approval', 'Delivery', 'Filing', 'Closure') then
    raise exception 'Choose a valid task category.' using errcode = '22023';
  end if;
  select array_agg(required.role order by required.role)
    into v_missing_roles
    from unnest(array['intake_agent', 'preparer', 'qc_reviewer', 'approver']::text[]) as required(role)
   where not exists (
     select 1 from public.case_assignments as assignment
     join public.staff_ops_roles as ops on ops.user_id = assignment.user_id and ops.role = assignment.role and ops.is_active
      where assignment.matter_id = p_matter_id and assignment.role = required.role and assignment.is_active
   );
  if v_missing_roles is not null then
    raise exception 'Assign all operational staff above before adding checklist tasks. Missing: %', array_to_string(v_missing_roles, ', ')
      using errcode = '23514';
  end if;
  v_role := case p_category
    when 'Intake' then 'intake_agent'
    when 'Preparation' then 'preparer'
    when 'QC' then 'qc_reviewer'
    else 'approver'
  end;
  select assignment.user_id into v_owner
    from public.case_assignments as assignment
    join public.staff_ops_roles as ops
      on ops.user_id = assignment.user_id
     and ops.role = assignment.role
     and ops.is_active
   where assignment.matter_id = p_matter_id
     and assignment.role = v_role
     and assignment.is_active
   order by assignment.assigned_at desc nulls last
   limit 1;
  if v_owner is null then
    raise exception 'Assign the % above before adding a task in the % category.', v_role, p_category
      using errcode = '23514';
  end if;
  if p_owner is not null and p_owner is distinct from v_owner then
    raise exception 'Checklist task owners follow the matching case assignment above.' using errcode = '23514';
  end if;
  select coalesce(max(task.sort_order), 0) + 1 into v_sort_order
    from public.case_tasks as task where task.matter_id = p_matter_id and task.category = p_category;
  insert into public.case_tasks (matter_id, title, category, sort_order, required_role, owner_user_id, due_date, created_by)
  values (p_matter_id, btrim(p_title), p_category, v_sort_order, v_role, v_owner, p_due, auth.uid())
  returning id into v_task_id;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (p_matter_id, 'task_created', 'case_task', v_task_id, auth.uid(),
    jsonb_build_object('title', btrim(p_title), 'category', p_category,
      'required_role', v_role, 'owner_user_id', v_owner, 'due_date', p_due));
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
  v_assigned_owner uuid;
  v_key text;
  v_before jsonb := '{}'::jsonb;
  v_after jsonb := '{}'::jsonb;
  v_changed_fields jsonb := '[]'::jsonb;
  v_before_row jsonb;
  v_after_row jsonb;
  v_event_type text := 'task_updated';
  v_allowed_keys text[] := array['status', 'owner_user_id', 'due_date', 'blocker_note', 'completion_note', 'evidence_ref'];
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to update checklist tasks.' using errcode = '42501';
  end if;
  select exists (select 1 from public.staff_ops_roles as ops where ops.user_id = auth.uid() and ops.is_active)
    into v_has_active_ops_role;
  if not v_has_active_ops_role and not coalesce(public.has_full_case_access(), false) then
    raise exception 'An active operational role is required to update checklist tasks.' using errcode = '42501';
  end if;
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' or p_patch = '{}'::jsonb then
    raise exception 'Provide at least one checklist field to update.' using errcode = '22023';
  end if;
  for v_key in select jsonb_object_keys(p_patch) loop
    if not (v_key = any(v_allowed_keys)) then raise exception 'Unsupported checklist field: %', v_key using errcode = '22023'; end if;
  end loop;
  select task.* into v_task from public.case_tasks as task where task.id = p_task_id for update;
  if not found then raise exception 'Checklist task not found.' using errcode = 'P0002'; end if;

  v_is_approver := coalesce(public.can_manage_case(v_task.matter_id), false);
  if not v_is_approver and not exists (
    select 1 from public.case_assignments as assignment
     where assignment.matter_id = v_task.matter_id and assignment.user_id = auth.uid() and assignment.is_active
  ) then raise exception 'You must be an active assignee on this case or an approver to update its checklist.' using errcode = '42501'; end if;

  v_new_status := case when p_patch ? 'status' then p_patch ->> 'status' else v_task.status end;
  if p_patch ? 'status' and (v_new_status is null or v_new_status not in ('not_started', 'in_progress', 'blocked', 'done', 'cancelled')) then
    raise exception 'Choose a valid task status.' using errcode = '22023';
  end if;
  if v_task.status = 'done' and p_patch ? 'status' and v_new_status <> 'done' and not v_is_approver then
    raise exception 'Only an approver can move a completed task back to another status.' using errcode = '42501';
  end if;
  if p_patch ? 'status' and v_new_status = 'done' and v_task.required_role is not null and not v_is_approver
     and not exists (
       select 1 from public.case_assignments as assignment
        where assignment.matter_id = v_task.matter_id and assignment.role = v_task.required_role
          and assignment.user_id = auth.uid() and assignment.is_active
     ) then
    raise exception 'Only the active % assigned to this case can mark this task done.', v_task.required_role using errcode = '42501';
  end if;
  if v_new_status = 'blocked' and nullif(btrim(case when p_patch ? 'blocker_note' then p_patch ->> 'blocker_note' else v_task.blocker_note end), '') is null then
    raise exception 'Add a blocker note before setting this task to blocked.' using errcode = '23514';
  end if;
  if v_new_status = 'cancelled' and nullif(btrim(case when p_patch ? 'completion_note' then p_patch ->> 'completion_note' else v_task.completion_note end), '') is null then
    raise exception 'Add a cancellation reason in the completion note before cancelling this task.' using errcode = '23514';
  end if;

  v_new_owner := case when p_patch ? 'owner_user_id' then nullif(p_patch ->> 'owner_user_id', '')::uuid else v_task.owner_user_id end;
  if p_patch ? 'owner_user_id' and v_task.required_role is not null then
    select assignment.user_id into v_assigned_owner
      from public.case_assignments as assignment
      join public.staff_ops_roles as ops on ops.user_id = assignment.user_id and ops.role = assignment.role and ops.is_active
     where assignment.matter_id = v_task.matter_id and assignment.role = v_task.required_role and assignment.is_active
     order by assignment.assigned_at desc nulls last limit 1;
    if v_new_owner is distinct from v_assigned_owner then
      raise exception 'Task owner follows the assigned % above. Change that case assignment to move this task.', v_task.required_role
        using errcode = '23514';
    end if;
  elsif p_patch ? 'owner_user_id' and v_new_owner is not null and not exists (
    select 1 from public.staff_ops_roles as ops where ops.user_id = v_new_owner and ops.is_active
  ) then raise exception 'A new task owner must hold an active operational role.' using errcode = '23514';
  end if;

  v_before_row := to_jsonb(v_task);
  update public.case_tasks as task
     set status = case when p_patch ? 'status' then p_patch ->> 'status' else task.status end,
         owner_user_id = case when p_patch ? 'owner_user_id' then v_new_owner else task.owner_user_id end,
         due_date = case when p_patch ? 'due_date' then nullif(p_patch ->> 'due_date', '')::date else task.due_date end,
         blocker_note = case when p_patch ? 'blocker_note' then p_patch ->> 'blocker_note' else task.blocker_note end,
         completion_note = case when p_patch ? 'completion_note' then p_patch ->> 'completion_note' else task.completion_note end,
         evidence_ref = case when p_patch ? 'evidence_ref' then p_patch ->> 'evidence_ref' else task.evidence_ref end,
         completed_by = case when p_patch ? 'status' and v_new_status is distinct from task.status and v_new_status = 'done' then auth.uid()
           when p_patch ? 'status' and v_new_status is distinct from task.status and task.status = 'done' then null else task.completed_by end,
         completed_at = case when p_patch ? 'status' and v_new_status is distinct from task.status and v_new_status = 'done' then now()
           when p_patch ? 'status' and v_new_status is distinct from task.status and task.status = 'done' then null else task.completed_at end
   where task.id = p_task_id returning task.* into v_updated;
  v_after_row := to_jsonb(v_updated);
  for v_key in select jsonb_object_keys(p_patch) loop
    if (v_before_row -> v_key) is distinct from (v_after_row -> v_key) then
      v_before := v_before || jsonb_build_object(v_key, v_before_row -> v_key);
      v_after := v_after || jsonb_build_object(v_key, v_after_row -> v_key);
      v_changed_fields := v_changed_fields || jsonb_build_array(v_key);
    end if;
  end loop;
  if v_task.status is distinct from v_updated.status and (v_task.status = 'done' or v_updated.status = 'done') then
    foreach v_key in array array['completed_by', 'completed_at'] loop
      v_before := v_before || jsonb_build_object(v_key, v_before_row -> v_key);
      v_after := v_after || jsonb_build_object(v_key, v_after_row -> v_key);
      v_changed_fields := v_changed_fields || jsonb_build_array(v_key);
    end loop;
  end if;
  if jsonb_array_length(v_changed_fields) = 0 then return p_task_id; end if;
  if v_task.owner_user_id is distinct from v_updated.owner_user_id then v_event_type := 'task_owner_changed'; end if;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_task.matter_id, v_event_type, 'case_task', p_task_id, auth.uid(),
    jsonb_build_object('before', v_before, 'after', v_after, 'changed_fields', v_changed_fields));
  return p_task_id;
end;
$function$;

commit;
