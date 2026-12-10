begin;

-- Manual, text-only transcript uploads for the Phase 1 intake workflow.
-- Transcript text is attached directly to a case; no meeting vendor or audio
-- storage is required for this MVP path.
create table if not exists public.case_intake_transcripts (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete cascade,
  meeting_label text not null check (length(btrim(meeting_label)) between 1 and 120),
  meeting_at timestamptz,
  language text not null default 'unknown' check (language in ('en', 'es', 'unknown')),
  source_file_name text not null check (length(btrim(source_file_name)) between 1 and 255),
  transcript_text text not null check (length(btrim(transcript_text)) > 0),
  recording_consent_confirmed boolean not null check (recording_consent_confirmed),
  uploaded_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create index if not exists case_intake_transcripts_matter_created_idx
  on public.case_intake_transcripts (matter_id, created_at desc);

alter table public.case_intake_transcripts enable row level security;
revoke all on table public.case_intake_transcripts from public, anon, authenticated;
grant select, insert on table public.case_intake_transcripts to authenticated;

drop policy if exists case_intake_transcripts_case_read on public.case_intake_transcripts;
create policy case_intake_transcripts_case_read
  on public.case_intake_transcripts for select to authenticated
  using (public.can_access_matter(matter_id));

drop policy if exists case_intake_transcripts_intake_insert on public.case_intake_transcripts;
create policy case_intake_transcripts_intake_insert
  on public.case_intake_transcripts for insert to authenticated
  with check (
    uploaded_by = auth.uid()
    and public.can_access_matter(matter_id)
    and (
      public.has_full_case_access()
      or public.is_case_assignee(matter_id, 'intake_agent')
      or public.is_case_assignee(matter_id, 'approver')
    )
    and exists (
      select 1
        from public.meeting_recording_consents as consent
        join public.matters as matter
          on matter.id = consent.matter_id
         and matter.client_id = consent.client_id
       where consent.matter_id = case_intake_transcripts.matter_id
         and consent.consented
    )
  );

-- Let only staff assigned to this case verify that the client opted in.
drop policy if exists meeting_recording_consents_case_staff_read on public.meeting_recording_consents;
create policy meeting_recording_consents_case_staff_read
  on public.meeting_recording_consents for select to authenticated
  using (public.can_access_matter(matter_id));

-- Transcript rows are immutable through the client. Corrections are uploaded
-- as a new row, preserving the original text and uploader history.
commit;
