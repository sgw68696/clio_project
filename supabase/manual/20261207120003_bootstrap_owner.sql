-- ═══════════════════════════════════════════════════════════════
-- OWNER BOOTSTRAP — run ONCE per environment, as the database owner
-- (SQL editor / service role), AFTER 20261207120000 is applied.
--
-- Replace the e-mail with the one the owner signed on the Staff Mapping
-- Report. This is the only way an 'owner' row is ever created; the app
-- cannot create one. Operations Manager (Tosin) is then granted by the
-- owner in the Team page (owner_set_staff_access), not here.
-- ═══════════════════════════════════════════════════════════════
begin;
do $$
declare
  v_email constant text := 'REPLACE_WITH_OWNER_EMAIL';
  v_user uuid;
begin
  if v_email = 'REPLACE_WITH_OWNER_EMAIL' then
    raise exception 'Edit v_email first.';
  end if;
  select id into v_user from auth.users
   where lower(email) = lower(v_email) and raw_app_meta_data ->> 'role' = 'admin';
  if v_user is null then
    raise exception 'No admin account with that e-mail.';
  end if;
  if exists (select 1 from public.staff_access where access_level = 'owner' and is_active) then
    raise exception 'An active owner already exists. Nothing changed.';
  end if;
  insert into public.staff_access (user_id, access_level, granted_by, note)
  values (v_user, 'owner', null, 'bootstrap from signed Staff Mapping Report');
  insert into public.staff_role_events (actor_id, target_user_id, action, role, details)
  values (null, v_user, 'access_granted', 'owner', jsonb_build_object('source', 'bootstrap_owner.sql'));
end $$;
commit;
