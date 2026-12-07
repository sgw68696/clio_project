-- Phase 3.1 rollback. This is destructive and is supplied for manual use only.
begin;

drop function if exists public.admin_deactivate_ops_role(uuid, text);
drop function if exists public.admin_assign_ops_role(text, text);
drop function if exists public.has_ops_role(text);
drop table if exists public.staff_ops_roles;

commit;
