import { supabase } from './supabase';

export interface AdminCallbackRequestRow {
  id: string;
  client_id: string;
  matter_id: string | null;
  phone: string;
  preferred_date: string | null;
  preferred_time: string | null;
  summary: string;
  status: 'open' | 'in_progress' | 'completed';
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  resolved_by: string | null;
  clients?: {
    first_name: string | null;
    last_name: string | null;
    display_name: string | null;
    preferred_language: string | null;
    phone: string | null;
    email: string | null;
  } | null;
  matters?: {
    service_name: string | null;
  } | null;
}

export async function fetchAdminCallbackRequests(opts?: {
  status?: 'open' | 'in_progress' | 'completed' | Array<'open' | 'in_progress' | 'completed'>;
}) {
  let query = supabase
    .from('callback_requests')
    .select('*, clients(first_name,last_name,display_name,preferred_language,phone,email), matters(service_name)')
    .order('created_at', { ascending: false });

  if (opts?.status) {
    if (Array.isArray(opts.status)) {
      query = query.in('status', opts.status);
    } else {
      query = query.eq('status', opts.status);
    }
  }

  const { data, error } = await query;
  if (error) return { rows: [] as AdminCallbackRequestRow[], error: error.message };
  return { rows: (data ?? []) as AdminCallbackRequestRow[], error: null };
}

export async function updateCallbackRequestStatus(
  id: string,
  status: 'open' | 'in_progress' | 'completed'
): Promise<{ error: string | null }> {
  const updates: Record<string, any> = { status };
  if (status === 'completed') {
    updates.resolved_at = new Date().toISOString();
    const { data } = await supabase.auth.getUser();
    updates.resolved_by = data.user?.id ?? null;
  }
  const { error } = await supabase.from('callback_requests').update(updates).eq('id', id);
  return { error: error?.message ?? null };
}