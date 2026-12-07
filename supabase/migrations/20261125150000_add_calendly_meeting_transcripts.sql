create table if not exists public.calendly_meeting_transcripts (
  id uuid primary key default gen_random_uuid(),
  calendly_recap_uri text not null unique,
  calendly_event_uri text not null,
  booking_id uuid references public.calendly_bookings(id) on delete cascade,
  client_id uuid references auth.users(id) on delete cascade,
  matter_id uuid references public.matters(id) on delete cascade,
  event_name text,
  starts_at timestamptz,
  ends_at timestamptz,
  matched_invitee_email text,
  transcript text not null,
  match_status text not null default 'matched'
    check (match_status in ('matched', 'needs_review')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendly_meeting_transcripts_match_fields_check check (
    (match_status = 'matched' and booking_id is not null and client_id is not null and matter_id is not null)
    or match_status = 'needs_review'
  )
);

create index if not exists calendly_meeting_transcripts_matter_created_idx
  on public.calendly_meeting_transcripts (matter_id, created_at desc);

create index if not exists calendly_meeting_transcripts_review_created_idx
  on public.calendly_meeting_transcripts (match_status, created_at desc)
  where match_status = 'needs_review';

alter table public.calendly_meeting_transcripts enable row level security;

revoke all on public.calendly_meeting_transcripts from anon, authenticated;
grant select on public.calendly_meeting_transcripts to authenticated;
grant all on public.calendly_meeting_transcripts to service_role;

drop policy if exists calendly_meeting_transcripts_staff_read
  on public.calendly_meeting_transcripts;
create policy calendly_meeting_transcripts_staff_read
  on public.calendly_meeting_transcripts
  for select to authenticated
  using (public.is_staff_mfa());

create or replace function public.resolve_calendly_meeting_transcript(
  p_transcript_id uuid,
  p_booking_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_uri text;
  v_client_id uuid;
  v_matter_id uuid;
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'verified staff access required' using errcode = '42501';
  end if;

  select transcript.calendly_event_uri
    into v_event_uri
    from public.calendly_meeting_transcripts as transcript
   where transcript.id = p_transcript_id
     and transcript.match_status = 'needs_review';

  if v_event_uri is null then
    raise exception 'transcript is not awaiting review' using errcode = 'P0002';
  end if;

  select booking.client_id, booking.matter_id
    into v_client_id, v_matter_id
    from public.calendly_bookings as booking
    join public.matters as matter
      on matter.id = booking.matter_id
     and matter.client_id = booking.client_id
   where booking.id = p_booking_id
     and booking.calendly_event_uri = v_event_uri;

  if v_client_id is null or v_matter_id is null then
    raise exception 'booking does not match the transcript event and client case'
      using errcode = '22023';
  end if;

  update public.calendly_meeting_transcripts
     set booking_id = p_booking_id,
         client_id = v_client_id,
         matter_id = v_matter_id,
         match_status = 'matched',
         updated_at = now()
   where id = p_transcript_id
     and match_status = 'needs_review';
end;
$$;

revoke all on function public.resolve_calendly_meeting_transcript(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.resolve_calendly_meeting_transcript(uuid, uuid)
  to authenticated;
