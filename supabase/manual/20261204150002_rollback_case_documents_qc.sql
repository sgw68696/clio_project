-- Manual rollback for Phase 3.3. This removes all document/version/QC data.
begin;

drop function if exists public.submit_qc_review(uuid, text, jsonb, text, text);
drop function if exists public.mark_version_ready_for_qc(uuid);
drop function if exists public.add_document_version(uuid, text, text);
drop function if exists public.add_case_document(uuid, text, text);
drop function if exists public.prevent_case_qc_review_mutation();
drop function if exists public.prevent_case_document_version_content_change();

drop table if exists public.case_qc_reviews;
drop table if exists public.case_document_versions;
drop table if exists public.case_documents;

commit;
