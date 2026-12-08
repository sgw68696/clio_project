-- ═══════════════════════════════════════════════════════════════
-- DEPARTMENT TABLES — INSPECTION QUERIES (read-only).
--
-- Run ONLY AFTER 20261207120000 + 20261207130000 are applied (they read
-- the new tables; before that they fail with "relation does not exist").
-- Use 20261208120000_staff_access_audit.sql before deployment.
--
-- Supabase SQL editor shows only the LAST result: run one query at a time.
--   psql "$DB_URL" -X -f supabase/manual/20261208120001_dept_tables_inspect.sql
--
-- Results contain staff e-mails: do not commit or share them. Internal
-- note TEXT is deliberately never selected here (counts only).
-- ═══════════════════════════════════════════════════════════════

-- ── 1. Owner and Operations Manager (staff_access) ─────────────
-- Expect exactly one active owner, and Tosin as ops_manager.
select u.email, a.access_level, a.is_active, a.granted_at,
       g.email as granted_by_email, a.note
  from public.staff_access a
  join auth.users u on u.id = a.user_id
  left join auth.users g on g.id = a.granted_by
 order by a.access_level desc, u.email;

-- ── 2. Everyone's full picture: access level + department roles ─
-- Department = role: intake_agent → Intake, preparer → Preparation,
-- qc_reviewer → QC, approver → Case Manager. Gold Review = owner only.
select u.email,
       a.access_level,
       (select string_agg(r.role, ', ' order by r.role)
          from public.staff_ops_roles r where r.user_id = u.id and r.is_active) as active_roles,
       (select count(*) from public.case_assignments c
         where c.user_id = u.id and c.is_active)                              as active_cases,
       exists (select 1 from auth.mfa_factors f
                where f.user_id = u.id and f.status = 'verified')             as mfa_enrolled
  from auth.users u
  left join public.staff_access a on a.user_id = u.id and a.is_active
 where u.raw_app_meta_data ->> 'role' = 'admin'
 order by a.access_level nulls last, u.email;

-- ── 3. Unmapped admins (log in, see no case data) ──────────────
select u.email, u.last_sign_in_at
  from auth.users u
 where u.raw_app_meta_data ->> 'role' = 'admin'
   and not exists (select 1 from public.staff_access a where a.user_id = u.id and a.is_active)
   and not exists (select 1 from public.staff_ops_roles r where r.user_id = u.id and r.is_active)
 order by u.email;

-- ── 4. Role change history (last 50) ───────────────────────────
select e.created_at, actor.email as actor, target.email as target,
       e.action, e.role, e.details
  from public.staff_role_events e
  left join auth.users actor on actor.id = e.actor_id
  left join auth.users target on target.id = e.target_user_id
 order by e.created_at desc
 limit 50;

-- ── 5. Cases per workflow stage ────────────────────────────────
-- legacy = workflow_version 1 (Journey Workbench only).
select coalesce(ops_state, 'legacy') as stage, count(*) as cases
  from public.matters
 group by 1
 order by array_position(array['intake', 'preparation', 'qc', 'gold_review', 'released', 'completed', 'legacy'],
                         coalesce(ops_state, 'legacy'));

-- ── 6. Department-workflow cases with their team ───────────────
select upper(left(m.id::text, 8)) as case_ref,
       m.service_name,
       m.ops_state,
       m.ops_state_changed_at,
       (select string_agg(c.role || ': ' || u.email, '; ' order by c.role)
          from public.case_assignments c join auth.users u on u.id = c.user_id
         where c.matter_id = m.id and c.is_active) as team
  from public.matters m
 where m.workflow_version = 2
 order by m.ops_state_changed_at desc nulls last;

-- ── 7. Required documents and their latest version per case ────
select upper(left(d.matter_id::text, 8)) as case_ref,
       d.name, d.is_required,
       v.version_no, v.status, v.file_name,
       left(v.sha256, 12) as sha256_prefix,
       v.finalized_at
  from public.case_documents d
  left join lateral (
    select * from public.case_document_versions x
     where x.document_id = d.id order by x.version_no desc limit 1
  ) v on true
  join public.matters m on m.id = d.matter_id and m.workflow_version = 2
 order by d.matter_id, d.name;

-- ── 8. Uploads stuck before verification (no server hash) ──────
-- A row older than a few minutes means finalize-version-upload failed.
select upper(left(v.matter_id::text, 8)) as case_ref, v.file_name, v.version_no,
       v.prepared_at, now() - v.prepared_at as waiting
  from public.case_document_versions v
 where v.storage_path is not null and v.sha256 is null and v.status = 'draft'
 order by v.prepared_at;

-- ── 9. Genie Gold Review decisions (Owner only) ────────────────
select fa.decided_at, upper(left(fa.matter_id::text, 8)) as case_ref,
       d.name, v.version_no, fa.decision, left(fa.sha256, 12) as sha256_prefix,
       u.email as decided_by, fa.invalidated_at, fa.invalidated_reason, fa.note
  from public.case_final_approvals fa
  join public.case_document_versions v on v.id = fa.document_version_id
  join public.case_documents d on d.id = v.document_id
  join auth.users u on u.id = fa.decided_by
 order by fa.decided_at desc;

-- ── 10. Client releases (active and revoked) ───────────────────
select r.released_at, upper(left(r.matter_id::text, 8)) as case_ref,
       d.name, v.version_no, rel.email as released_by,
       r.revoked_at, rev.email as revoked_by, r.revoke_reason
  from public.client_document_releases r
  join public.case_document_versions v on v.id = r.document_version_id
  join public.case_documents d on d.id = v.document_id
  join auth.users rel on rel.id = r.released_by
  left join auth.users rev on rev.id = r.revoked_by
 order by r.released_at desc;

-- ── 11. Internal notes per case (counts only, never the text) ──
select upper(left(matter_id::text, 8)) as case_ref, count(*) as notes, max(created_at) as latest
  from public.case_internal_notes
 group by matter_id
 order by latest desc;

-- ── 12. Integrity checks (every row must be 0; the QC row may show
--        old reviews from before independent QC was enforced) ──────
select 'active owners other than one' as check_name,
       abs((select count(*) from public.staff_access where access_level = 'owner' and is_active) - 1) as problems
union all
select 'approvals by a non-owner',
       (select count(*) from public.case_final_approvals fa
         where not exists (select 1 from public.staff_access a
                            where a.user_id = fa.decided_by and a.access_level = 'owner'))
union all
select 'active releases without a valid approval',
       (select count(*) from public.client_document_releases r
          join public.case_final_approvals fa on fa.id = r.approval_id
         where r.revoked_at is null and (fa.invalidated_at is not null or fa.decision <> 'approved'))
union all
select 'active releases whose file hash changed',
       (select count(*) from public.client_document_releases r
          join public.case_final_approvals fa on fa.id = r.approval_id
          join public.case_document_versions v on v.id = r.document_version_id
         where r.revoked_at is null and v.sha256 is distinct from fa.sha256)
union all
select 'cases where preparer = QC reviewer',
       (select count(*) from public.case_assignments p
          join public.case_assignments q on q.matter_id = p.matter_id and q.user_id = p.user_id
         where p.role = 'preparer' and q.role = 'qc_reviewer' and p.is_active and q.is_active)
union all
select 'QC reviews by the preparer (incl. pre-hardening history)',
       (select count(*) from public.case_qc_reviews q
          join public.case_document_versions v on v.id = q.document_version_id
         where q.reviewer_id = v.prepared_by)
union all
select 'legacy cases with a workflow state',
       (select count(*) from public.matters where workflow_version = 1 and ops_state is not null);
