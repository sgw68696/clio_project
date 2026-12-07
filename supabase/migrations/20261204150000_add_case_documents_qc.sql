-- Phase 3.3 document references, versions, and append-only QC reviews.
-- Supplied for manual execution; this migration has not been run.
begin;

create table public.case_documents (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete cascade,
  name text not null,
  form_code text,
  created_by uuid default auth.uid(),
  created_at timestamptz default now(),
  constraint case_documents_matter_name_key unique (matter_id, name)
);

create table public.case_document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.case_documents(id) on delete cascade,
  matter_id uuid not null references public.matters(id) on delete cascade,
  version_no integer not null,
  reference text not null,
  version_note text,
  prepared_by uuid default auth.uid(),
  prepared_at timestamptz default now(),
  status text not null default 'draft'
    check (status in ('draft', 'ready_for_qc', 'qc_passed', 'qc_failed', 'superseded')),
  constraint case_document_versions_document_version_key unique (document_id, version_no),
  constraint case_document_versions_reference_check check (
    length(btrim(reference)) between 3 and 1000
    and lower(btrim(reference)) not like 'javascript:%'
    and lower(btrim(reference)) not like 'data:%'
    and lower(btrim(reference)) not like 'vbscript:%'
  )
);
create index case_document_versions_matter_document_idx
  on public.case_document_versions (matter_id, document_id, version_no desc);

create table public.case_qc_reviews (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete cascade,
  document_version_id uuid not null references public.case_document_versions(id) on delete cascade,
  reviewer_id uuid default auth.uid(),
  outcome text not null check (outcome in ('pass', 'fail')),
  checks jsonb not null,
  comments text,
  issues text,
  same_person_as_preparer boolean not null default false,
  reviewed_at timestamptz default now()
);
create index case_qc_reviews_version_reviewed_idx
  on public.case_qc_reviews (document_version_id, reviewed_at desc);

create or replace function public.prevent_case_document_version_content_change()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
begin
  if new.id is distinct from old.id
     or new.document_id is distinct from old.document_id
     or new.matter_id is distinct from old.matter_id
     or new.version_no is distinct from old.version_no
     or new.reference is distinct from old.reference
     or new.version_note is distinct from old.version_note
     or new.prepared_by is distinct from old.prepared_by
     or new.prepared_at is distinct from old.prepared_at then
    raise exception 'Saved document version details cannot be edited. Add a new version instead.'
      using errcode = '55000';
  end if;
  return new;
end;
$function$;

create trigger case_document_versions_content_immutable
before update on public.case_document_versions
for each row execute function public.prevent_case_document_version_content_change();

create or replace function public.prevent_case_qc_review_mutation()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $function$
begin
  raise exception 'QC reviews are append-only and cannot be edited or deleted.'
    using errcode = '55000';
end;
$function$;

create trigger case_qc_reviews_no_update
before update on public.case_qc_reviews
for each row execute function public.prevent_case_qc_review_mutation();
create trigger case_qc_reviews_no_delete
before delete on public.case_qc_reviews
for each row execute function public.prevent_case_qc_review_mutation();

alter table public.case_documents enable row level security;
alter table public.case_document_versions enable row level security;
alter table public.case_qc_reviews enable row level security;

revoke all on table public.case_documents from public, anon, authenticated, service_role;
revoke all on table public.case_document_versions from public, anon, authenticated, service_role;
revoke all on table public.case_qc_reviews from public, anon, authenticated, service_role;
grant select on table public.case_documents to authenticated;
grant select on table public.case_document_versions to authenticated;
grant select on table public.case_qc_reviews to authenticated;

create policy case_documents_staff_read
  on public.case_documents for select to authenticated
  using (public.is_staff_mfa());
create policy case_document_versions_staff_read
  on public.case_document_versions for select to authenticated
  using (public.is_staff_mfa());
create policy case_qc_reviews_staff_read
  on public.case_qc_reviews for select to authenticated
  using (public.is_staff_mfa());

create or replace function public.add_case_document(
  p_matter_id uuid,
  p_name text,
  p_form_code text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_document_id uuid;
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to add a case document.' using errcode = '42501';
  end if;
  if not coalesce(public.has_ops_role('approver'), false)
     and not exists (
       select 1 from public.case_assignments as assignment
        where assignment.matter_id = p_matter_id
          and assignment.user_id = auth.uid()
          and assignment.role = 'preparer'
          and assignment.is_active
     ) then
    raise exception 'An active Preparer assignment or Approver operational role is required to add a case document.' using errcode = '42501';
  end if;
  if nullif(btrim(p_name), '') is null then
    raise exception 'Enter a document or form name.' using errcode = '22023';
  end if;
  perform 1 from public.matters where id = p_matter_id;
  if not found then raise exception 'Matter not found.' using errcode = 'P0002'; end if;

  begin
    insert into public.case_documents (matter_id, name, form_code, created_by)
    values (p_matter_id, btrim(p_name), nullif(btrim(p_form_code), ''), auth.uid())
    returning id into v_document_id;
  exception when unique_violation then
    raise exception 'A document with this name already exists on this case.' using errcode = '23505';
  end;

  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (p_matter_id, 'case_document_added', 'case_document', v_document_id, auth.uid(),
    jsonb_build_object('name', btrim(p_name), 'form_code', nullif(btrim(p_form_code), '')));
  return v_document_id;
end;
$function$;

create or replace function public.add_document_version(
  p_document_id uuid,
  p_reference text,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_document public.case_documents%rowtype;
  v_version_id uuid;
  v_version_no integer;
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to add a document version.' using errcode = '42501';
  end if;
  select document.* into v_document
    from public.case_documents as document
   where document.id = p_document_id
   for update;
  if not found then raise exception 'Case document not found.' using errcode = 'P0002'; end if;
  if not coalesce(public.has_ops_role('approver'), false)
     and not exists (
       select 1 from public.case_assignments as assignment
        where assignment.matter_id = v_document.matter_id
          and assignment.user_id = auth.uid()
          and assignment.role = 'preparer'
          and assignment.is_active
     ) then
    raise exception 'An active Preparer assignment or Approver operational role is required to add a document version.' using errcode = '42501';
  end if;
  if nullif(btrim(p_reference), '') is null or length(btrim(p_reference)) not between 3 and 1000 then
    raise exception 'The reference must contain between 3 and 1000 characters.' using errcode = '22023';
  end if;
  if lower(btrim(p_reference)) like 'javascript:%'
     or lower(btrim(p_reference)) like 'data:%'
     or lower(btrim(p_reference)) like 'vbscript:%' then
    raise exception 'The reference cannot use a javascript:, data:, or vbscript: scheme.' using errcode = '22023';
  end if;

  select coalesce(max(version.version_no), 0) + 1 into v_version_no
    from public.case_document_versions as version
   where version.document_id = p_document_id;
  update public.case_document_versions as version
     set status = 'superseded'
   where version.document_id = p_document_id
     and version.status <> 'superseded';
  insert into public.case_document_versions (
    document_id, matter_id, version_no, reference, version_note, prepared_by, prepared_at, status
  ) values (
    p_document_id, v_document.matter_id, v_version_no, btrim(p_reference), nullif(btrim(p_note), ''), auth.uid(), now(), 'draft'
  ) returning id into v_version_id;

  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_document.matter_id, 'document_version_added', 'case_document_version', v_version_id, auth.uid(),
    jsonb_build_object('document_id', p_document_id, 'version_no', v_version_no, 'reference', btrim(p_reference)));
  return v_version_id;
end;
$function$;

create or replace function public.mark_version_ready_for_qc(p_version_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_version public.case_document_versions%rowtype;
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to mark a version ready for QC.' using errcode = '42501';
  end if;
  select version.* into v_version
    from public.case_document_versions as version
   where version.id = p_version_id;
  if not found then raise exception 'Document version not found.' using errcode = 'P0002'; end if;
  perform 1 from public.case_documents where id = v_version.document_id for update;
  select version.* into v_version
    from public.case_document_versions as version
   where version.id = p_version_id
   for update;
  if not coalesce(public.has_ops_role('approver'), false)
     and not exists (
       select 1 from public.case_assignments as assignment
        where assignment.matter_id = v_version.matter_id
          and assignment.user_id = auth.uid()
          and assignment.role = 'preparer'
          and assignment.is_active
     ) then
    raise exception 'An active Preparer assignment or Approver operational role is required to send a version to QC.' using errcode = '42501';
  end if;
  if v_version.status <> 'draft' then
    raise exception 'Only a draft version can be marked ready for QC.' using errcode = '55000';
  end if;
  if exists (
    select 1 from public.case_document_versions as later
     where later.document_id = v_version.document_id and later.version_no > v_version.version_no
  ) then
    raise exception 'Only the latest document version can be marked ready for QC.' using errcode = '55000';
  end if;
  update public.case_document_versions set status = 'ready_for_qc' where id = p_version_id;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_version.matter_id, 'document_version_ready_for_qc', 'case_document_version', p_version_id, auth.uid(),
    jsonb_build_object('document_id', v_version.document_id, 'version_no', v_version.version_no));
  return p_version_id;
end;
$function$;

create or replace function public.submit_qc_review(
  p_version_id uuid,
  p_outcome text,
  p_checks jsonb,
  p_comments text default null,
  p_issues text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_version public.case_document_versions%rowtype;
  v_review_id uuid;
  v_required_keys text[] := array[
    'client_details', 'service_and_package', 'required_documents',
    'matches_source', 'formatting_complete', 'no_unresolved_issues'
  ];
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to submit a QC review.' using errcode = '42501';
  end if;
  select version.* into v_version
    from public.case_document_versions as version
   where version.id = p_version_id;
  if not found then raise exception 'Document version not found.' using errcode = 'P0002'; end if;
  perform 1 from public.case_documents where id = v_version.document_id for update;
  select version.* into v_version
    from public.case_document_versions as version
   where version.id = p_version_id
   for update;
  if not exists (
    select 1 from public.case_assignments as assignment
     where assignment.matter_id = v_version.matter_id
       and assignment.user_id = auth.uid()
       and assignment.role = 'qc_reviewer'
       and assignment.is_active
  ) then
    raise exception 'Only the active QC Reviewer assigned to this case can submit a QC review.' using errcode = '42501';
  end if;
  if v_version.status <> 'ready_for_qc' then
    raise exception 'Only a version marked ready for QC can be reviewed.' using errcode = '55000';
  end if;
  if exists (
    select 1 from public.case_document_versions as later
     where later.document_id = v_version.document_id and later.version_no > v_version.version_no
  ) then
    raise exception 'Only the latest document version can be reviewed.' using errcode = '55000';
  end if;
  if p_outcome is null or p_outcome not in ('pass', 'fail') then
    raise exception 'Choose Pass or Fail for the QC outcome.' using errcode = '22023';
  end if;
  if p_checks is null or jsonb_typeof(p_checks) <> 'object'
     or (select count(*) from jsonb_object_keys(p_checks)) <> 6
     or exists (select 1 from unnest(v_required_keys) as required(key) where not (p_checks ? required.key))
     or exists (
       select 1 from unnest(v_required_keys) as required(key)
        where jsonb_typeof(p_checks -> required.key) <> 'boolean'
     ) then
    raise exception 'Provide exactly the six QC checks, each with a true or false value.' using errcode = '22023';
  end if;
  if p_outcome = 'pass' and exists (
    select 1 from unnest(v_required_keys) as required(key) where p_checks -> required.key <> 'true'::jsonb
  ) then
    raise exception 'A QC review can pass only when all six checks are true.' using errcode = '23514';
  end if;
  if p_outcome = 'fail' and nullif(btrim(p_issues), '') is null then
    raise exception 'Describe the issues before failing this QC review.' using errcode = '23514';
  end if;

  insert into public.case_qc_reviews (
    matter_id, document_version_id, reviewer_id, outcome, checks, comments, issues, same_person_as_preparer, reviewed_at
  ) values (
    v_version.matter_id, p_version_id, auth.uid(), p_outcome, p_checks,
    nullif(btrim(p_comments), ''), nullif(btrim(p_issues), ''),
    auth.uid() = v_version.prepared_by, now()
  ) returning id into v_review_id;
  update public.case_document_versions
     set status = case when p_outcome = 'pass' then 'qc_passed' else 'qc_failed' end
   where id = p_version_id;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_version.matter_id, 'document_qc_review_submitted', 'case_qc_review', v_review_id, auth.uid(),
    jsonb_build_object(
      'document_version_id', p_version_id,
      'version_no', v_version.version_no,
      'outcome', p_outcome,
      'same_person_as_preparer', auth.uid() = v_version.prepared_by
    ));
  return v_review_id;
end;
$function$;

revoke all on function public.prevent_case_document_version_content_change() from public, anon;
revoke all on function public.prevent_case_qc_review_mutation() from public, anon;
revoke all on function public.add_case_document(uuid, text, text) from public, anon;
revoke all on function public.add_document_version(uuid, text, text) from public, anon;
revoke all on function public.mark_version_ready_for_qc(uuid) from public, anon;
revoke all on function public.submit_qc_review(uuid, text, jsonb, text, text) from public, anon;
grant execute on function public.add_case_document(uuid, text, text) to authenticated;
grant execute on function public.add_document_version(uuid, text, text) to authenticated;
grant execute on function public.mark_version_ready_for_qc(uuid) to authenticated;
grant execute on function public.submit_qc_review(uuid, text, jsonb, text, text) to authenticated;

commit;
