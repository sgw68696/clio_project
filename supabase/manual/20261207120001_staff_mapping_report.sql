-- ═══════════════════════════════════════════════════════════════
-- STAFF MAPPING REPORT (read-only). Gate Zero, step 1.
--
-- Lists every admin account and what it holds today. Export the result,
-- have the OWNER mark the intended access level / department role for each
-- person, and apply ONLY the signed rows (bootstrap script + Team page).
-- Accounts left unmapped keep their login but see no case data.
-- ═══════════════════════════════════════════════════════════════
select u.id                                        as user_id,
       u.email,
       coalesce(u.raw_user_meta_data ->> 'display_name', u.raw_user_meta_data ->> 'full_name') as name,
       u.created_at,
       u.last_sign_in_at,
       (select array_agg(r.role || case when r.is_active then '' else ' (inactive)' end order by r.role)
          from public.staff_ops_roles r where r.user_id = u.id)            as current_ops_roles,
       (select count(*) from public.case_assignments a where a.user_id = u.id and a.is_active) as active_case_assignments,
       null::text as owner_decision_access_level,   -- owner | ops_manager | (blank)
       null::text as owner_decision_department_roles -- intake_agent, preparer, qc_reviewer, approver
  from auth.users u
 where coalesce(u.raw_app_meta_data ->> 'role', '') = 'admin'
 order by u.email;
