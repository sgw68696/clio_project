-- SAMPLE ONLY - not confirmed by the client; edit before launch
-- Manual seed only. Run after the Phase 3.2b setup migration.
insert into public.checklist_template_items (
  sort_order, title, category, applies_tiers, condition, default_role
)
select
  sample.sort_order,
  sample.title,
  sample.category,
  array['Essential', 'Plus', 'Signature']::text[],
  sample.condition,
  sample.default_role
from (values
  (10, 'Verify service agreement accepted', 'Intake', 'always', 'preparer'),
  (20, 'Verify order, package and selected forms match the case', 'Intake', 'always', 'preparer'),
  (30, 'Review intake responses', 'Intake', 'always', 'preparer'),
  (40, 'Request missing information if needed', 'Intake', 'always', 'preparer'),
  (50, 'Confirm intake appointment completed', 'Intake', 'always', 'preparer'),
  (60, 'Prepare court forms for selected service', 'Preparation', 'always', 'preparer'),
  (70, 'Record document reference and version', 'Preparation', 'always', 'preparer'),
  (80, 'Mark documents ready for QC', 'Preparation', 'always', 'preparer'),
  (90, 'Independent QC review', 'QC', 'always', 'qc_reviewer'),
  (100, 'Corrections completed and re-reviewed, or mark Cancelled with reason if QC passed first time', 'QC', 'always', 'preparer'),
  (110, 'Final approval', 'Approval', 'always', 'approver'),
  (120, 'Deliver approved documents to client', 'Delivery', 'always', null),
  (130, 'Record delivery method and date', 'Delivery', 'always', null),
  (140, 'Confirm whether filing is required', 'Filing', 'always', 'approver'),
  (150, 'Complete filing and record reference, or mark Cancelled with reason if not required', 'Filing', 'always', null),
  (160, 'Close case', 'Closure', 'always', 'approver'),
  (170, 'Confirm FW-001 request is on the case', 'Intake', 'fw001', 'preparer'),
  (180, 'Prepare FW-001 form', 'Preparation', 'fw001', 'preparer'),
  (190, 'Include FW-001 in QC review', 'QC', 'fw001', 'qc_reviewer'),
  (200, 'Deliver and file FW-001 as applicable', 'Delivery', 'fw001', null)
) as sample(sort_order, title, category, condition, default_role)
where not exists (
  select 1
    from public.checklist_template_items as existing
   where existing.sort_order = sample.sort_order
     and existing.title = sample.title
     and existing.category = sample.category
     and existing.condition = sample.condition
     and existing.applies_tiers = array['Essential', 'Plus', 'Signature']::text[]
);
