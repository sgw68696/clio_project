-- ═══════════════════════════════════════════════════════════════
-- STAFF MFA SWITCH (dev / staging only)
--
-- Why: the database shows staff data only to admin sessions that passed
-- TOTP (aal2). With VITE_MFA_ENABLED=false nobody passes TOTP, so every
-- admin, even the Owner, sees "No department access". The browser flag can't
-- change that, and must not: anyone can edit it.
--
-- This file adds a switch that lives in the DATABASE and can be changed
-- only from the SQL editor (no app user can read or write it):
--   staff_mfa_required = true   (default, same as today)
--   staff_mfa_required = false  → admins signed in with only a password
--                                 get their normal role-based access, and
--                                 the Owner can approve in Gold Review
--                                 without re-entering a code.
-- Roles still apply either way: department staff still see only their own
-- department and cases. Only the second sign-in step is skipped.
--
-- ⚠️ NEVER turn it off on production. With it off, anyone holding an admin
-- password can read every client's data. The project in this repo's .env may
-- be production.
--
-- Run one numbered step at a time.
-- ═══════════════════════════════════════════════════════════════

-- ── 1. Install the switch (safe on any database; changes nothing) ─
-- Requirement stays ON. Re-running is harmless.
begin;

create table if not exists public.app_security_settings (
  key text primary key,
  value boolean not null,
  updated_at timestamptz not null default now(),
  note text
);
alter table public.app_security_settings enable row level security;
revoke all on table public.app_security_settings from public, anon, authenticated;
insert into public.app_security_settings (key, value, note)
values ('staff_mfa_required', true, 'false = dev/staging only; never on production')
on conflict (key) do nothing;

create or replace function public.staff_mfa_required()
returns boolean language sql stable security definer set search_path = public, pg_temp as $function$
  select coalesce((select value from public.app_security_settings where key = 'staff_mfa_required'), true);
$function$;
revoke all on function public.staff_mfa_required() from public, anon, authenticated;

-- Same as before, plus the switch: an admin at aal2, or any admin when the
-- requirement is off.
create or replace function public.is_staff_mfa()
returns boolean language sql stable security definer set search_path to 'public' as $function$
  select public.is_staff_or_admin()
     and (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2' or not public.staff_mfa_required());
$function$;

-- Gold Review approval normally needs a TOTP code from the last 10 minutes.
-- With the requirement off there is no code, so only the role check applies
-- (approval is still Owner-only: submit_gold_review checks is_owner()).
create or replace function public.mfa_is_fresh(p_max_age_seconds integer default 600)
returns boolean language sql stable security definer set search_path = public, pg_temp as $function$
  select coalesce(public.is_staff_mfa(), false) and (
    not public.staff_mfa_required()
    or exists (
      select 1
        from jsonb_array_elements(
               case when jsonb_typeof(auth.jwt() -> 'amr') = 'array' then auth.jwt() -> 'amr' else '[]'::jsonb end
             ) as e
       where e ->> 'method' in ('totp', 'mfa/totp')
         and (e ->> 'timestamp') ~ '^[0-9]+$'
         and (e ->> 'timestamp')::bigint >= extract(epoch from now())::bigint - p_max_age_seconds
    )
  );
$function$;

commit;

-- ── 2. Current state (read-only) ───────────────────────────────
select key, value as required, updated_at, note
  from public.app_security_settings where key = 'staff_mfa_required';

-- ── 3. Turn MFA requirement OFF (dev / staging ONLY) ───────────
-- update public.app_security_settings
--    set value = false, updated_at = now(), note = 'off for dev testing'
--  where key = 'staff_mfa_required';

-- ── 4. Turn it back ON (do this before any real client data) ───
-- update public.app_security_settings
--    set value = true, updated_at = now(), note = null
--  where key = 'staff_mfa_required';
