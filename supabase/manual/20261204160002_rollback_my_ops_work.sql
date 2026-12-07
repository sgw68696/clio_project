-- Manual rollback for Phase 3.4. This removes only the queue RPC.
begin;

drop function if exists public.my_ops_work(text);

commit;
