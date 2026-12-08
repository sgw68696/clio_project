-- ═══════════════════════════════════════════════════════════════
-- ROLLBACK for 20261207130000 then 20261207120000 (STAGING ONLY).
--
-- Drops the new tables and RPCs. Uploaded files stay in the
-- case-documents bucket (storage objects are never deleted by SQL).
-- Restoring the pre-hardening RLS is deliberately NOT scripted: that
-- would reopen S1–S5. Re-apply RLS_POLICIES_SNAPSHOT.sql by hand only if
-- the owner accepts that risk in writing.
-- ═══════════════════════════════════════════════════════════════
begin;
drop policy if exists case_documents_bucket_insert on storage.objects;
drop policy if exists case_documents_bucket_staff_read on storage.objects;
drop table if exists public.client_document_releases;
drop table if exists public.case_final_approvals;
drop function if exists public.department_queue(text), public.client_released_documents(), public.client_release_download(uuid),
  public.begin_version_upload(uuid, text, text, bigint, text), public.internal_finalize_version(uuid, text, bigint),
  public.set_document_required(uuid, boolean), public.release_case(uuid), public.revoke_release(uuid, text),
  public.submit_gold_review(uuid, text, text, text), public.advance_case(uuid, text, text), public.start_case_workflow(uuid),
  public.case_document_status(uuid), public.workflow_set_state(uuid, text, text, text),
  public.workflow_record_stage(uuid, text, text), public.mfa_is_fresh(integer),
  public.can_upload_case_object(text), public.can_read_case_object(text);
drop trigger if exists case_document_versions_invalidate_approvals on public.case_document_versions;
drop trigger if exists case_document_versions_status_guard on public.case_document_versions;
drop trigger if exists case_document_versions_insert_guard on public.case_document_versions;
drop trigger if exists case_document_versions_file_immutable on public.case_document_versions;
-- Matters that were moved to the department workflow fall back to legacy.
update public.matters set workflow_version = 1, ops_state = null where workflow_version = 2;
commit;
