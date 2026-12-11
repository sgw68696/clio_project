import { supabase } from './supabase';

export const JOURNEY_STAGES = [
  'Genie Welcome',
  'Genie Discovery',
  'Genie Received',
  'Genie Follow-Up',
  'Genie Workshop',
  'Genie Final Check',
  'Genie Gold Review',
  'Genie Portal',
  'Wish Granted',
] as const;

export type StageName = (typeof JOURNEY_STAGES)[number];

export interface ClientProfile {
  user_id: string;
  status: string;
  email: string | null;
  display_name: string | null;
  external_id: string | null;
  first_name: string | null;
  last_name: string | null;
  preferred_language: string;
  phone: string | null;
}

/**
 * One client-visible case. Deliberately narrow: `matter_number` and
 * `assigned_staff_id` were dropped from `matters` (see
 * migrations/20251001_make_order_tracking_cleanup.sql), and Shopify/Clio order
 * identifiers were never sourced here — they live in `make_order_tracking` and
 * are read through `admin_make_order_references` on the staff side only.
 */
export interface Matter {
  id: string;
  client_id: string;
  workflow_version: number;
  /** Admin-editable in place; written as 'Purchased service' by reconciliation. */
  matter_type: string;
  service_tier: string | null;
  intake_status: string;
  status: string;
  created_at: string;
  service_name: string | null;
  /** Shared Clio Draft questionnaire link pasted in by staff (Step 2). */
  intake_url: string | null;
  intake_submitted_at: string | null;
  completed_at: string | null;
  /** null until the client answers the optional FW-001 question. */
  fw001_requested: boolean | null;
}

export interface ConsumerStatus {
  client_id: string;
  matter_id: string;
  current_stage: string | null;
  service_tier: string | null;
  preferred_language: string;
  last_status: string | null;
  next_step: string | null;
  next_step_due: string | null;
  missing_items_count: number;
  details: Record<string, unknown>;
  assigned_concierge: string | null;
}

export interface JourneyStageRow {
  id: string;
  matter_id: string;
  stage: string;
  status: 'completed' | 'current' | 'upcoming';
  details: Record<string, unknown>;
  entered_at: string;
  exited_at: string | null;
  notes: string | null;
  /** Auth uid of the staff member who recorded the status. */
  updated_by: string | null;
}

export interface MissingInfoRow {
  id: string;
  matter_id: string;
  item: string;
  status: 'pending' | 'submitted' | 'received' | 'waived';
  requested_at: string;
  received_at?: string | null;
  notes: string | null;
  client_response?: string | null;
  submitted_at?: string | null;
  attachment_url?: string | null;
  attachment_name?: string | null;
  attachment_type?: string | null;
}

export type DocumentStatus = 'not_started' | 'in_progress' | 'info_needed' | 'prepared';

export interface DocumentRow {
  id: string;
  matter_id: string;
  name: string;
  status: DocumentStatus;
  last_updated: string | null;
  created_at: string;
  updated_at: string;
}

export interface GenieConversation {
  id: string;
  client_id: string;
  matter_id: string | null;
  title: string | null;
  status: 'open' | 'closed' | 'escalated';
  language: string;
  created_at: string;
  updated_at: string;
}

export interface GenieMessageRow {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'admin';
  content: string;
  created_at: string;
}

/** One of the signed-in client's own Genie conversations (RLS-scoped select). */
export interface ClientGenieConversationRow {
  id: string;
  status: 'open' | 'closed' | 'escalated';
  title: string | null;
  language: string | null;
  created_at: string;
  updated_at: string;
}

export const DOCUMENT_STATUS_META: Record<DocumentStatus, { label: string; badge: string }> = {
  not_started: { label: 'Not Started', badge: 'bg-gray-100 text-gray-500' },
  in_progress: { label: 'In Progress', badge: 'bg-amber-50 text-amber-700' },
  info_needed: { label: 'Info Needed', badge: 'bg-red-50 text-red-600' },
  prepared:    { label: 'Prepared',    badge: 'bg-emerald-50 text-emerald-700' },
};

export function prettyDate(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export async function fetchClientProfile(): Promise<ClientProfile | null> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .maybeSingle();
  if (error || !data) return null;
  return data as ClientProfile;
}

/**
 * `clients.preferred_language` is intentionally NOT writable from the client.
 *
 * It used to be set here with a bare self-scoped UPDATE, called from both
 * signup and login. That broke the rule it was meant to implement: the language
 * belongs to the site the client signed up on, and a login from the other site
 * silently overwrote it.
 *
 * It is now written exactly once, by the `handle_new_user` Postgres trigger,
 * from the signup metadata that signUpWithEmail sends. There is deliberately
 * no client-facing write path — and the hardening file revokes UPDATE on the
 * column so it cannot be reintroduced by a new caller.
 */

export async function fetchMatters(): Promise<Matter[]> {
  const { data, error } = await supabase
    .from('matters')
    .select(
      'id, client_id, matter_type, service_tier, intake_status, status, ' +
        'created_at, service_name, intake_url, intake_submitted_at, completed_at, fw001_requested, workflow_version'
    )
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as unknown as Matter[];
}

export async function submitFw001Request(matterId: string, requested: boolean): Promise<void> {
  const { error } = await supabase.rpc('submit_fw001_request', {
    p_matter_id: matterId,
    p_requested: requested,
  });
  if (error) throw error;
}

export type ClientPurchaseStatus = 'purchased' | 'none' | 'unavailable';

export async function fetchClientPurchaseStatus(): Promise<{
  status: ClientPurchaseStatus;
  error: string | null;
}> {
  const { data, error } = await supabase.rpc('client_has_shopify_purchase');
  if (error) return { status: 'unavailable', error: error.message };
  return { status: data === true ? 'purchased' : 'none', error: null };
}

export async function fetchConsumerStatus(matterId: string): Promise<ConsumerStatus | null> {
  const { data, error } = await supabase
    .from('consumer_status')
    .select('*')
    .eq('matter_id', matterId)
    .maybeSingle();
  if (error || !data) return null;
  return data as ConsumerStatus;
}

/**
 * The journey status event log for one matter. Rows are append-only and their
 * `stage` holds one of the nine `StageName` values (see lib/journey-status.ts);
 * the client-facing timeline is derived from them via `deriveTimeline`.
 */
export async function fetchJourneyStages(matterId: string): Promise<JourneyStageRow[]> {
  // client_journey_stages() is the client's only read path: it never returns
  // staff notes, updated_by or internal details (see migration 20261207120000).
  const { data, error } = await supabase.rpc('client_journey_stages', { p_matter_id: matterId });
  if (error || !data) return [];
  return (data as Omit<JourneyStageRow, 'notes' | 'updated_by'>[]).map((row) => ({
    ...row,
    notes: null,
    updated_by: null,
  }));
}

/** Admin workbench: the status log for many matters in one round trip. */
export async function fetchJourneyStagesForMatters(
  matterIds: string[]
): Promise<JourneyStageRow[]> {
  if (matterIds.length === 0) return [];
  const { data, error } = await supabase
    .from('journey_stages')
    .select('*')
    .in('matter_id', matterIds)
    .order('entered_at', { ascending: true });
  if (error || !data) return [];
  return data as JourneyStageRow[];
}

export async function fetchMissingInfo(matterId: string): Promise<MissingInfoRow[]> {
  const { data, error } = await supabase
    .from('missing_information')
    .select('*')
    .eq('matter_id', matterId)
    .in('status', ['pending', 'submitted'])
    .order('requested_at', { ascending: true });
  if (error || !data) return [];
  return data as MissingInfoRow[];
}

/** Submit client text response for a requested missing information item. */
export async function submitClientMissingInfo(
  itemId: string,
  response: string
): Promise<{ ok: boolean; error?: string }> {
  const trimmed = response.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please enter your response before submitting.' };
  }

  const { data, error } = await supabase.rpc('submit_client_missing_info', {
    p_item_id: itemId,
    p_client_response: trimmed,
  });

  if (error) {
    return { ok: false, error: error.message || 'Failed to submit information.' };
  }

  if (data && typeof data === 'object' && 'ok' in data && !(data as { ok: boolean }).ok) {
    return {
      ok: false,
      error: (data as { error?: string }).error || 'Failed to submit information.',
    };
  }

  return { ok: true };
}

export async function fetchDocuments(matterId: string): Promise<DocumentRow[]> {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('matter_id', matterId)
    .order('last_updated', { ascending: false });
  if (error || !data) return [];
  return data as DocumentRow[];
}

/**
 * `fetchAssignedStaff` and the `StaffMember` interface were removed.
 *
 * The `staff` table is staff-only and no matter references it any more:
 * `matters.assigned_staff_id` was dropped, because there is no per-matter
 * assignment feature and no in-repo writer ever populated it. There is
 * now no client-read policy on the table at all, and a
 * client-facing reader here would have been a query that silently returns
 * nothing forever.
 *
 * The care-team page that consumed it has been deleted. Client-side surfaces
 * refer to "your Genie team" generically instead, and the only ways to reach
 * that team are the ones that never needed a staff record: /client/genie,
 * /client/messages and /client/callback.
 *
 * There are no staff-side readers in the repo either:
 * `src/lib/admin-journey-actions.ts` does not query `staff` today.
 */

// ── Genie conversation helpers (writes are allowed by existing RLS) ──

/** Title of the conversation logCallbackRequest creates for callback threads. */
export const CALLBACK_CONVERSATION_TITLE = 'Callback request';

export async function getOrCreateGenieConversation(
  clientId: string,
  matterId: string | null | undefined,
  title = 'Ask the Genie'
): Promise<GenieConversation | null> {
  const { data: existing } = await supabase
    .from('genie_conversations')
    .select('*')
    .eq('client_id', clientId)
    .eq('status', 'open')
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existing) return existing as GenieConversation;

  const { data, error } = await supabase
    .from('genie_conversations')
    .insert({ client_id: clientId, matter_id: matterId ?? null, title, status: 'open' })
    .select()
    .maybeSingle();
  if (error || !data) return null;
  return data as GenieConversation;
}

export async function fetchGenieConversationMessages(conversationId: string): Promise<GenieMessageRow[]> {
  const { data, error } = await supabase
    .from('genie_messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  if (error || !data) return [];
  return data as GenieMessageRow[];
}

/**
 * Read-only: the signed-in client's conversations (RLS scopes the select to
 * their own rows). Callback threads — created by logCallbackRequest with
 * CALLBACK_CONVERSATION_TITLE — are excluded so the Personal Genie page never
 * shows or resumes one. Newest first.
 */
export async function fetchClientGenieConversations(): Promise<ClientGenieConversationRow[]> {
  const { data, error } = await supabase
    .from('genie_conversations')
    .select('id, status, title, language, created_at, updated_at')
    .order('updated_at', { ascending: false });
  if (error || !data) return [];
  return (data as ClientGenieConversationRow[]).filter(
    (r) => r.title !== CALLBACK_CONVERSATION_TITLE
  );
}

export async function appendGenieMessage(
  conversationId: string,
  role: 'user',
  content: string
): Promise<boolean> {
  const { error } = await supabase
    .from('genie_messages')
    .insert({ conversation_id: conversationId, role, content });
  return !error;
}

const callbackLines = (d: { phone: string; preferredDate: string; preferredTime: string; reason: string }) => {
  const lines = ['[Callback requested]', `Phone: ${d.phone}`];
  if (d.preferredTime) {
    lines.push(`Preferred: ${d.preferredDate} (${d.preferredTime})`);
  } else {
    lines.push(`Preferred date: ${d.preferredDate}`);
  }
  lines.push(`Reason: ${d.reason}`);
  return lines.join('\n');
};

// ── Client-facing callback request history ──

export interface ClientCallbackRequestRow {
  id: string;
  matter_id: string | null;
  phone: string;
  preferred_date: string | null;
  preferred_time: string | null;
  summary: string;
  status: 'open' | 'in_progress' | 'completed';
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export const getLocalDateInputValue = (date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Returns all callback requests for the signed-in client (RLS scopes automatically). */
export async function fetchClientCallbackRequests(): Promise<ClientCallbackRequestRow[]> {
  const { data, error } = await supabase
    .from('callback_requests')
    .select('id,matter_id,phone,preferred_date,preferred_time,summary,status,created_at,updated_at,resolved_at')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as ClientCallbackRequestRow[];
}

// ── Intake form submissions (structured, client-scoped) ──

export async function logCallbackRequest(
  clientId: string,
  matterId: string | null | undefined,
  details: { phone: string; preferredDate: string; preferredTime: string; reason: string }
): Promise<boolean> {
  if (details.preferredDate && details.preferredDate < getLocalDateInputValue()) {
    return false;
  }

  const summary =
    details.reason?.trim() ||
    `Callback requested for ${details.preferredDate || ''}`;

  // 1) Write to callback_requests. If this fails, return false immediately.
  const { error: insertError } = await supabase.from('callback_requests').insert({
    client_id: clientId,
    matter_id: matterId ?? null,
    phone: details.phone,
    preferred_date: details.preferredDate || null,
    preferred_time: details.preferredTime || null,
    summary,
  });

  if (insertError) {
    return false;
  }

  // 2) Best-effort: keep Genie conversation thread. Failures here are silently
  //    ignored — the callback request is already persisted and true is returned.
  try {
    const { data: existing } = await supabase
      .from('genie_conversations')
      .select('*')
      .eq('client_id', clientId)
      .eq('title', CALLBACK_CONVERSATION_TITLE)
      .eq('status', 'open')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    const convId = existing?.id;

    if (!convId) {
      const { data: created, error: convErr } = await supabase
        .from('genie_conversations')
        .insert({ client_id: clientId, matter_id: matterId ?? null, title: CALLBACK_CONVERSATION_TITLE, status: 'open' })
        .select()
        .maybeSingle();
      if (!convErr && created) {
        await appendGenieMessage(created.id, 'user', callbackLines(details));
      }
    } else {
      await appendGenieMessage(convId, 'user', callbackLines(details));
    }
  } catch {
    // Intentionally ignored — best-effort only.
  }

  return true;
}
