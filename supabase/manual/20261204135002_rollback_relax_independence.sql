-- Roll back the relaxation and restore the Phase 3.2a independence trigger.
-- Destructive only to the replacement function; assignment rows are untouched.
begin;

create or replace function public.enforce_case_assignment_independence()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
declare
  v_conflicting_role text;
begin
  if new.is_active is not true or new.role not in ('preparer', 'qc_reviewer') then
    return new;
  end if;

  -- Serialize active role changes within a matter so two concurrent writes
  -- cannot assign the same person as both preparer and QC reviewer.
  perform 1
    from public.matters
   where id = new.matter_id
   for update;

  select existing.role
    into v_conflicting_role
    from public.case_assignments as existing
   where existing.matter_id = new.matter_id
     and existing.user_id = new.user_id
     and existing.is_active
     and existing.role in ('preparer', 'qc_reviewer')
     and existing.role <> new.role
     and existing.id <> new.id
   limit 1;

  if v_conflicting_role is not null then
    raise exception
      'Preparer and QC Reviewer must be different people. This person is already assigned as % and cannot also be assigned as % on the same matter.',
      v_conflicting_role,
      new.role
      using errcode = '23514';
  end if;

  return new;
end;
$function$;

create trigger case_assignments_independence_guard
before insert or update of matter_id, role, user_id, is_active
on public.case_assignments
for each row
execute function public.enforce_case_assignment_independence();

revoke all on function public.enforce_case_assignment_independence() from public, anon;

-- Restore the original assign_case_role definition exactly as in the setup
-- migration so its approver gate, active role check, replacement behavior,
-- history, security definer, and fixed search_path remain unchanged.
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
  if coalesce(public.is_staff_mfa(), false) is not true
     or coalesce(public.has_ops_role('approver'), false) is not true then
    raise exception 'Approver operational role with verified staff MFA is required to manage case assignments.'
      using errcode = '42501';
  end if;

  if p_role is null or p_role not in ('preparer', 'qc_reviewer', 'approver') then
    raise exception 'Invalid case role. Choose preparer, qc_reviewer, or approver.'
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

  return v_assignment_id;
end;
$function$;

revoke all on function public.assign_case_role(uuid, text, uuid, text) from public, anon;
grant execute on function public.assign_case_role(uuid, text, uuid, text) to authenticated;

commit;
