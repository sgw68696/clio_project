-- ═══════════════════════════════════════════════════════════════
-- DEPARTMENT WORKFLOW — HANDOFFS, GOLD REVIEW, STORAGE, RELEASE (Scope B)
--
-- STAGING FIRST. Requires 20261207120000_dept_security_and_roles.sql.
--
-- Case flow (matters.ops_state, workflow_version = 2 only):
--   intake → preparation → qc → gold_review → released → completed
--   qc → preparation           (QC sends the case back for correction)
--   gold_review → preparation  (Owner rejects; a new version is required)
--   released → gold_review     (Owner revokes a release)
--
-- Gates (linear, no circularity):
--   preparation → qc        every required document's latest version is
--                           ready_for_qc or qc_passed; QC Reviewer assigned
--                           and is not the Preparer
--   qc → gold_review        every required document's latest version is
--                           qc_passed
--   gold_review → released  release_case(): every required document's
--                           latest version has a valid Owner approval whose
--                           SHA-256 matches the stored file
--   released → completed    Owner / Operations Manager
--
-- Legacy cases (workflow_version = 1) are not touched. Their journey
-- history is never rewritten. start_case_workflow() opts a case in.
-- ═══════════════════════════════════════════════════════════════
begin;

-- ── 1. Document and version columns ────────────────────────────
alter table public.case_documents
  add column is_required boolean not null default true;

alter table public.case_document_versions
  add column storage_path text unique,
  add column file_name text,
  add column mime_type text,
  add column size_bytes bigint check (size_bytes is null or size_bytes between 1 and 26214400),
  add column sha256 text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  add column finalized_at timestamptz;

alter table public.case_document_versions drop constraint case_document_versions_status_check;
alter table public.case_document_versions add constraint case_document_versions_status_check
  check (status in ('draft', 'ready_for_qc', 'qc_passed', 'qc_failed', 'rejected', 'superseded'));

-- File identity is write-once: path / name / type never change, and the
-- server-computed hash and size go from NULL to a value exactly once.
create or replace function public.protect_case_version_file_fields()
returns trigger language plpgsql set search_path = public, pg_temp as $function$
begin
  if new.storage_path is distinct from old.storage_path
     or new.file_name is distinct from old.file_name
     or new.mime_type is distinct from old.mime_type then
    raise exception 'A stored file cannot be replaced. Upload a new version instead.' using errcode = '55000';
  end if;
  if old.sha256 is not null and (
       new.sha256 is distinct from old.sha256
       or new.size_bytes is distinct from old.size_bytes
       or new.finalized_at is distinct from old.finalized_at) then
    raise exception 'The file hash of a finalized version cannot change.' using errcode = '55000';
  end if;
  return new;
end;
$function$;
create trigger case_document_versions_file_immutable
  before update on public.case_document_versions
  for each row execute function public.protect_case_version_file_fields();

-- ── 2. Final approvals (Genie Gold Review = Owner only) ────────
create table public.case_final_approvals (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete cascade,
  document_version_id uuid not null references public.case_document_versions(id) on delete cascade,
  decision text not null check (decision in ('approved', 'rejected')),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  note text,
  decided_by uuid not null,
  decided_at timestamptz not null default now(),
  invalidated_at timestamptz,
  invalidated_reason text
);
create unique index case_final_approvals_one_valid_idx
  on public.case_final_approvals (document_version_id)
  where decision = 'approved' and invalidated_at is null;
create index case_final_approvals_matter_idx on public.case_final_approvals (matter_id, decided_at desc);

-- Enforced for every writer, including SECURITY DEFINER code and the
-- service role: the decider must be the active Owner.
create or replace function public.enforce_final_approval_rules()
returns trigger language plpgsql set search_path = public, pg_temp as $function$
begin
  if tg_op = 'INSERT' then
    if not exists (
      select 1 from public.staff_access as a
       where a.user_id = new.decided_by and a.access_level = 'owner' and a.is_active
    ) then
      raise exception 'Only the Owner can record a Gold Review decision.' using errcode = '42501';
    end if;
    if new.invalidated_at is not null then
      raise exception 'A new decision cannot be created already invalidated.' using errcode = '22023';
    end if;
    return new;
  end if;
  if tg_op = 'DELETE' then
    raise exception 'Gold Review decisions cannot be deleted.' using errcode = '55000';
  end if;
  if old.invalidated_at is not null
     or (to_jsonb(new) - 'invalidated_at' - 'invalidated_reason')
        is distinct from (to_jsonb(old) - 'invalidated_at' - 'invalidated_reason') then
    raise exception 'Gold Review decisions are append-only. They can only be invalidated once.' using errcode = '55000';
  end if;
  return new;
end;
$function$;
create trigger case_final_approvals_rules
  before insert or update or delete on public.case_final_approvals
  for each row execute function public.enforce_final_approval_rules();

-- ── 3. Client releases ─────────────────────────────────────────
create table public.client_document_releases (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters(id) on delete cascade,
  document_version_id uuid not null references public.case_document_versions(id) on delete cascade,
  approval_id uuid not null references public.case_final_approvals(id),
  released_by uuid not null,
  released_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid,
  revoke_reason text
);
create unique index client_document_releases_one_active_idx
  on public.client_document_releases (document_version_id) where revoked_at is null;
create index client_document_releases_matter_idx on public.client_document_releases (matter_id);

create or replace function public.enforce_release_rules()
returns trigger language plpgsql set search_path = public, pg_temp as $function$
begin
  if tg_op = 'INSERT' then
    if not exists (
      select 1 from public.staff_access as a
       where a.user_id = new.released_by and a.access_level = 'owner' and a.is_active
    ) then
      raise exception 'Only the Owner can release documents to the client.' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.case_final_approvals as fa
        join public.case_document_versions as v on v.id = fa.document_version_id
       where fa.id = new.approval_id
         and fa.document_version_id = new.document_version_id
         and fa.decision = 'approved' and fa.invalidated_at is null
         and v.sha256 is not null and v.sha256 = fa.sha256
    ) then
      raise exception 'Only an Owner-approved version with a matching file hash can be released.' using errcode = '23514';
    end if;
    return new;
  end if;
  if tg_op = 'DELETE' then
    raise exception 'Release records cannot be deleted. Revoke the release instead.' using errcode = '55000';
  end if;
  if old.revoked_at is not null
     or (to_jsonb(new) - 'revoked_at' - 'revoked_by' - 'revoke_reason')
        is distinct from (to_jsonb(old) - 'revoked_at' - 'revoked_by' - 'revoke_reason') then
    raise exception 'Release records can only be revoked, once.' using errcode = '55000';
  end if;
  return new;
end;
$function$;
create trigger client_document_releases_rules
  before insert or update or delete on public.client_document_releases
  for each row execute function public.enforce_release_rules();

-- ── 4. Version status guards (one place, whatever RPC calls) ───
create or replace function public.guard_case_version_status()
returns trigger language plpgsql set search_path = public, pg_temp as $function$
declare
  v_workflow smallint;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  -- Ready for QC needs a finalized file on department-workflow cases.
  if new.status = 'ready_for_qc' then
    select workflow_version into v_workflow from public.matters where id = new.matter_id;
    if v_workflow = 2 and new.storage_path is null then
      raise exception 'Department-workflow cases need an uploaded file, not only a reference.' using errcode = '23514';
    end if;
    if new.storage_path is not null and new.sha256 is null then
      raise exception 'The upload has not been finalized yet. Wait for the file check to finish.' using errcode = '23514';
    end if;
  end if;
  -- A released version cannot be superseded until the Owner revokes it.
  if new.status = 'superseded' and exists (
    select 1 from public.client_document_releases as r
     where r.document_version_id = old.id and r.revoked_at is null
  ) then
    raise exception 'This version has been released to the client. The Owner must revoke the release before a new version is added.'
      using errcode = '55000';
  end if;
  return new;
end;
$function$;
create trigger case_document_versions_status_guard
  before update of status on public.case_document_versions
  for each row execute function public.guard_case_version_status();

-- Department-workflow cases only accept versions backed by an uploaded file
-- (begin_version_upload). Reference-only versions stay available to legacy
-- cases through add_document_version.
create or replace function public.guard_case_version_insert()
returns trigger language plpgsql set search_path = public, pg_temp as $function$
begin
  if new.storage_path is null
     and exists (select 1 from public.matters where id = new.matter_id and workflow_version = 2) then
    raise exception 'Department-workflow cases need an uploaded file. Use Upload version.' using errcode = '23514';
  end if;
  return new;
end;
$function$;
create trigger case_document_versions_insert_guard
  before insert on public.case_document_versions
  for each row execute function public.guard_case_version_insert();

-- Approval invalidation: a superseded version loses its approval.
create or replace function public.invalidate_superseded_approvals()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $function$
begin
  update public.case_final_approvals
     set invalidated_at = now(), invalidated_reason = 'superseded_by_new_version'
   where document_version_id = new.id and invalidated_at is null and decision = 'approved';
  return new;
end;
$function$;
create trigger case_document_versions_invalidate_approvals
  after update of status on public.case_document_versions
  for each row when (new.status = 'superseded' and old.status is distinct from 'superseded')
  execute function public.invalidate_superseded_approvals();

-- ── 5. Internal helpers (not callable by clients or staff) ─────
create or replace function public.mfa_is_fresh(p_max_age_seconds integer default 600)
returns boolean language sql stable security definer set search_path = public, pg_temp as $function$
  select coalesce(public.is_staff_mfa(), false) and exists (
    select 1
      from jsonb_array_elements(
             case when jsonb_typeof(auth.jwt() -> 'amr') = 'array' then auth.jwt() -> 'amr' else '[]'::jsonb end
           ) as e
     where e ->> 'method' in ('totp', 'mfa/totp')
       and (e ->> 'timestamp') ~ '^[0-9]+$'
       and (e ->> 'timestamp')::bigint >= extract(epoch from now())::bigint - p_max_age_seconds
  );
$function$;

create or replace function public.workflow_record_stage(p_matter_id uuid, p_stage text, p_event text)
returns void language plpgsql security definer set search_path = public, pg_temp as $function$
begin
  if not exists (select 1 from public.journey_stages where matter_id = p_matter_id and stage = p_stage) then
    insert into public.journey_stages (matter_id, stage, status, details)
    values (p_matter_id, p_stage, 'completed',
            jsonb_build_object('recorded_at', now(), 'recorded_from', 'department_workflow', 'event', p_event));
  end if;
end;
$function$;

create or replace function public.workflow_set_state(p_matter_id uuid, p_from text, p_to text, p_note text)
returns void language plpgsql security definer set search_path = public, pg_temp as $function$
begin
  update public.matters
     set ops_state = p_to, ops_state_changed_at = now()
   where id = p_matter_id and ops_state = p_from;
  if not found then
    raise exception 'The case is no longer in %. Refresh and try again.', p_from using errcode = '40001';
  end if;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (p_matter_id, 'case_state_changed', 'case', p_matter_id, auth.uid(),
          jsonb_build_object('from', p_from, 'to', p_to, 'note', nullif(btrim(p_note), '')));
end;
$function$;

-- Latest version per document on a case, with its validity flags.
create or replace function public.case_document_status(p_matter_id uuid)
returns table (document_id uuid, name text, is_required boolean, version_id uuid, version_no integer,
               version_status text, sha256 text, has_valid_approval boolean, is_released boolean)
language sql stable security definer set search_path = public, pg_temp as $function$
  select d.id, d.name, d.is_required, v.id, v.version_no, v.status, v.sha256,
         exists (select 1 from public.case_final_approvals as fa
                  where fa.document_version_id = v.id and fa.decision = 'approved'
                    and fa.invalidated_at is null and fa.sha256 = v.sha256),
         exists (select 1 from public.client_document_releases as r
                  where r.document_version_id = v.id and r.revoked_at is null)
    from public.case_documents as d
    left join lateral (
      select * from public.case_document_versions as x
       where x.document_id = d.id order by x.version_no desc limit 1
    ) as v on true
   where d.matter_id = p_matter_id
     and public.can_access_matter(p_matter_id);
$function$;

-- ── 6. Opt a case into the department workflow ─────────────────
create or replace function public.start_case_workflow(p_matter_id uuid)
returns text language plpgsql security definer set search_path = public, pg_temp as $function$
declare
  v_matter public.matters%rowtype;
begin
  if not public.has_full_case_access() then
    raise exception 'Only the Owner or the Operations Manager can start the department workflow.' using errcode = '42501';
  end if;
  select * into v_matter from public.matters where id = p_matter_id for update;
  if not found then raise exception 'Matter not found.' using errcode = 'P0002'; end if;
  if v_matter.workflow_version = 2 then
    raise exception 'This case already uses the department workflow.' using errcode = '55000';
  end if;
  if exists (select 1 from public.journey_stages
              where matter_id = p_matter_id
                and stage in ('Genie Final Check', 'Genie Portal', 'Wish Granted')) then
    raise exception 'This legacy case is already at Final Check or later. Finish it in the Journey Workbench.' using errcode = '55000';
  end if;
  update public.matters
     set workflow_version = 2, ops_state = 'intake', ops_state_changed_at = now()
   where id = p_matter_id;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (p_matter_id, 'workflow_started', 'case', p_matter_id, auth.uid(), jsonb_build_object('state', 'intake'));
  return 'intake';
end;
$function$;

-- ── 7. Handoffs ────────────────────────────────────────────────
create or replace function public.advance_case(p_matter_id uuid, p_to_state text, p_note text default null)
returns text language plpgsql security definer set search_path = public, pg_temp as $function$
declare
  v_matter public.matters%rowtype;
  v_from text;
  v_preparer uuid;
  v_reviewer uuid;
  v_blocking text;
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required.' using errcode = '42501';
  end if;
  select * into v_matter from public.matters where id = p_matter_id for update;
  if not found or not public.can_access_matter(p_matter_id) then
    raise exception 'Case not found or you are not assigned to it.' using errcode = '42501';
  end if;
  if v_matter.workflow_version <> 2 then
    raise exception 'This is a legacy case. Start the department workflow first.' using errcode = '55000';
  end if;
  v_from := v_matter.ops_state;

  select user_id into v_preparer from public.case_assignments
   where matter_id = p_matter_id and role = 'preparer' and is_active;
  select user_id into v_reviewer from public.case_assignments
   where matter_id = p_matter_id and role = 'qc_reviewer' and is_active;

  if v_from = 'intake' and p_to_state = 'preparation' then
    if not (public.can_manage_case(p_matter_id) or public.is_case_assignee(p_matter_id, 'intake_agent')) then
      raise exception 'Only Intake, the Case Manager or Operations can hand this case to Preparation.' using errcode = '42501';
    end if;
    if v_preparer is null then
      raise exception 'Assign a Preparer before handing the case to Preparation.' using errcode = '23514';
    end if;
    perform public.workflow_set_state(p_matter_id, v_from, p_to_state, p_note);
    perform public.workflow_record_stage(p_matter_id, 'Genie Workshop', 'preparation_started');

  elsif v_from = 'preparation' and p_to_state = 'qc' then
    if not (public.can_manage_case(p_matter_id) or public.is_case_assignee(p_matter_id, 'preparer')) then
      raise exception 'Only the Preparer, the Case Manager or Operations can send this case to QC.' using errcode = '42501';
    end if;
    if v_reviewer is null then
      raise exception 'Assign a QC Reviewer before sending the case to QC.' using errcode = '23514';
    end if;
    if v_reviewer = v_preparer then
      raise exception 'The QC Reviewer must be a different person from the Preparer.' using errcode = '23514';
    end if;
    if not exists (select 1 from public.case_documents where matter_id = p_matter_id and is_required) then
      raise exception 'Add at least one required document before sending the case to QC.' using errcode = '23514';
    end if;
    select string_agg(s.name, ', ' order by s.name) into v_blocking
      from public.case_document_status(p_matter_id) as s
     where s.is_required and coalesce(s.version_status, '') not in ('ready_for_qc', 'qc_passed');
    if v_blocking is not null then
      raise exception 'These required documents are not ready for QC: %', v_blocking using errcode = '23514';
    end if;
    perform public.workflow_set_state(p_matter_id, v_from, p_to_state, p_note);

  elsif v_from = 'qc' and p_to_state = 'preparation' then
    if not (public.can_manage_case(p_matter_id) or public.is_case_assignee(p_matter_id, 'qc_reviewer')) then
      raise exception 'Only the QC Reviewer, the Case Manager or Operations can return this case.' using errcode = '42501';
    end if;
    if nullif(btrim(p_note), '') is null then
      raise exception 'Explain what needs correcting before returning the case.' using errcode = '23514';
    end if;
    perform public.workflow_set_state(p_matter_id, v_from, p_to_state, p_note);

  elsif v_from = 'qc' and p_to_state = 'gold_review' then
    if not (public.can_manage_case(p_matter_id) or public.is_case_assignee(p_matter_id, 'qc_reviewer')) then
      raise exception 'Only the QC Reviewer, the Case Manager or Operations can send this case to Gold Review.' using errcode = '42501';
    end if;
    select string_agg(s.name, ', ' order by s.name) into v_blocking
      from public.case_document_status(p_matter_id) as s
     where s.is_required and coalesce(s.version_status, '') <> 'qc_passed';
    if v_blocking is not null then
      raise exception 'These required documents have not passed QC: %', v_blocking using errcode = '23514';
    end if;
    perform public.workflow_set_state(p_matter_id, v_from, p_to_state, p_note);
    perform public.workflow_record_stage(p_matter_id, 'Genie Final Check', 'gold_review_started');

  elsif v_from = 'gold_review' and p_to_state = 'preparation' then
    if not public.is_owner() then
      raise exception 'Only the Owner can return a case from Gold Review.' using errcode = '42501';
    end if;
    if nullif(btrim(p_note), '') is null then
      raise exception 'Explain what needs correcting before returning the case.' using errcode = '23514';
    end if;
    perform public.workflow_set_state(p_matter_id, v_from, p_to_state, p_note);

  elsif v_from = 'released' and p_to_state = 'completed' then
    if not public.has_full_case_access() then
      raise exception 'Only the Owner or the Operations Manager can complete a case.' using errcode = '42501';
    end if;
    perform public.workflow_set_state(p_matter_id, v_from, p_to_state, p_note);
    update public.matters set completed_at = coalesce(completed_at, now()) where id = p_matter_id;
    perform public.workflow_record_stage(p_matter_id, 'Wish Granted', 'case_completed');

  elsif p_to_state = 'released' then
    raise exception 'Use Release to client in Gold Review. Release needs Owner approval of every required document.' using errcode = '55000';
  else
    raise exception 'A case cannot move from % to %.', coalesce(v_from, '(none)'), coalesce(p_to_state, '(none)') using errcode = '55000';
  end if;
  return p_to_state;
end;
$function$;

-- ── 8. Genie Gold Review: Owner decision on one exact version ──
create or replace function public.submit_gold_review(
  p_version_id uuid, p_decision text, p_sha256 text, p_note text default null
)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $function$
declare
  v_matter_id uuid;
  v_matter public.matters%rowtype;
  v_version public.case_document_versions%rowtype;
  v_id uuid;
begin
  if not public.is_owner() then
    raise exception 'Only the Owner can make the Genie Gold Review decision.' using errcode = '42501';
  end if;
  if not public.mfa_is_fresh(600) then
    raise exception 'Re-verify your authenticator code (within the last 10 minutes) before approving.' using errcode = '42501';
  end if;
  if p_decision is null or p_decision not in ('approved', 'rejected') then
    raise exception 'Choose approve or reject.' using errcode = '22023';
  end if;
  select matter_id into v_matter_id from public.case_document_versions where id = p_version_id;
  if not found then raise exception 'Document version not found.' using errcode = 'P0002'; end if;
  -- Lock order everywhere: matter → document → version.
  select * into v_matter from public.matters where id = v_matter_id for update;
  perform 1 from public.case_documents
   where id = (select document_id from public.case_document_versions where id = p_version_id) for update;
  select * into v_version from public.case_document_versions where id = p_version_id for update;

  if v_matter.workflow_version <> 2 or v_matter.ops_state <> 'gold_review' then
    raise exception 'The case is not in Gold Review.' using errcode = '55000';
  end if;
  if exists (select 1 from public.case_document_versions
              where document_id = v_version.document_id and version_no > v_version.version_no) then
    raise exception 'Only the latest version can be decided.' using errcode = '55000';
  end if;
  if v_version.status <> 'qc_passed' then
    raise exception 'Only a version that passed QC can be decided.' using errcode = '55000';
  end if;
  if v_version.sha256 is null then
    raise exception 'This version has no verified file.' using errcode = '23514';
  end if;
  if p_sha256 is null or lower(btrim(p_sha256)) <> v_version.sha256 then
    raise exception 'The file you reviewed does not match the stored version. Reload and review again.' using errcode = '23514';
  end if;
  if auth.uid() = v_version.prepared_by or exists (
    select 1 from public.case_qc_reviews
     where document_version_id = p_version_id and reviewer_id = auth.uid()
  ) then
    raise exception 'The Owner cannot give final approval on a document they prepared or QC-reviewed.' using errcode = '42501';
  end if;
  if p_decision = 'approved' and exists (
    select 1 from public.case_final_approvals
     where document_version_id = p_version_id and decision = 'approved' and invalidated_at is null
  ) then
    raise exception 'This version is already approved.' using errcode = '23505';
  end if;
  if p_decision = 'rejected' and nullif(btrim(p_note), '') is null then
    raise exception 'Explain why the document is rejected.' using errcode = '23514';
  end if;

  insert into public.case_final_approvals (matter_id, document_version_id, decision, sha256, note, decided_by)
  values (v_matter.id, p_version_id, p_decision, v_version.sha256, nullif(btrim(p_note), ''), auth.uid())
  returning id into v_id;

  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_matter.id, 'gold_review_' || p_decision, 'case_document_version', p_version_id, auth.uid(),
          jsonb_build_object('version_no', v_version.version_no, 'sha256', v_version.sha256));

  if p_decision = 'rejected' then
    update public.case_document_versions set status = 'rejected' where id = p_version_id;
    perform public.workflow_set_state(v_matter.id, 'gold_review', 'preparation', p_note);
  end if;
  return v_id;
end;
$function$;

-- ── 9. Release to the client (atomic) ──────────────────────────
create or replace function public.release_case(p_matter_id uuid)
returns integer language plpgsql security definer set search_path = public, pg_temp as $function$
declare
  v_matter public.matters%rowtype;
  v_blocking text;
  v_count integer := 0;
  r record;
begin
  if not public.is_owner() then
    raise exception 'Only the Owner can release documents to the client.' using errcode = '42501';
  end if;
  if not public.mfa_is_fresh(600) then
    raise exception 'Re-verify your authenticator code (within the last 10 minutes) before releasing.' using errcode = '42501';
  end if;
  select * into v_matter from public.matters where id = p_matter_id for update;
  if not found then raise exception 'Matter not found.' using errcode = 'P0002'; end if;
  if v_matter.workflow_version <> 2 or v_matter.ops_state <> 'gold_review' then
    raise exception 'The case is not in Gold Review.' using errcode = '55000';
  end if;
  perform 1 from public.case_documents where matter_id = p_matter_id order by id for update;

  select string_agg(s.name, ', ' order by s.name) into v_blocking
    from public.case_document_status(p_matter_id) as s
   where s.is_required and not s.has_valid_approval;
  if v_blocking is not null then
    raise exception 'These required documents are not approved: %', v_blocking using errcode = '23514';
  end if;
  if not exists (select 1 from public.case_documents where matter_id = p_matter_id and is_required) then
    raise exception 'The case has no required documents to release.' using errcode = '23514';
  end if;

  for r in
    select s.version_id, fa.id as approval_id
      from public.case_document_status(p_matter_id) as s
      join public.case_final_approvals as fa
        on fa.document_version_id = s.version_id and fa.decision = 'approved' and fa.invalidated_at is null
     where s.has_valid_approval and not s.is_released
  loop
    insert into public.client_document_releases (matter_id, document_version_id, approval_id, released_by)
    values (p_matter_id, r.version_id, r.approval_id, auth.uid());
    v_count := v_count + 1;
  end loop;

  perform public.workflow_set_state(p_matter_id, 'gold_review', 'released', null);
  perform public.workflow_record_stage(p_matter_id, 'Genie Portal', 'documents_released');
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (p_matter_id, 'documents_released', 'case', p_matter_id, auth.uid(), jsonb_build_object('count', v_count));
  return v_count;
end;
$function$;

create or replace function public.revoke_release(p_release_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public, pg_temp as $function$
declare
  v_release public.client_document_releases%rowtype;
begin
  if not public.is_owner() then
    raise exception 'Only the Owner can revoke a release.' using errcode = '42501';
  end if;
  if nullif(btrim(p_reason), '') is null then
    raise exception 'Give a reason for revoking the release.' using errcode = '23514';
  end if;
  select * into v_release from public.client_document_releases where id = p_release_id;
  if not found then raise exception 'Release not found.' using errcode = 'P0002'; end if;
  perform 1 from public.matters where id = v_release.matter_id for update;
  update public.client_document_releases
     set revoked_at = now(), revoked_by = auth.uid(), revoke_reason = btrim(p_reason)
   where id = p_release_id and revoked_at is null;
  if not found then raise exception 'This release is already revoked.' using errcode = '55000'; end if;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_release.matter_id, 'release_revoked', 'client_document_release', p_release_id, auth.uid(),
          jsonb_build_object('reason', btrim(p_reason)));
  if exists (select 1 from public.matters where id = v_release.matter_id and ops_state = 'released') then
    perform public.workflow_set_state(v_release.matter_id, 'released', 'gold_review', p_reason);
  end if;
end;
$function$;

-- ── 10. Uploads into the private, insert-only bucket ───────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('case-documents', 'case-documents', false, 26214400,
        array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.begin_version_upload(
  p_document_id uuid, p_file_name text, p_mime_type text, p_size_bytes bigint, p_note text default null
)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $function$
declare
  v_document public.case_documents%rowtype;
  v_version_id uuid := gen_random_uuid();
  v_version_no integer;
  v_safe_name text;
  v_path text;
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required to upload a document.' using errcode = '42501';
  end if;
  select d.matter_id into v_document.matter_id from public.case_documents as d where d.id = p_document_id;
  if not found then raise exception 'Case document not found.' using errcode = 'P0002'; end if;
  perform 1 from public.matters where id = v_document.matter_id for update;
  select * into v_document from public.case_documents where id = p_document_id for update;
  if not (public.can_manage_case(v_document.matter_id) or public.is_case_assignee(v_document.matter_id, 'preparer')) then
    raise exception 'Only the case Preparer or Case Manager can upload a document version.' using errcode = '42501';
  end if;
  if p_mime_type is null or p_mime_type not in
     ('application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') then
    raise exception 'Upload a PDF or a Word (.docx) file.' using errcode = '22023';
  end if;
  if p_size_bytes is null or p_size_bytes not between 1 and 26214400 then
    raise exception 'Files must be between 1 byte and 25 MB.' using errcode = '22023';
  end if;
  v_safe_name := left(regexp_replace(lower(btrim(coalesce(p_file_name, ''))), '[^a-z0-9._-]+', '_', 'g'), 120);
  if v_safe_name = '' or v_safe_name !~ '\.(pdf|docx)$' then
    raise exception 'The file name must end in .pdf or .docx.' using errcode = '22023';
  end if;
  v_path := v_document.matter_id || '/' || v_document.id || '/' || v_version_id || '/' || v_safe_name;
  select coalesce(max(version_no), 0) + 1 into v_version_no
    from public.case_document_versions where document_id = p_document_id;
  -- Fails (guard trigger) if the current version is released to the client.
  update public.case_document_versions set status = 'superseded'
   where document_id = p_document_id and status <> 'superseded';
  insert into public.case_document_versions (
    id, document_id, matter_id, version_no, reference, version_note, prepared_by, prepared_at, status,
    storage_path, file_name, mime_type
  ) values (
    v_version_id, p_document_id, v_document.matter_id, v_version_no, 'storage:case-documents/' || v_path,
    nullif(btrim(p_note), ''), auth.uid(), now(), 'draft', v_path, v_safe_name, p_mime_type
  );
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_document.matter_id, 'document_upload_started', 'case_document_version', v_version_id, auth.uid(),
          jsonb_build_object('document_id', p_document_id, 'version_no', v_version_no, 'file_name', v_safe_name));
  return jsonb_build_object('version_id', v_version_id, 'storage_path', v_path, 'version_no', v_version_no);
end;
$function$;

-- Storage RLS. Insert only into the exact path reserved by
-- begin_version_upload, by the person who reserved it, before it is
-- finalized. No update or delete policy exists: stored files are immutable.
create or replace function public.can_upload_case_object(p_name text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $function$
  select coalesce(public.is_staff_mfa(), false) and exists (
    select 1 from public.case_document_versions as v
     where v.storage_path = p_name and v.prepared_by = auth.uid()
       and v.sha256 is null and v.status = 'draft'
  );
$function$;
create or replace function public.can_read_case_object(p_name text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $function$
  select exists (
    select 1 from public.case_document_versions as v
     where v.storage_path = p_name and public.can_access_matter(v.matter_id)
  );
$function$;

drop policy if exists case_documents_bucket_insert on storage.objects;
create policy case_documents_bucket_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'case-documents' and public.can_upload_case_object(name));
drop policy if exists case_documents_bucket_staff_read on storage.objects;
create policy case_documents_bucket_staff_read on storage.objects for select to authenticated
  using (bucket_id = 'case-documents' and public.can_read_case_object(name));

-- Called only by the finalize-version-upload edge function (service role)
-- after it has hashed the stored bytes itself.
create or replace function public.internal_finalize_version(p_version_id uuid, p_sha256 text, p_size_bytes bigint)
returns void language plpgsql security definer set search_path = public, pg_temp as $function$
declare
  v_matter_id uuid;
begin
  update public.case_document_versions
     set sha256 = lower(p_sha256), size_bytes = p_size_bytes, finalized_at = now()
   where id = p_version_id and sha256 is null and storage_path is not null
  returning matter_id into v_matter_id;
  if not found then
    raise exception 'Version not found, has no stored file, or is already finalized.' using errcode = '55000';
  end if;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_matter_id, 'document_upload_finalized', 'case_document_version', p_version_id, null,
          jsonb_build_object('sha256', lower(p_sha256), 'size_bytes', p_size_bytes));
end;
$function$;

create or replace function public.set_document_required(p_document_id uuid, p_required boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $function$
declare
  v_matter_id uuid;
begin
  select matter_id into v_matter_id from public.case_documents where id = p_document_id;
  if not found then raise exception 'Case document not found.' using errcode = 'P0002'; end if;
  if not public.can_manage_case(v_matter_id) then
    raise exception 'Only the Case Manager or Operations can change required documents.' using errcode = '42501';
  end if;
  if exists (select 1 from public.matters where id = v_matter_id and ops_state in ('gold_review', 'released', 'completed')) then
    raise exception 'Required documents are locked once the case reaches Gold Review.' using errcode = '55000';
  end if;
  update public.case_documents set is_required = coalesce(p_required, true) where id = p_document_id;
  insert into public.case_ops_events (matter_id, event_type, entity_type, entity_id, actor_id, details)
  values (v_matter_id, 'document_required_changed', 'case_document', p_document_id, auth.uid(),
          jsonb_build_object('is_required', coalesce(p_required, true)));
end;
$function$;

-- ── 11. Department queues (minimum data) ───────────────────────
-- Cases you are not assigned to appear only as a reference, the package and
-- the state. No client name, email, notes, transcripts or documents.
create or replace function public.department_queue(p_department text)
returns table (
  matter_id uuid, case_ref text, client_label text, service_name text, service_tier text,
  ops_state text, state_since timestamptz, intake_agent_name text, preparer_name text,
  qc_reviewer_name text, required_docs bigint, docs_ready bigint, docs_qc_passed bigint,
  docs_approved bigint, is_mine boolean, can_open boolean
)
language plpgsql stable security definer set search_path = public, pg_temp as $function$
declare
  v_state text;
  v_role text;
  v_full boolean := public.has_full_case_access();
begin
  if coalesce(public.is_staff_mfa(), false) is not true then
    raise exception 'Verified staff MFA is required.' using errcode = '42501';
  end if;
  case p_department
    when 'operations' then v_state := null; v_role := null;
    when 'intake' then v_state := 'intake'; v_role := 'intake_agent';
    when 'preparation' then v_state := 'preparation'; v_role := 'preparer';
    when 'qc' then v_state := 'qc'; v_role := 'qc_reviewer';
    when 'gold_review' then v_state := 'gold_review'; v_role := null;
    else raise exception 'Unknown department.' using errcode = '22023';
  end case;
  if p_department in ('operations', 'gold_review') and not v_full then
    raise exception 'Only the Owner or the Operations Manager can open this dashboard.' using errcode = '42501';
  end if;
  if not v_full and not exists (
    select 1 from public.staff_ops_roles where user_id = auth.uid() and role = v_role and is_active
  ) then
    raise exception 'You do not hold a role in this department.' using errcode = '42501';
  end if;

  return query
  with scoped as (
    select m.*, public.is_case_assignee(m.id) as mine
      from public.matters as m
     where m.workflow_version = 2
       and (v_state is null or m.ops_state = v_state)
  ), docs as (
    select d.matter_id,
           count(*) filter (where d.is_required) as required_docs,
           count(*) filter (where d.is_required and v.status in ('ready_for_qc', 'qc_passed')) as docs_ready,
           count(*) filter (where d.is_required and v.status = 'qc_passed') as docs_qc_passed,
           count(*) filter (where d.is_required and exists (
             select 1 from public.case_final_approvals as fa
              where fa.document_version_id = v.id and fa.decision = 'approved'
                and fa.invalidated_at is null and fa.sha256 = v.sha256)) as docs_approved
      from public.case_documents as d
      join scoped on scoped.id = d.matter_id
      left join lateral (
        select x.id, x.status, x.sha256 from public.case_document_versions as x
         where x.document_id = d.id order by x.version_no desc limit 1
      ) as v on true
     group by d.matter_id
  )
  select s.id,
         upper(left(s.id::text, 8)),
         case when v_full or s.mine then coalesce(
           nullif(btrim(c.display_name), ''),
           nullif(btrim(concat_ws(' ', c.first_name, left(c.last_name, 1))), ''),
           'Client') end::text,
         coalesce(s.service_name, s.matter_type)::text,
         s.service_tier::text,
         s.ops_state::text,
         s.ops_state_changed_at,
         (select r.display_name from public.case_assignments a join public.staff_ops_roles r
             on r.user_id = a.user_id and r.role = a.role
           where a.matter_id = s.id and a.role = 'intake_agent' and a.is_active limit 1)::text,
         (select r.display_name from public.case_assignments a join public.staff_ops_roles r
             on r.user_id = a.user_id and r.role = a.role
           where a.matter_id = s.id and a.role = 'preparer' and a.is_active limit 1)::text,
         (select r.display_name from public.case_assignments a join public.staff_ops_roles r
             on r.user_id = a.user_id and r.role = a.role
           where a.matter_id = s.id and a.role = 'qc_reviewer' and a.is_active limit 1)::text,
         coalesce(docs.required_docs, 0)::bigint,
         coalesce(docs.docs_ready, 0)::bigint,
         coalesce(docs.docs_qc_passed, 0)::bigint,
         coalesce(docs.docs_approved, 0)::bigint,
         s.mine,
         v_full or s.mine
    from scoped as s
    left join public.clients as c on c.user_id = s.client_id
    left join docs on docs.matter_id = s.id
   where v_full or s.mine
      -- Unassigned work in my department, shown as reference only.
      or (v_role is not null and not exists (
            select 1 from public.case_assignments a
             where a.matter_id = s.id and a.role = v_role and a.is_active))
   order by s.ops_state_changed_at nulls last, s.created_at;
end;
$function$;

-- ── 12. Client side: released documents only ───────────────────
create or replace function public.client_released_documents()
returns table (release_id uuid, matter_id uuid, document_name text, version_no integer,
               file_name text, released_at timestamptz)
language sql stable security definer set search_path = public, pg_temp as $function$
  select r.id, r.matter_id, d.name, v.version_no, v.file_name, r.released_at
    from public.client_document_releases as r
    join public.matters as m on m.id = r.matter_id
    join public.case_document_versions as v on v.id = r.document_version_id
    join public.case_documents as d on d.id = v.document_id
    join public.case_final_approvals as fa on fa.id = r.approval_id
   where m.client_id = auth.uid()
     and r.revoked_at is null
     and fa.invalidated_at is null
   order by r.released_at desc;
$function$;

-- Used by the client-document-download edge function with the CLIENT's JWT.
-- Returns the path only for the caller's own active, approved release.
create or replace function public.client_release_download(p_release_id uuid)
returns table (storage_path text, file_name text, sha256 text)
language sql stable security definer set search_path = public, pg_temp as $function$
  select v.storage_path, v.file_name, v.sha256
    from public.client_document_releases as r
    join public.matters as m on m.id = r.matter_id
    join public.case_document_versions as v on v.id = r.document_version_id
    join public.case_final_approvals as fa on fa.id = r.approval_id
   where r.id = p_release_id
     and m.client_id = auth.uid()
     and r.revoked_at is null
     and fa.decision = 'approved' and fa.invalidated_at is null
     and v.sha256 = fa.sha256
     and v.storage_path is not null;
$function$;

-- ── 13. RLS and grants ─────────────────────────────────────────
alter table public.case_final_approvals enable row level security;
alter table public.client_document_releases enable row level security;
revoke all on table public.case_final_approvals from public, anon, authenticated;
revoke all on table public.client_document_releases from public, anon, authenticated;
grant select on table public.case_final_approvals to authenticated;
grant select on table public.client_document_releases to authenticated;
create policy case_final_approvals_scoped_read on public.case_final_approvals for select to authenticated
  using (public.can_access_matter(matter_id));
create policy client_document_releases_scoped_read on public.client_document_releases for select to authenticated
  using (public.can_access_matter(matter_id));

do $$
declare f text;
begin
  -- Internal: no client or staff execution.
  foreach f in array array[
    'public.protect_case_version_file_fields()', 'public.enforce_final_approval_rules()',
    'public.enforce_release_rules()', 'public.guard_case_version_status()', 'public.guard_case_version_insert()',
    'public.invalidate_superseded_approvals()', 'public.workflow_record_stage(uuid, text, text)',
    'public.workflow_set_state(uuid, text, text, text)', 'public.internal_finalize_version(uuid, text, bigint)'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  execute 'grant execute on function public.internal_finalize_version(uuid, text, bigint) to service_role';
  foreach f in array array[
    'public.mfa_is_fresh(integer)', 'public.case_document_status(uuid)', 'public.start_case_workflow(uuid)',
    'public.advance_case(uuid, text, text)', 'public.submit_gold_review(uuid, text, text, text)',
    'public.release_case(uuid)', 'public.revoke_release(uuid, text)',
    'public.begin_version_upload(uuid, text, text, bigint, text)', 'public.can_upload_case_object(text)',
    'public.can_read_case_object(text)', 'public.set_document_required(uuid, boolean)',
    'public.department_queue(text)', 'public.client_released_documents()',
    'public.client_release_download(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

commit;
