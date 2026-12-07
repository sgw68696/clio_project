create table if not exists public.meeting_recording_consents (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users(id) on delete cascade,
  matter_id uuid not null references public.matters(id) on delete cascade,
  notice_version text not null,
  consented boolean not null,
  recorded_at timestamptz not null default now()
);

create unique index if not exists meeting_recording_consents_client_matter_version_key
  on public.meeting_recording_consents (client_id, matter_id, notice_version);

alter table public.meeting_recording_consents enable row level security;

drop policy if exists "Clients can read own recording consents" on public.meeting_recording_consents;
create policy "Clients can read own recording consents"
  on public.meeting_recording_consents
  for select to authenticated
  using (client_id = auth.uid());

grant select on public.meeting_recording_consents to authenticated;

create or replace function public.submit_meeting_recording_consent(
  p_matter_id uuid,
  p_consented boolean,
  p_notice_version text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  if p_consented is null or p_notice_version is null or btrim(p_notice_version) = '' then
    raise exception 'invalid consent response' using errcode = '22023';
  end if;

  select m.client_id
    into v_client_id
    from public.matters as m
   where m.id = p_matter_id;

  if v_client_id is null or v_client_id <> auth.uid() then
    raise exception 'matter unavailable' using errcode = 'P0002';
  end if;

  insert into public.meeting_recording_consents as rc
    (client_id, matter_id, notice_version, consented)
  values
    (auth.uid(), p_matter_id, btrim(p_notice_version), p_consented)
  on conflict (client_id, matter_id, notice_version)
  do update set
    consented = excluded.consented,
    recorded_at = now();
end;
$$;

revoke all on function public.submit_meeting_recording_consent(uuid, boolean, text)
  from public, anon, authenticated;

grant execute on function public.submit_meeting_recording_consent(uuid, boolean, text)
  to authenticated;
