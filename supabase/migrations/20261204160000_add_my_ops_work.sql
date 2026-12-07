-- Phase 3.4 convenience queue for active operational staff.
-- Supplied for manual execution; this migration has not been run.
begin;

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
  if not exists (
    select 1
      from public.staff_ops_roles as ops
     where ops.user_id = auth.uid()
       and ops.is_active
  ) then
    raise exception 'An active operational role is required to view the work queue.' using errcode = '42501';
  end if;
  if p_scope = 'all' and not coalesce(public.has_ops_role('approver'), false) then
    raise exception 'Only an active Approver can view all assigned cases.' using errcode = '42501';
  end if;

  return query
  with scoped_matters as (
    select m.id, m.client_id, m.service_name, m.service_tier, m.matter_type, m.created_at
      from public.matters as m
     where (
       p_scope = 'mine'
       and exists (
         select 1 from public.case_assignments as mine
          where mine.matter_id = m.id
            and mine.user_id = auth.uid()
            and mine.is_active
       )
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

revoke all on function public.my_ops_work(text) from public, anon;
grant execute on function public.my_ops_work(text) to authenticated;

commit;
