-- ═══════════════════════════════════════════════════════════════
-- Department dashboards — security + workflow tests (SQL).
--
-- Run as the database owner (postgres) against STAGING or a local copy:
--   psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/department_workflow_test.sql
--
-- Everything runs in ONE transaction that is rolled back at the end.
-- It creates throwaway auth users, so never point it at production.
-- Any failed expectation raises and aborts the run with a message.
-- ═══════════════════════════════════════════════════════════════
\set ON_ERROR_STOP 1
begin;
set local client_min_messages = warning;

-- ── helpers ────────────────────────────────────────────────────
create function pg_temp.login(p_uid uuid, p_aal text default 'aal2', p_fresh boolean default true)
returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object(
    'sub', p_uid, 'role', 'authenticated', 'aal', p_aal,
    'amr', case when p_fresh
                then jsonb_build_array(jsonb_build_object('method', 'totp', 'timestamp', extract(epoch from now())::bigint))
                else jsonb_build_array(jsonb_build_object('method', 'totp', 'timestamp', extract(epoch from now())::bigint - 3600)) end
  )::text, true);
$$;
create function pg_temp.must_fail(p_sql text, p_expect text default null)
returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if p_expect is not null and sqlerrm not ilike '%' || p_expect || '%' then
      raise exception 'WRONG ERROR for [%]: got "%", expected "%"', p_sql, sqlerrm, p_expect;
    end if;
    return;
  end;
  raise exception 'EXPECTED FAILURE, but it succeeded: %', p_sql;
end $$;
create function pg_temp.expect(p_ok boolean, p_what text)
returns void language plpgsql as $$
begin
  if p_ok is not true then raise exception 'FAILED: %', p_what; end if;
end $$;
create table pg_temp.ids (k text primary key, v uuid);
grant all on pg_temp.ids to authenticated, service_role;
create function pg_temp.id(p_k text) returns uuid language sql stable as $$ select v from pg_temp.ids where k = p_k $$;
create function pg_temp.put(p_k text, p_v uuid) returns void language sql as $$
  insert into pg_temp.ids values (p_k, p_v) on conflict (k) do update set v = excluded.v $$;

-- ── fixtures (as owner of the database) ────────────────────────
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000001', 'owner@test.invalid',    '{"role":"admin"}', '{"display_name":"Owner"}'),
  ('00000000-0000-4000-8000-000000000002', 'ops@test.invalid',      '{"role":"admin"}', '{"display_name":"Tosin Ops"}'),
  ('00000000-0000-4000-8000-000000000003', 'intake@test.invalid',   '{"role":"admin"}', '{"display_name":"Ida Intake"}'),
  ('00000000-0000-4000-8000-000000000004', 'prep@test.invalid',     '{"role":"admin"}', '{"display_name":"Pat Prep"}'),
  ('00000000-0000-4000-8000-000000000005', 'qc@test.invalid',       '{"role":"admin"}', '{"display_name":"Quinn QC"}'),
  ('00000000-0000-4000-8000-000000000006', 'cm@test.invalid',       '{"role":"admin"}', '{"display_name":"Casey CM"}'),
  ('00000000-0000-4000-8000-000000000007', 'outsider@test.invalid', '{"role":"admin"}', '{"display_name":"Dev Outsider"}'),
  ('00000000-0000-4000-8000-000000000008', 'client@test.invalid',   '{}',               '{}'),
  ('00000000-0000-4000-8000-000000000009', 'client2@test.invalid',  '{}',               '{}');
insert into public.clients (user_id, email, display_name) values
  ('00000000-0000-4000-8000-000000000008', 'client@test.invalid', 'Carla Client'),
  ('00000000-0000-4000-8000-000000000009', 'client2@test.invalid', 'Other Client')
on conflict (user_id) do update set display_name = excluded.display_name;
insert into public.matters (id, client_id, matter_type, service_name) values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000008', 'estate', 'Living Trust'),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000009', 'estate', 'Will Package'),
  ('10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000008', 'estate', 'Legacy Case');
insert into public.journey_stages (matter_id, stage, status, notes, details) values
  ('10000000-0000-4000-8000-000000000001', 'Genie Welcome', 'completed', 'INTERNAL: client was rude', '{"event":"welcome","secret":"x"}'),
  ('10000000-0000-4000-8000-000000000003', 'Genie Welcome', 'completed', null, '{}');

-- The ONLY bootstrap: the owner, by the database owner (manual script).
insert into public.staff_access (user_id, access_level, granted_by, note)
values ('00000000-0000-4000-8000-000000000001', 'owner', null, 'test bootstrap');

set local role authenticated;

-- ══ A. Access control ══════════════════════════════════════════
-- A1 (S2) an admin with MFA but no mapping sees no case data.
select pg_temp.login('00000000-0000-4000-8000-000000000007');
select pg_temp.expect((select count(*) from public.matters) = 0, 'A1 outsider sees no matters');
select pg_temp.expect((select count(*) from public.journey_stages) = 0, 'A1 outsider sees no journey');
select pg_temp.expect((select count(*) from public.clients where user_id <> auth.uid()) = 0, 'A1 outsider sees no clients');
select pg_temp.expect((select (public.my_staff_profile() ->> 'access_level') is null), 'A1 outsider has no access level');

-- A2 (S4) the owner at aal1 sees nothing.
select pg_temp.login('00000000-0000-4000-8000-000000000001', 'aal1');
select pg_temp.expect((select count(*) from public.matters) = 0, 'A2 aal1 owner sees no matters');
select pg_temp.login('00000000-0000-4000-8000-000000000001');
select pg_temp.expect((select count(*) from public.matters) = 3, 'A2 aal2 owner sees all matters');

-- A3 (S1) nobody writes staff_ops_roles directly; the outsider cannot grant.
select pg_temp.login('00000000-0000-4000-8000-000000000007');
select pg_temp.must_fail($$insert into public.staff_ops_roles (user_id, email, display_name, role, assigned_by)
  values ('00000000-0000-4000-8000-000000000007', 'o', 'o', 'approver', '00000000-0000-4000-8000-000000000007')$$, 'permission denied');
select pg_temp.must_fail($$select public.admin_assign_ops_role('outsider@test.invalid', 'approver')$$, 'Only the Owner or the Operations Manager');
select pg_temp.must_fail($$insert into public.staff_access (user_id, access_level) values ('00000000-0000-4000-8000-000000000007', 'owner')$$, 'permission denied');

-- A4 owner grants ops manager; owner cannot grant 'owner'; cannot self-change.
select pg_temp.login('00000000-0000-4000-8000-000000000001');
select public.owner_set_staff_access('ops@test.invalid', 'ops_manager', true);
select pg_temp.must_fail($$select public.owner_set_staff_access('outsider@test.invalid', 'owner', true)$$, 'Only the ops_manager');
select pg_temp.must_fail($$select public.owner_set_staff_access('owner@test.invalid', 'ops_manager', true)$$, 'own access');
select public.admin_assign_ops_role('cm@test.invalid', 'approver');

-- A5 ops manager: grants department roles to others only; no Case Manager,
--    no ops_manager, no self-grant.
select pg_temp.login('00000000-0000-4000-8000-000000000002');
select public.admin_assign_ops_role('intake@test.invalid', 'intake_agent');
select public.admin_assign_ops_role('prep@test.invalid', 'preparer');
select public.admin_assign_ops_role('qc@test.invalid', 'qc_reviewer');
select public.admin_assign_ops_role('qc@test.invalid', 'preparer');
select pg_temp.must_fail($$select public.admin_assign_ops_role('prep@test.invalid', 'approver')$$, 'Only the Owner can grant the Case Manager');
select pg_temp.must_fail($$select public.admin_assign_ops_role('ops@test.invalid', 'preparer')$$, 'yourself');
select pg_temp.must_fail($$select public.owner_set_staff_access('prep@test.invalid', 'ops_manager', true)$$, 'Only the Owner');
select pg_temp.must_fail($$select public.admin_deactivate_ops_role('00000000-0000-4000-8000-000000000006', 'approver')$$, 'Only the Owner');
select pg_temp.expect((select count(*) from public.staff_role_events) >= 5, 'A5 role changes are logged');

-- A6 a department role alone grants no case access.
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select pg_temp.expect((select count(*) from public.matters) = 0, 'A6 unassigned preparer sees no matters');

-- ══ B. Assignment, scoping and independence ════════════════════
select pg_temp.login('00000000-0000-4000-8000-000000000002');
select public.start_case_workflow('10000000-0000-4000-8000-000000000001');
select public.start_case_workflow('10000000-0000-4000-8000-000000000002');
select public.assign_case_role('10000000-0000-4000-8000-000000000001', 'intake_agent', '00000000-0000-4000-8000-000000000003');
select public.assign_case_role('10000000-0000-4000-8000-000000000001', 'qc_reviewer', '00000000-0000-4000-8000-000000000005');
-- B1 (S6) the QC Reviewer cannot also be the Preparer on the same case.
select pg_temp.must_fail($$select public.assign_case_role('10000000-0000-4000-8000-000000000001', 'preparer', '00000000-0000-4000-8000-000000000005')$$, 'different people');
select pg_temp.must_fail($$select public.assign_case_role('10000000-0000-4000-8000-000000000001', 'approver', '00000000-0000-4000-8000-000000000004')$$, 'does not hold');
select public.assign_case_role('10000000-0000-4000-8000-000000000001', 'approver', '00000000-0000-4000-8000-000000000006');
select pg_temp.expect((select count(*) from public.case_ops_events where event_type = 'case_role_assigned') = 3, 'B2 (S10) assignments logged');

-- B3 the Case Manager manages only their own case, and cannot assign another Case Manager.
select pg_temp.login('00000000-0000-4000-8000-000000000006');
select public.assign_case_role('10000000-0000-4000-8000-000000000001', 'preparer', '00000000-0000-4000-8000-000000000004');
select pg_temp.must_fail($$select public.assign_case_role('10000000-0000-4000-8000-000000000002', 'preparer', '00000000-0000-4000-8000-000000000004')$$, 'Case Manager');
select pg_temp.must_fail($$select public.assign_case_role('10000000-0000-4000-8000-000000000001', 'approver', '00000000-0000-4000-8000-000000000006')$$, 'Only the Owner or the Operations Manager');

-- B4 an assignee sees exactly their case.
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select pg_temp.expect((select array_agg(id) from public.matters) = array['10000000-0000-4000-8000-000000000001'::uuid], 'B4 preparer sees only M1');
select pg_temp.expect((select count(*) from public.clients where user_id <> auth.uid()) = 1, 'B4 preparer sees only their client');
select pg_temp.expect((select count(*) from public.genie_conversations) = 0, 'B4 chats stay owner/ops only');

-- B5 (S3) no direct journey inserts; approval stages are protected.
select pg_temp.must_fail($$insert into public.journey_stages (matter_id, stage) values ('10000000-0000-4000-8000-000000000001', 'Wish Granted')$$, 'permission denied');
select pg_temp.expect((select public.record_journey_stage('10000000-0000-4000-8000-000000000002', 'Genie Follow-Up') ->> 'ok') = 'false', 'B5 unassigned case is refused');
select pg_temp.login('00000000-0000-4000-8000-000000000002');
select pg_temp.expect((select public.record_journey_stage('10000000-0000-4000-8000-000000000003', 'Genie Portal') ->> 'ok') = 'false', 'B5 ops cannot record Portal on a legacy case');
select pg_temp.login('00000000-0000-4000-8000-000000000001');
select pg_temp.expect(
  (select public.record_journey_stage('10000000-0000-4000-8000-000000000001', 'Genie Portal') ->> 'error')
    = 'This case uses the department workflow. Final Check, Portal and Wish Granted are recorded by Gold Review, release and completion.',
  'B5 owner cannot record Portal by hand on a v2 case'
);
select pg_temp.expect(
  (select public.record_journey_stage('10000000-0000-4000-8000-000000000001', 'Genie Gold Review') ->> 'ok') = 'false',
  'B5 owner cannot record Gold Review by hand on a v2 case'
);
select pg_temp.expect((select public.record_journey_stage('10000000-0000-4000-8000-000000000003', 'Genie Follow-Up') ->> 'ok') = 'true', 'B5 owner records a normal legacy stage');

-- B6 (S5) internal notes never reach the client; journey read is filtered.
select pg_temp.login('00000000-0000-4000-8000-000000000004');
insert into public.missing_information (matter_id, item, notes) values ('10000000-0000-4000-8000-000000000001', 'Deed copy', 'Please upload the recorded deed');
select pg_temp.put('mi', (select id from public.missing_information limit 1));
select pg_temp.must_fail($$insert into public.missing_information (matter_id, item) values ('10000000-0000-4000-8000-000000000002', 'x')$$, 'row-level security');
select public.add_case_internal_note('10000000-0000-4000-8000-000000000001', 'Client sounded unsure about trustee.');
select pg_temp.must_fail($$select public.add_case_internal_note('10000000-0000-4000-8000-000000000002', 'x')$$, 'not assigned');
select pg_temp.login('00000000-0000-4000-8000-000000000008', 'aal1');
select pg_temp.expect((select count(*) from public.case_internal_notes) = 0, 'B6 client reads no internal notes');
select pg_temp.expect((select count(*) from public.journey_stages) = 0, 'B6 client cannot read journey_stages directly');
select pg_temp.expect((select count(*) from public.client_journey_stages('10000000-0000-4000-8000-000000000001')) = 1, 'B6 client reads own journey via RPC');
select pg_temp.expect((select details from public.client_journey_stages('10000000-0000-4000-8000-000000000001') limit 1) = '{"event":"welcome"}'::jsonb, 'B6 internal details stripped');
select pg_temp.expect((select count(*) from public.client_journey_stages('10000000-0000-4000-8000-000000000002')) = 0, 'B6 client cannot read another client journey');
-- R: client portal regressions (existing reads keep working).
select pg_temp.expect((select count(*) from public.matters) = 2, 'R1 client reads own matters only');
select pg_temp.expect((select count(*) from public.consumer_status) = 2, 'R2 client reads own status rows');
select pg_temp.expect((select count(*) from public.missing_information) = 1, 'R3 client reads own missing-info items (team notes are client-facing)');
select pg_temp.expect((select public.submit_client_missing_info(pg_temp.id('mi'), 'Here it is') ->> 'ok') = 'true', 'R4 client submits a missing-info response');

-- ══ C. Handoffs ════════════════════════════════════════════════
-- C1 invalid transitions are refused.
select pg_temp.login('00000000-0000-4000-8000-000000000003');
select pg_temp.must_fail($$select public.advance_case('10000000-0000-4000-8000-000000000001', 'qc')$$, 'cannot move from intake to qc');
select pg_temp.must_fail($$select public.advance_case('10000000-0000-4000-8000-000000000001', 'released')$$, 'Release');
select public.advance_case('10000000-0000-4000-8000-000000000001', 'preparation', 'Intake complete');
select pg_temp.expect((select count(*) from public.matters) = 1, 'C1 intake agent still sees only M1');

-- C2 preparation: documents, upload, finalize.
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select pg_temp.must_fail($$select public.advance_case('10000000-0000-4000-8000-000000000001', 'qc')$$, 'at least one required document');
select pg_temp.put('doc', public.add_case_document('10000000-0000-4000-8000-000000000001', 'Revocable Living Trust', 'RLT'));
select pg_temp.put('v1', (public.begin_version_upload(pg_temp.id('doc'), 'Trust Draft.pdf', 'application/pdf', 1000) ->> 'version_id')::uuid);
select pg_temp.must_fail($$select public.begin_version_upload(pg_temp.id('doc'), 'evil.exe', 'application/pdf', 10)$$, '.pdf or .docx');
select pg_temp.must_fail($$select public.mark_version_ready_for_qc(pg_temp.id('v1'))$$, 'not been finalized');
select pg_temp.must_fail($$select public.internal_finalize_version(pg_temp.id('v1'), repeat('a', 64), 1000)$$, 'permission denied');
select pg_temp.must_fail($$select public.add_document_version(pg_temp.id('doc'), 'https://example.com/x', null)$$, 'need an uploaded file');
-- storage: only the reserved path, only by the uploader
insert into storage.objects (bucket_id, name, owner)
  select 'case-documents', storage_path, auth.uid() from public.case_document_versions where id = pg_temp.id('v1');
select pg_temp.must_fail($$insert into storage.objects (bucket_id, name) values ('case-documents', '10000000-0000-4000-8000-000000000001/other.pdf')$$, 'row-level security');
-- No UPDATE / DELETE policy exists: changes affect zero rows (and hosted
-- Supabase storage also raises on direct deletes). Either way the file stays.
do $$ begin
  begin update storage.objects set name = name || 'x' where bucket_id = 'case-documents'; exception when others then null; end;
  begin delete from storage.objects where bucket_id = 'case-documents'; exception when others then null; end;
end $$;
select pg_temp.expect((select count(*) from storage.objects where bucket_id = 'case-documents'
  and name = (select storage_path from public.case_document_versions where id = pg_temp.id('v1'))) = 1, 'C2 stored file cannot be renamed or deleted');
select pg_temp.expect((select count(*) from storage.objects where bucket_id = 'case-documents') = 1, 'C2 preparer can read the stored file');
select pg_temp.login('00000000-0000-4000-8000-000000000007');
select pg_temp.expect((select count(*) from storage.objects where bucket_id = 'case-documents') = 0, 'C2 outsider cannot read stored files');
select pg_temp.login('00000000-0000-4000-8000-000000000008', 'aal1');
select pg_temp.expect((select count(*) from storage.objects where bucket_id = 'case-documents') = 0, 'C2 client cannot read unreleased files');

reset role;
set local role service_role;
select public.internal_finalize_version(pg_temp.id('v1'), repeat('a', 64), 1000);
select pg_temp.must_fail($$select public.internal_finalize_version(pg_temp.id('v1'), repeat('b', 64), 1000)$$, 'already finalized');
reset role;
set local role authenticated;

select pg_temp.login('00000000-0000-4000-8000-000000000004');
select public.mark_version_ready_for_qc(pg_temp.id('v1'));
select public.advance_case('10000000-0000-4000-8000-000000000001', 'qc');
-- C3 the preparer cannot QC and cannot push to Gold Review.
select pg_temp.must_fail($$select public.advance_case('10000000-0000-4000-8000-000000000001', 'gold_review')$$, 'Only the QC Reviewer');

-- C4 QC fails the version and returns the case (note required).
select pg_temp.login('00000000-0000-4000-8000-000000000005');
select public.submit_qc_review(pg_temp.id('v1'), 'fail',
  '{"client_details":true,"service_and_package":true,"required_documents":false,"matches_source":true,"formatting_complete":true,"no_unresolved_issues":true}',
  null, 'Schedule A missing');
select pg_temp.must_fail($$select public.advance_case('10000000-0000-4000-8000-000000000001', 'gold_review')$$, 'not passed QC');
select pg_temp.must_fail($$select public.advance_case('10000000-0000-4000-8000-000000000001', 'preparation')$$, 'Explain');
select public.advance_case('10000000-0000-4000-8000-000000000001', 'preparation', 'Add Schedule A');

-- C5 correction and resubmission.
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select pg_temp.put('v2', (public.begin_version_upload(pg_temp.id('doc'), 'Trust v2.pdf', 'application/pdf', 1200) ->> 'version_id')::uuid);
reset role;
set local role service_role;
select public.internal_finalize_version(pg_temp.id('v2'), repeat('c', 64), 1200);
reset role;
set local role authenticated;
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select public.mark_version_ready_for_qc(pg_temp.id('v2'));
select public.advance_case('10000000-0000-4000-8000-000000000001', 'qc');
select pg_temp.login('00000000-0000-4000-8000-000000000005');
select public.submit_qc_review(pg_temp.id('v2'), 'pass',
  '{"client_details":true,"service_and_package":true,"required_documents":true,"matches_source":true,"formatting_complete":true,"no_unresolved_issues":true}',
  'Looks good', null);
select public.advance_case('10000000-0000-4000-8000-000000000001', 'gold_review');
select pg_temp.expect((select count(*) from public.journey_stages where stage = 'Genie Final Check') = 1, 'C5 Final Check recorded for the client');

-- C6 department queues: assigned rows open, others are reference-only.
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select pg_temp.must_fail($$select * from public.department_queue('operations')$$, 'Only the Owner');
select pg_temp.must_fail($$select * from public.department_queue('qc')$$, 'do not hold a role');
select pg_temp.login('00000000-0000-4000-8000-000000000003');
select pg_temp.expect((select count(*) from public.department_queue('intake')) = 1, 'C6 intake queue shows the unassigned intake case');
select pg_temp.expect((select client_label is null and not can_open from public.department_queue('intake') limit 1), 'C6 unassigned row hides the client');
select pg_temp.login('00000000-0000-4000-8000-000000000002');
select pg_temp.expect((select count(*) from public.department_queue('operations')) = 2, 'C6 operations sees every v2 case');
select pg_temp.expect((select count(*) from public.department_queue('gold_review')) = 1, 'C6 gold review queue');

-- ══ D. Genie Gold Review (Owner only) ══════════════════════════
select pg_temp.must_fail($$select public.submit_gold_review(pg_temp.id('v2'), 'approved', repeat('c', 64))$$, 'Only the Owner');
select pg_temp.login('00000000-0000-4000-8000-000000000006');
select pg_temp.must_fail($$select public.submit_gold_review(pg_temp.id('v2'), 'approved', repeat('c', 64))$$, 'Only the Owner');
select pg_temp.login('00000000-0000-4000-8000-000000000001', 'aal2', false);
select pg_temp.must_fail($$select public.submit_gold_review(pg_temp.id('v2'), 'approved', repeat('c', 64))$$, 'Re-verify');
select pg_temp.login('00000000-0000-4000-8000-000000000001');
select pg_temp.must_fail($$select public.release_case('10000000-0000-4000-8000-000000000001')$$, 'not approved');
select pg_temp.must_fail($$select public.submit_gold_review(pg_temp.id('v1'), 'approved', repeat('a', 64))$$, 'latest version');
select pg_temp.must_fail($$select public.submit_gold_review(pg_temp.id('v2'), 'approved', repeat('d', 64))$$, 'does not match');
select public.submit_gold_review(pg_temp.id('v2'), 'rejected', repeat('c', 64), 'Please correct the wording');
select pg_temp.expect((select count(*) from public.journey_stages
  where matter_id = '10000000-0000-4000-8000-000000000001' and stage = 'Genie Gold Review') = 0,
  'D1 rejection and rework do not record Genie Gold Review');

-- Rework the rejected version, then approve the corrected version. Gold Review
-- is recorded only when the last required document has a valid Owner approval.
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select pg_temp.put('v3', (public.begin_version_upload(pg_temp.id('doc'), 'Trust v3.pdf', 'application/pdf', 1300) ->> 'version_id')::uuid);
reset role;
set local role service_role;
select public.internal_finalize_version(pg_temp.id('v3'), repeat('e', 64), 1300);
reset role;
set local role authenticated;
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select public.mark_version_ready_for_qc(pg_temp.id('v3'));
select public.advance_case('10000000-0000-4000-8000-000000000001', 'qc');
select pg_temp.login('00000000-0000-4000-8000-000000000005');
select public.submit_qc_review(pg_temp.id('v3'), 'pass',
  '{"client_details":true,"service_and_package":true,"required_documents":true,"matches_source":true,"formatting_complete":true,"no_unresolved_issues":true}',
  null, null);
select public.advance_case('10000000-0000-4000-8000-000000000001', 'gold_review');
select pg_temp.login('00000000-0000-4000-8000-000000000001');
select public.submit_gold_review(pg_temp.id('v3'), 'approved', repeat('e', 64), 'Approved');
select pg_temp.expect((select count(*) from public.journey_stages
  where matter_id = '10000000-0000-4000-8000-000000000001' and stage = 'Genie Gold Review') = 1,
  'D1 approval records Genie Gold Review once');
select pg_temp.expect((select count(*) from public.journey_stages
  where matter_id = '10000000-0000-4000-8000-000000000001' and stage = 'Genie Final Check') = 1
  and not exists (select 1 from public.journey_stages
    where matter_id = '10000000-0000-4000-8000-000000000001' and stage = 'Genie Portal'),
  'D1 Gold Review is written after Final Check and before Portal');
select pg_temp.must_fail($$select public.submit_gold_review(pg_temp.id('v3'), 'approved', repeat('e', 64))$$, 'already approved');

-- D2 the owner-only rule holds even for privileged writers.
reset role;
select pg_temp.must_fail($$insert into public.case_final_approvals (matter_id, document_version_id, decision, sha256, decided_by)
  values ('10000000-0000-4000-8000-000000000001', pg_temp.id('v2'), 'approved', repeat('c', 64), '00000000-0000-4000-8000-000000000002')$$, 'Only the Owner');
select pg_temp.must_fail($$update public.case_final_approvals set decision = 'rejected'$$, 'append-only');
select pg_temp.must_fail($$delete from public.case_final_approvals$$, 'cannot be deleted');
set local role authenticated;

-- D3 superseding an approved version invalidates the approval and re-approval
-- does not duplicate the Journey stage.
select pg_temp.login('00000000-0000-4000-8000-000000000001');
select public.advance_case('10000000-0000-4000-8000-000000000001', 'preparation', 'Owner wants a wording change');
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select pg_temp.put('v4', (public.begin_version_upload(pg_temp.id('doc'), 'Trust v4.pdf', 'application/pdf', 1400) ->> 'version_id')::uuid);
reset role;
select pg_temp.expect((select invalidated_at is not null from public.case_final_approvals where document_version_id = pg_temp.id('v3')), 'D3 old approval invalidated');
set local role service_role;
select public.internal_finalize_version(pg_temp.id('v4'), repeat('f', 64), 1400);
reset role;
set local role authenticated;
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select public.mark_version_ready_for_qc(pg_temp.id('v4'));
select public.advance_case('10000000-0000-4000-8000-000000000001', 'qc');
select pg_temp.login('00000000-0000-4000-8000-000000000005');
select public.submit_qc_review(pg_temp.id('v4'), 'pass',
  '{"client_details":true,"service_and_package":true,"required_documents":true,"matches_source":true,"formatting_complete":true,"no_unresolved_issues":true}',
  null, null);
select public.advance_case('10000000-0000-4000-8000-000000000001', 'gold_review');
select pg_temp.login('00000000-0000-4000-8000-000000000001');
select public.submit_gold_review(pg_temp.id('v4'), 'approved', repeat('f', 64), null);
select pg_temp.expect((select count(*) from public.journey_stages
  where matter_id = '10000000-0000-4000-8000-000000000001' and stage = 'Genie Gold Review') = 1,
  'D3 re-approval does not duplicate Genie Gold Review');

-- ══ E. Release and client download ═════════════════════════════
select pg_temp.login('00000000-0000-4000-8000-000000000002');
select pg_temp.must_fail($$select public.release_case('10000000-0000-4000-8000-000000000001')$$, 'Only the Owner');
select pg_temp.login('00000000-0000-4000-8000-000000000001');
select pg_temp.expect(public.release_case('10000000-0000-4000-8000-000000000001') = 1, 'E1 one document released');
select pg_temp.expect((select ops_state from public.matters where id = '10000000-0000-4000-8000-000000000001') = 'released', 'E1 case released');

select pg_temp.login('00000000-0000-4000-8000-000000000008', 'aal1');
select pg_temp.expect((select count(*) from public.client_released_documents()) = 1, 'E2 client sees the released document');
select pg_temp.put('rel', (select release_id from public.client_released_documents() limit 1));
select pg_temp.expect((select storage_path like '10000000-0000-4000-8000-000000000001/%' from public.client_release_download(pg_temp.id('rel'))), 'E2 client gets the download path');
select pg_temp.expect((select count(*) from public.client_document_releases) = 0, 'E2 client cannot read release table');
select pg_temp.login('00000000-0000-4000-8000-000000000009', 'aal1');
select pg_temp.expect((select count(*) from public.client_release_download(pg_temp.id('rel'))) = 0, 'E3 another client gets nothing');
select pg_temp.expect((select count(*) from public.client_released_documents()) = 0, 'E3 another client sees nothing');

-- E4 a released version cannot be replaced until revoked.
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select pg_temp.must_fail($$select public.begin_version_upload(pg_temp.id('doc'), 'Trust v4.pdf', 'application/pdf', 10)$$, 'revoke');
select pg_temp.login('00000000-0000-4000-8000-000000000001');
select public.revoke_release(pg_temp.id('rel'), 'Wrong trustee name');
select pg_temp.expect((select ops_state from public.matters where id = '10000000-0000-4000-8000-000000000001') = 'gold_review', 'E4 revoke returns case to Gold Review');
select pg_temp.login('00000000-0000-4000-8000-000000000008', 'aal1');
select pg_temp.expect((select count(*) from public.client_release_download(pg_temp.id('rel'))) = 0, 'E4 revoked release cannot be downloaded');

-- E5 release again, then complete.
select pg_temp.login('00000000-0000-4000-8000-000000000001');
select public.release_case('10000000-0000-4000-8000-000000000001');
select pg_temp.login('00000000-0000-4000-8000-000000000002');
select public.advance_case('10000000-0000-4000-8000-000000000001', 'completed');
select pg_temp.must_fail($$select public.advance_case('10000000-0000-4000-8000-000000000001', 'preparation', 'x')$$, 'cannot move');
reset role;
select pg_temp.expect((select array_agg(stage order by stage) from public.journey_stages where matter_id = '10000000-0000-4000-8000-000000000001')
  = array['Genie Final Check', 'Genie Gold Review', 'Genie Portal', 'Genie Welcome', 'Genie Workshop', 'Wish Granted'], 'E5 client journey stages recorded, history kept');
select pg_temp.expect((select current_stage from public.consumer_status where matter_id = '10000000-0000-4000-8000-000000000001') = 'Wish Granted', 'E5 consumer status synced');
select pg_temp.expect((select workflow_version from public.matters where id = '10000000-0000-4000-8000-000000000003') = 1, 'E6 legacy case untouched');

-- E7 the Gold Review backfill uses the earliest later-stage timestamp and is idempotent.
reset role;
insert into public.journey_stages (matter_id, stage, status, details, entered_at)
values ('10000000-0000-4000-8000-000000000002', 'Genie Portal', 'completed', '{}', '2026-12-01 12:00:00+00');
with candidates as (
  select matter.id as matter_id,
         coalesce(approval.approved_at, later_stage.entered_at, now()) as recorded_at
    from public.matters as matter
    left join lateral (
      select max(event.created_at) as approved_at
        from public.case_ops_events as event
       where event.matter_id = matter.id and event.event_type = 'gold_review_approved'
    ) as approval on true
    left join lateral (
      select min(stage.entered_at) as entered_at
        from public.journey_stages as stage
       where stage.matter_id = matter.id and stage.stage in ('Genie Portal', 'Wish Granted')
    ) as later_stage on true
   where matter.workflow_version = 2
     and (matter.ops_state in ('released', 'completed') or exists (
       select 1 from public.journey_stages as portal
        where portal.matter_id = matter.id and portal.stage = 'Genie Portal'
     ))
     and not exists (
       select 1 from public.journey_stages as gold_review
        where gold_review.matter_id = matter.id and gold_review.stage = 'Genie Gold Review'
     )
)
insert into public.journey_stages (matter_id, stage, status, details, entered_at)
select candidate.matter_id, 'Genie Gold Review', 'completed', '{}', candidate.recorded_at from candidates as candidate;
with candidates as (
  select matter.id as matter_id,
         coalesce(approval.approved_at, later_stage.entered_at, now()) as recorded_at
    from public.matters as matter
    left join lateral (
      select max(event.created_at) as approved_at
        from public.case_ops_events as event
       where event.matter_id = matter.id and event.event_type = 'gold_review_approved'
    ) as approval on true
    left join lateral (
      select min(stage.entered_at) as entered_at
        from public.journey_stages as stage
       where stage.matter_id = matter.id and stage.stage in ('Genie Portal', 'Wish Granted')
    ) as later_stage on true
   where matter.workflow_version = 2
     and (matter.ops_state in ('released', 'completed') or exists (
       select 1 from public.journey_stages as portal
        where portal.matter_id = matter.id and portal.stage = 'Genie Portal'
     ))
     and not exists (
       select 1 from public.journey_stages as gold_review
        where gold_review.matter_id = matter.id and gold_review.stage = 'Genie Gold Review'
     )
)
insert into public.journey_stages (matter_id, stage, status, details, entered_at)
select candidate.matter_id, 'Genie Gold Review', 'completed', '{}', candidate.recorded_at from candidates as candidate;
select pg_temp.expect((select count(*) from public.journey_stages
  where matter_id = '10000000-0000-4000-8000-000000000002' and stage = 'Genie Gold Review') = 1,
  'E7 backfill rerun does not duplicate Gold Review');
select pg_temp.expect((select entered_at = '2026-12-01 12:00:00+00'::timestamptz from public.journey_stages
  where matter_id = '10000000-0000-4000-8000-000000000002' and stage = 'Genie Gold Review'),
  'E7 backfill uses earliest later-stage timestamp when no approval event exists');

-- ══ F. Deactivation removes access immediately ═════════════════
set local role authenticated;
select pg_temp.login('00000000-0000-4000-8000-000000000002');
select public.admin_deactivate_ops_role('00000000-0000-4000-8000-000000000004', 'preparer');
select pg_temp.login('00000000-0000-4000-8000-000000000004');
select pg_temp.expect((select count(*) from public.matters) = 0, 'F1 deactivated preparer loses case access');

reset role;
select 'ALL DEPARTMENT WORKFLOW TESTS PASSED' as result;
rollback;
