-- Phase 3.2a rollback. Destructive; supplied for manual use only.
begin;

drop function if exists public.list_ops_staff(text);
drop function if exists public.unassign_case_role(uuid, text);
drop function if exists public.assign_case_role(uuid, text, uuid, text);
drop function if exists public.enforce_case_assignment_independence();
drop table if exists public.case_assignments;

commit;
