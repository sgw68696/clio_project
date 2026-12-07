import { supabase } from './supabase';

export type MyWorkScope = 'mine' | 'all';
export type MyWorkRole = 'preparer' | 'qc_reviewer' | 'approver';

export interface MyWorkRow {
  matter_id: string;
  client_display_name: string | null;
  client_email: string | null;
  service_name: string | null;
  service_tier: string | null;
  my_roles: MyWorkRole[];
  assigned_preparer: string | null;
  assigned_qc_reviewer: string | null;
  assigned_approver: string | null;
  task_count: number;
  open_task_count: number;
  my_open_task_count: number;
  my_overdue_count: number;
  blocked_count: number;
  qc_waiting_count: number;
  has_checklist: boolean;
}

export async function fetchMyOpsWork(scope: MyWorkScope = 'mine'): Promise<MyWorkRow[]> {
  const { data, error } = await supabase.rpc('my_ops_work', { p_scope: scope });
  if (error) throw new Error(error.message || 'Could not load your operational work queue.');
  return (data ?? []) as MyWorkRow[];
}
