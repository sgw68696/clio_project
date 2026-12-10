import { supabase } from './supabase';

export const CASE_OPS_ROLES = ['intake_agent', 'preparer', 'qc_reviewer', 'approver'] as const;
export type CaseOpsRole = (typeof CASE_OPS_ROLES)[number];

export interface OpsStaffOption {
  user_id: string;
  email: string;
  display_name: string;
}

export const CASE_TASK_CATEGORIES = [
  'Intake', 'Preparation', 'QC', 'Approval', 'Delivery', 'Filing', 'Closure',
] as const;
export type CaseTaskCategory = (typeof CASE_TASK_CATEGORIES)[number];
export type CaseTaskStatus = 'not_started' | 'in_progress' | 'blocked' | 'done' | 'cancelled';

export interface CaseTaskRow {
  id: string;
  matter_id: string;
  template_item_id: string | null;
  title: string;
  category: CaseTaskCategory;
  sort_order: number;
  required_role: CaseOpsRole | null;
  owner_user_id: string | null;
  due_date: string | null;
  status: CaseTaskStatus;
  blocker_note: string | null;
  completion_note: string | null;
  evidence_ref: string | null;
  completed_by: string | null;
  completed_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CaseOpsEventRow {
  id: string;
  matter_id: string;
  event_type: string;
  entity_type: string;
  entity_id: string | null;
  actor_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
  actor_name: string;
}

export interface CaseChecklistData {
  serviceTier: string | null;
  fw001Requested: boolean | null;
  tasks: CaseTaskRow[];
  events: CaseOpsEventRow[];
  identities: Record<string, StaffIdentityRecord>;
}

export interface CaseAssignmentHistoryRow {
  id: string;
  matter_id: string;
  role: CaseOpsRole;
  user_id: string;
  notes: string | null;
  assigned_by: string | null;
  assigned_at: string | null;
  is_active: boolean | null;
  ended_at: string | null;
  ended_by: string | null;
  assignee_name: string;
  assignee_email: string;
  assigned_by_name: string;
  ended_by_name: string;
}

interface CaseAssignmentRecord {
  id: string;
  matter_id: string;
  role: CaseOpsRole;
  user_id: string;
  notes: string | null;
  assigned_by: string | null;
  assigned_at: string | null;
  is_active: boolean | null;
  ended_at: string | null;
  ended_by: string | null;
}

interface StaffIdentityRecord {
  user_id: string;
  email: string;
  display_name: string;
}

type CaseOpsEventRecord = Omit<CaseOpsEventRow, 'actor_name'>;

function throwOnError(error: { message?: string } | null, fallback: string): void {
  if (error) throw new Error(error.message || fallback);
}

export async function fetchCaseAssignments(matterId: string): Promise<CaseAssignmentHistoryRow[]> {
  const { data, error } = await supabase
    .from('case_assignments')
    .select('id,matter_id,role,user_id,notes,assigned_by,assigned_at,is_active,ended_at,ended_by')
    .eq('matter_id', matterId)
    .order('assigned_at', { ascending: false });
  throwOnError(error, 'Could not load case assignments.');

  const assignments = (data ?? []) as CaseAssignmentRecord[];
  if (assignments.length === 0) return [];

  const userIds = Array.from(new Set(
    assignments.flatMap((row) => [row.user_id, row.assigned_by, row.ended_by].filter(Boolean) as string[]),
  ));
  const { data: identities, error: identitiesError } = await supabase
    .from('staff_ops_roles')
    .select('user_id,email,display_name')
    .in('user_id', userIds);
  throwOnError(identitiesError, 'Could not load staff names for assignment history.');

  const identityByUser = new Map<string, StaffIdentityRecord>();
  for (const identity of (identities ?? []) as StaffIdentityRecord[]) {
    if (!identityByUser.has(identity.user_id)) identityByUser.set(identity.user_id, identity);
  }

  const labelFor = (userId: string | null, emailFallback = ''): string => {
    if (!userId) return '—';
    const identity = identityByUser.get(userId);
    return identity?.display_name || identity?.email || emailFallback || userId;
  };

  return assignments.map((row) => {
    const assignee = identityByUser.get(row.user_id);
    return {
      ...row,
      assignee_name: labelFor(row.user_id),
      assignee_email: assignee?.email || '',
      assigned_by_name: labelFor(row.assigned_by),
      ended_by_name: labelFor(row.ended_by),
    };
  });
}

export async function listOpsStaff(role: CaseOpsRole): Promise<OpsStaffOption[]> {
  const { data, error } = await supabase.rpc('list_ops_staff', { p_role: role });
  throwOnError(error, 'Could not load staff with this operational role.');
  return (data ?? []) as OpsStaffOption[];
}

export async function assignCaseRole(params: {
  matterId: string;
  role: CaseOpsRole;
  userId: string;
  notes?: string;
}): Promise<string> {
  const { data, error } = await supabase.rpc('assign_case_role', {
    p_matter_id: params.matterId,
    p_role: params.role,
    p_user_id: params.userId,
    p_notes: params.notes?.trim() || null,
  });
  throwOnError(error, 'Could not assign this case role.');
  return data as string;
}

export async function unassignCaseRole(matterId: string, role: CaseOpsRole): Promise<string> {
  const { data, error } = await supabase.rpc('unassign_case_role', {
    p_matter_id: matterId,
    p_role: role,
  });
  throwOnError(error, 'Could not remove this case assignment.');
  return data as string;
}

function collectIdentityIds(value: unknown, output: Set<string>): void {
  if (!value || typeof value !== 'object') return;
  const record = value as Record<string, unknown>;
  for (const key of ['owner_user_id', 'completed_by', 'created_by', 'actor_id']) {
    if (typeof record[key] === 'string' && record[key]) output.add(record[key] as string);
  }
  for (const nested of Object.values(record)) {
    if (nested && typeof nested === 'object') collectIdentityIds(nested, output);
  }
}

export async function fetchCaseChecklist(matterId: string): Promise<CaseChecklistData> {
  const [matterResult, taskResult, eventResult] = await Promise.all([
    supabase
      .from('matters')
      .select('service_tier,fw001_requested')
      .eq('id', matterId)
      .maybeSingle(),
    supabase
      .from('case_tasks')
      .select('id,matter_id,template_item_id,title,category,sort_order,required_role,owner_user_id,due_date,status,blocker_note,completion_note,evidence_ref,completed_by,completed_at,created_by,created_at,updated_at')
      .eq('matter_id', matterId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('case_ops_events')
      .select('id,matter_id,event_type,entity_type,entity_id,actor_id,details,created_at')
      .eq('matter_id', matterId)
      .order('created_at', { ascending: false }),
  ]);
  throwOnError(matterResult.error, 'Could not load the case package and FW-001 state.');
  throwOnError(taskResult.error, 'Could not load the operational checklist.');
  throwOnError(eventResult.error, 'Could not load checklist activity.');

  const tasks = (taskResult.data ?? []) as CaseTaskRow[];
  const eventRecords = (eventResult.data ?? []) as CaseOpsEventRecord[];
  const identityIds = new Set<string>();
  for (const task of tasks) {
    collectIdentityIds(task, identityIds);
  }
  for (const event of eventRecords) {
    if (event.actor_id) identityIds.add(event.actor_id);
    collectIdentityIds(event.details, identityIds);
  }

  let identityRows: StaffIdentityRecord[] = [];
  if (identityIds.size > 0) {
    const { data, error } = await supabase
      .from('staff_ops_roles')
      .select('user_id,email,display_name')
      .in('user_id', Array.from(identityIds));
    throwOnError(error, 'Could not resolve staff names for checklist activity.');
    identityRows = (data ?? []) as StaffIdentityRecord[];
  }

  const identities: Record<string, StaffIdentityRecord> = {};
  for (const identity of identityRows) {
    identities[identity.user_id] = identity;
  }
  const labelFor = (userId: string | null): string => {
    if (!userId) return '—';
    return identities[userId]?.display_name || identities[userId]?.email || userId;
  };

  return {
    serviceTier: matterResult.data?.service_tier ?? null,
    fw001Requested: matterResult.data?.fw001_requested ?? null,
    tasks,
    events: eventRecords.map((event) => ({ ...event, actor_name: labelFor(event.actor_id) })),
    identities,
  };
}

export async function listAllOpsStaff(): Promise<OpsStaffOption[]> {
  const resultSets = await Promise.all(CASE_OPS_ROLES.map((role) => listOpsStaff(role)));
  const byUser = new Map<string, OpsStaffOption>();
  for (const staff of resultSets.flat()) byUser.set(staff.user_id, staff);
  return Array.from(byUser.values()).sort((a, b) => a.display_name.localeCompare(b.display_name));
}

export async function generateCaseTasks(matterId: string): Promise<number> {
  const { data, error } = await supabase.rpc('generate_case_tasks', { p_matter_id: matterId });
  throwOnError(error, 'Could not generate the operational checklist.');
  return Number(data ?? 0);
}

export async function addCaseTask(params: {
  matterId: string;
  title: string;
  category: CaseTaskCategory;
  ownerUserId?: string | null;
  dueDate?: string | null;
}): Promise<string> {
  const { data, error } = await supabase.rpc('add_case_task', {
    p_matter_id: params.matterId,
    p_title: params.title,
    p_category: params.category,
    p_owner: params.ownerUserId || null,
    p_due: params.dueDate || null,
  });
  throwOnError(error, 'Could not add the checklist task.');
  return data as string;
}

export interface CaseTaskPatch {
  status?: CaseTaskStatus;
  owner_user_id?: string | null;
  due_date?: string | null;
  blocker_note?: string | null;
  completion_note?: string | null;
  evidence_ref?: string | null;
}

export async function updateCaseTask(taskId: string, patch: CaseTaskPatch): Promise<string> {
  const { data, error } = await supabase.rpc('update_case_task', {
    p_task_id: taskId,
    p_patch: patch,
  });
  throwOnError(error, 'Could not update the checklist task.');
  return data as string;
}
