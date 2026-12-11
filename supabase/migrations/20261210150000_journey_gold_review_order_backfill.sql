BEGIN;

-- Record Genie Gold Review only when the Owner has approved every required
-- document version. Rejections return the case to Preparation and do not add
-- this Journey stage.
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

  if p_decision = 'approved'
     and exists (
       select 1 from public.case_document_status(v_matter.id) as s where s.is_required
     )
     and not exists (
       select 1 from public.case_document_status(v_matter.id) as s
        where s.is_required and not s.has_valid_approval
     ) then
    perform public.workflow_record_stage(v_matter.id, 'Genie Gold Review', 'required_documents_approved');
  end if;

  if p_decision = 'rejected' then
    update public.case_document_versions set status = 'rejected' where id = p_version_id;
    perform public.workflow_set_state(v_matter.id, 'gold_review', 'preparation', p_note);
  end if;
  return v_id;
end;
$function$;

-- Backfill v2 matters already released/completed (or with a Portal stage).
-- Use the final document approval event when available, otherwise the earliest
-- later-stage timestamp. The NOT EXISTS predicate makes reruns idempotent.
WITH candidates AS (
  SELECT
    matter.id AS matter_id,
    COALESCE(approval.approved_at, later_stage.entered_at, now()) AS recorded_at
  FROM public.matters AS matter
  LEFT JOIN LATERAL (
    SELECT max(event.created_at) AS approved_at
      FROM public.case_ops_events AS event
     WHERE event.matter_id = matter.id
       AND event.event_type = 'gold_review_approved'
  ) AS approval ON true
  LEFT JOIN LATERAL (
    SELECT min(stage.entered_at) AS entered_at
      FROM public.journey_stages AS stage
     WHERE stage.matter_id = matter.id
       AND stage.stage IN ('Genie Portal', 'Wish Granted')
  ) AS later_stage ON true
  WHERE matter.workflow_version = 2
    AND (
      matter.ops_state IN ('released', 'completed')
      OR EXISTS (
        SELECT 1 FROM public.journey_stages AS portal
         WHERE portal.matter_id = matter.id AND portal.stage = 'Genie Portal'
      )
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.journey_stages AS gold_review
       WHERE gold_review.matter_id = matter.id AND gold_review.stage = 'Genie Gold Review'
    )
)
INSERT INTO public.journey_stages (matter_id, stage, status, details, entered_at)
SELECT
  candidate.matter_id,
  'Genie Gold Review',
  'completed',
  jsonb_build_object(
    'recorded_at', candidate.recorded_at,
    'recorded_from', 'department_workflow_backfill',
    'event', 'required_documents_approved'
  ),
  candidate.recorded_at
FROM candidates AS candidate;

COMMIT;
