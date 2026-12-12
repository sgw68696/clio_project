import { supabase } from './supabase';

export type ManagedRole = 'operations' | 'intake' | 'preparation' | 'qc' | 'gold_review';

export const MANAGED_ROLE_LABELS: Record<ManagedRole, string> = {
  operations: 'Operations',
  intake: 'Intake and Call Center',
  preparation: 'Document Preparation',
  qc: 'Quality Control',
  gold_review: 'Genie Gold Review',
};

export interface ManagedStaffAccount {
  user_id: string;
  email: string;
  display_name: string;
  access_level: string | null;
  ops_roles: string[];
  is_disabled: boolean;
  created_at: string | null;
  last_sign_in_at: string | null;
}

function errMsg(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const e = error as { message?: string; error?: string; code?: string };
    const msg = e.message || e.error;
    if (msg === 'not_owner' || e.code === '42501') return 'Only the active Owner can manage users.';
    if (msg === 'aal2_required') return 'Verify MFA again, then retry.';
    if (msg === 'email_already_exists') return 'A user with this email already exists.';
    if (msg === 'self_target') return 'You cannot change your own account here.';
    if (msg === 'owner_immutable') return 'The Owner account cannot be changed here.';
    if (msg === 'invalid_password') return 'Password must be at least 8 characters.';
    if (msg) return msg;
  }
  return fallback;
}

export async function listManagedStaffAccounts(): Promise<ManagedStaffAccount[]> {
  const { data, error } = await supabase.rpc('owner_list_staff_accounts');
  if (error) throw new Error(errMsg(error, 'Could not load users.'));
  return ((data ?? []) as ManagedStaffAccount[]).map((r) => ({
    ...r,
    ops_roles: Array.isArray(r.ops_roles) ? r.ops_roles : [],
    is_disabled: r.is_disabled === true,
  }));
}

async function invoke(action: string, payload: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('admin-manage-user', {
    body: { action, ...payload },
  });
  if (error) {
    // supabase-js wraps non-2xx; try to surface function payload
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const body = await ctx.json();
        throw new Error(errMsg(body, 'Request failed.'));
      } catch (e) {
        if (e instanceof Error && e.message !== 'Request failed.') throw e;
      }
    }
    throw new Error(errMsg(error, 'Request failed.'));
  }
  if (data && typeof data === 'object' && (data as { ok?: boolean }).ok === false) {
    throw new Error(errMsg(data, 'Request failed.'));
  }
  return data;
}

export async function createManagedUser(input: { name: string; email: string; password: string; role: ManagedRole }) {
  await invoke('create', input);
}
export async function updateManagedUser(input: { user_id: string; name?: string; email?: string; role?: ManagedRole }) {
  await invoke('update', input);
}
export async function setManagedUserDisabled(user_id: string, disabled: boolean) {
  await invoke('set_status', { user_id, disabled });
}

export function roleFromAccount(a: Pick<ManagedStaffAccount, 'access_level' | 'ops_roles'>): ManagedRole | 'owner' | null {
  if (a.access_level === 'owner') return 'owner';
  if (a.access_level === 'ops_manager') return 'operations';
  const r = a.ops_roles ?? [];
  if (r.includes('intake_agent')) return 'intake';
  if (r.includes('preparer')) return 'preparation';
  if (r.includes('qc_reviewer')) return 'qc';
  if (r.includes('approver')) return 'gold_review';
  return null;
}
