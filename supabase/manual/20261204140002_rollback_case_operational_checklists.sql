-- Phase 3.2b rollback. Destructive; supplied for manual execution only.
begin;

drop function if exists public.update_case_task(uuid, jsonb);
drop function if exists public.add_case_task(uuid, text, text, uuid, date);
drop function if exists public.generate_case_tasks(uuid);
drop function if exists public.normalize_service_tier(text);
drop trigger if exists case_tasks_updated_at on public.case_tasks;
drop trigger if exists case_ops_events_no_update on public.case_ops_events;
drop trigger if exists case_ops_events_no_delete on public.case_ops_events;
drop function if exists public.touch_case_task_updated_at();
drop function if exists public.prevent_case_ops_event_mutation();

drop table if exists public.case_ops_events;
drop table if exists public.case_tasks;
drop table if exists public.checklist_template_items;

commit;
