-- Phase 3.2b package-based internal checklist.
-- Supplied for manual execution; this migration has not been run.
begin;

create or replace function public.normalize_service_tier(p_value text)
returns text
language sql
immutable
parallel safe
as $function$
  select case regexp_replace(lower(btrim(p_value)), '[^a-z0-9]', '', 'g')
    when 'entry' then 'Essential'
    when 'basic' then 'Essential'
    when 'standard' then 'Essential'
    when 'essential' then 'Essential'
    when 'genieletsgetstarted' then 'Essential'
    when 'plus' then 'Plus'
    when 'midtier' then 'Plus'
    when 'midlevel' then 'Plus'
    when 'genietakethisoffmyhands' then 'Plus'
    when 'takethisoffmyhands' then 'Plus'
    when 'signature' then 'Signature'
    when 'concierge' then 'Signature'
    when 'genievip' then 'Signature'
    else null
  end;
$function$;

create table public.checklist_template_items (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null,
  title text not null,
  category text not null check (category in ('Intake', 'Preparation', 'QC', 'Approval', 'Delivery', 'Filing', 'Closure')),
  applies_tiers text[] not null check (
    cardinality(applies_tiers) > 0
    and applies_tiers <@ array['Essential', 'Plus', 'Signature']::text[]
  ),
  condition text not null default 'always' check (condition in ('always', 'fw001')),
  default_role text null check (default_role in ('preparer', 'qc_reviewer', 'approver')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.case_tasks (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete cascade,
  template_item_id uuid null references public.checklist_template_items(id),
  title text not null,
  category text not null check (category in ('Intake', 'Preparation', 'QC', 'Approval', 'Delivery', 'Filing', 'Closure')),
  sort_order integer not null,
  required_role text null check (required_role in ('preparer', 'qc_reviewer', 'approver')),
  owner_user_id uuid null references auth.users(id),
  due_date date null,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'blocked', 'done', 'cancelled')),
  blocker_note text,
  completion_note text,
  evidence_ref text,
  completed_by uuid,
  completed_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint case_tasks_blocked_note_required check (
    status <> 'blocked' or nullif(btrim(blocker_note), '') is not null
  ),
  constraint case_tasks_cancelled_reason_required check (
    status <> 'cancelled' or nullif(btrim(completion_note), '') is not null
  )
);

create unique index case_tasks_one_template_item_per_matter_idx
  on public.case_tasks (matter_id, template_item_id)
  where template_item_id is not null;
create index case_tasks_matter_order_idx
  on public.case_tasks (matter_id, category, sort_order, created_at);

create table public.case_ops_events (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete cascade,
  event_type text not null,
  entity_type text not null,
  entity_id uuid,
  actor_id uuid default auth.uid(),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index case_ops_events_matter_created_idx
  on public.case_ops_events (matter_id, created_at desc);

create or replace function public.touch_case_task_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
begin
  new.updated_at := now();
  return new;
end;
$function$;

create trigger case_tasks_updated_at
before update on public.case_tasks
for each row execute function public.touch_case_task_updated_at();

create or replace function public.prevent_case_ops_event_mutation()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
begin
  raise exception 'Case operations events are append-only.' using errcode = '55000';
end;
$function$;

create trigger case_ops_events_no_update
before update on public.case_ops_events
for each row execute function public.prevent_case_ops_event_mutation();
create trigger case_ops_events_no_delete
before delete on public.case_ops_events
for each row execute function public.prevent_case_ops_event_mutation();

alter table public.checklist_template_items enable row level security;
alter table public.case_tasks enable row level security;
alter table public.case_ops_events enable row level security;

revoke all on table public.checklist_template_items from public, anon, authenticated, service_role;
revoke all on table public.case_tasks from public, anon, authenticated, service_role;
revoke all on table public.case_ops_events from public, anon, authenticated, service_role;
grant select on table public.checklist_template_items to authenticated;
grant select on table public.case_tasks to authenticated;
grant select on table public.case_ops_events to authenticated;

create policy checklist_template_items_staff_read
  on public.checklist_template_items for select to authenticated
  using (public.is_staff_mfa());
create policy case_tasks_staff_read
  on public.case_tasks for select to authenticated
  using (public.is_staff_mfa());
create policy case_ops_events_staff_read
  on public.case_ops_events for select to authenticated
  using (public.is_staff_mfa());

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
  if coalesce(public.is_staff_mfa(), false) is not true
     or coalesce(public.has_ops_role('approver'), false) is not true then
    raise exception 'Approver operational role with verified staff MFA is required to generate a checklist.'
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
  if coalesce(public.is_staff_mfa(), false) is not true
     or coalesce(public.has_ops_role('approver'), false) is not true then
    raise exception 'Approver operational role with verified staff MFA is required to add a checklist task.'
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
  if not v_has_active_ops_role then
    raise exception 'An active operational role is required to update checklist tasks.'
      using errcode = '42501';
  end if;
  v_is_approver := coalesce(public.has_ops_role('approver'), false);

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

revoke all on function public.normalize_service_tier(text) from public, anon;
revoke all on function public.touch_case_task_updated_at() from public, anon;
revoke all on function public.prevent_case_ops_event_mutation() from public, anon;
revoke all on function public.generate_case_tasks(uuid) from public, anon;
revoke all on function public.add_case_task(uuid, text, text, uuid, date) from public, anon;
revoke all on function public.update_case_task(uuid, jsonb) from public, anon;
grant execute on function public.normalize_service_tier(text) to authenticated;
grant execute on function public.generate_case_tasks(uuid) to authenticated;
grant execute on function public.add_case_task(uuid, text, text, uuid, date) to authenticated;
grant execute on function public.update_case_task(uuid, jsonb) to authenticated;

commit;
