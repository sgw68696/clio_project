import { supabase } from './supabase';
import { fetchJourneyStagesForMatters, type JourneyStageRow } from './client-journey';
import type { StageName } from './client-journey';
import {
  currentStageForMatter,
  furthestReached,
  journeySequenceForWorkflow,
  latestPerStage,
} from './journey-status';
import { validateIntakeUrl } from './intake-url';

/**
 * Admin read/write layer for the Genie Journey status event log.
 *
 * Every write here is a one-click staff action. Each appends a row to
 * `journey_stages` (append-only) whose `stage` column holds a STAGE NAME —
 * the same string the client sees and reads a description of on
 * /client/journey. `updated_by` records which staff member moved the matter,
 * and `details` carries the operational metadata the journey spec asks for.
 *
 * All nine stages are recordable. There is no separate key vocabulary, so a
 * status can never drift from the copy that explains it.
 *
 * Nothing here sends email. Phase 2 will add a separate event row for the
 * same stage (see `appendStageEvent`) once SendGrid exists.
 *
 * All writes are gated by RLS (`SUPABASE_RLS_JOURNEY.sql`): a client session
 * is rejected by the database, not just hidden in the UI.
 */

export interface AdminClientRef {
  user_id: string;
  email: string | null;
  display_name: string | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  preferred_language: string | null;
}

/**
 * `clio_matter_id` and `shopify_order_id` are NOT `matters` columns. They are
 * attached from `make_order_tracking` by `attachOrderReferences` below, because
 * that table is the sole source of truth for Shopify order ids and Clio matter
 * ids. `matter_number` and `assigned_staff_id` were dropped from `matters`.
 */
export interface AdminMatterRecord {
  id: string;
  workflow_version: number;
  /** Admin-editable in place; reconciliation writes 'Purchased service'. */
  matter_type: string;
  service_name: string | null;
  service_tier: string | null;
  intake_url: string | null;
  intake_submitted_at: string | null;
  fw001_requested: boolean | null;
  /** From make_order_tracking.order_id. */
  shopify_order_id: string | null;
  /** From make_order_tracking.matter_id. */
  clio_matter_id: string | null;
  created_at: string;
  clients: AdminClientRef | null;
}

export interface AdminMissingItem {
  id: string;
  matter_id: string;
  item: string;
  status: string;
  requested_at: string;
  received_at?: string | null;
  notes: string | null;
  client_response?: string | null;
  submitted_at?: string | null;
  attachment_url?: string | null;
  attachment_name?: string | null;
  attachment_type?: string | null;
}

export type ActionResult = { ok: true } | { ok: false; error: string };

const MATTER_COLUMNS = [
  'id',
  'workflow_version',
  'matter_type',
  'service_name',
  'service_tier',
  'intake_url',
  'intake_submitted_at',
  'fw001_requested',
  'created_at',
  'clients(user_id, email, display_name, first_name, last_name, phone, preferred_language)',
].join(',');

function messageOf(error: { message: string } | null, fallback: string): string {
  return error?.message || fallback;
}

interface AdminMakeOrderReference {
  supabase_matter_id: string;
  shopify_order_id: string | null;
  clio_matter_id: string | null;
}

async function fetchAdminOrderReferences(matterIds: string[]): Promise<{
  byMatter: Map<string, AdminMakeOrderReference>;
  error: string | null;
}> {
  if (matterIds.length === 0) return { byMatter: new Map(), error: null };

  const { data, error } = await supabase.rpc('admin_make_order_references', {
    p_supabase_matter_ids: matterIds,
  });
  if (error) return { byMatter: new Map(), error: messageOf(error, 'Could not load order references.') };

  const byMatter = new Map<string, AdminMakeOrderReference>();
  for (const reference of (data as AdminMakeOrderReference[] | null) ?? []) {
    if (!byMatter.has(reference.supabase_matter_id)) {
      byMatter.set(reference.supabase_matter_id, reference);
    }
  }
  return { byMatter, error: null };
}

function attachOrderReferences(
  matters: AdminMatterRecord[],
  references: Map<string, AdminMakeOrderReference>
): AdminMatterRecord[] {
  return matters.map((matter) => {
    const reference = references.get(matter.id);
    return {
      ...matter,
      clio_matter_id: reference?.clio_matter_id ?? null,
      shopify_order_id: reference?.shopify_order_id ?? null,
    };
  });
}

/* ── Reads ─────────────────────────────────────────────────────── */

export interface AdminJourneyData {
  matters: AdminMatterRecord[];
  stages: JourneyStageRow[];
  missing: AdminMissingItem[];
  /** Non-null when the matters query itself failed (e.g. RLS denial). */
  error: string | null;
  /** Nonfatal order-link enrichment failure; the matter rows remain usable. */
  warning: string | null;
}

/**
 * Everything the workbench needs, in one call. Matters are fetched first so
 * the status log and follow-up items can be scoped to real matter ids; both
 * return empty when there are no matters, which is a normal state.
 */
export async function loadAdminJourneyData(): Promise<AdminJourneyData> {
  const { data, error } = await supabase
    .from('matters')
    .select(MATTER_COLUMNS)
    .order('created_at', { ascending: false });

  if (error) {
    return {
      matters: [],
      stages: [],
      missing: [],
      error: messageOf(error, 'Could not load matters.'),
      warning: null,
    };
  }

  const allMatterRows = (data as unknown as AdminMatterRecord[]) ?? [];
  const references = await fetchAdminOrderReferences(allMatterRows.map((matter) => matter.id));
  if (references.error) {
    return {
      matters: [],
      stages: [],
      missing: [],
      error: `Could not verify Make order tracking rows: ${references.error}`,
      warning: null,
    };
  }

  const matterRows = allMatterRows.filter((matter) => references.byMatter.has(matter.id));
  const ids = matterRows.map((matter) => matter.id);

  const [stages, missing] = await Promise.all([
    ids.length > 0 ? fetchJourneyStagesForMatters(ids) : Promise.resolve([]),
    ids.length > 0 ? fetchAdminMissingItems(ids) : Promise.resolve([]),
  ]);

  return {
    matters: attachOrderReferences(matterRows, references.byMatter),
    stages,
    missing,
    error: null,
    warning: null,
  };
}

export async function fetchAdminMissingItems(
  matterIds: string[]
): Promise<AdminMissingItem[]> {
  if (matterIds.length === 0) return [];
  const { data, error } = await supabase
    .from('missing_information')
    .select(
      'id, matter_id, item, status, requested_at, notes, client_response, submitted_at'
    )
    .in('matter_id', matterIds)
    .order('requested_at', { ascending: true });
  if (error || !data) return [];
  return (data as AdminMissingItem[]) ?? [];
}

/* ── Client directory (read) ────────────────────────────────────── */

/**
 * One row per CLIENT, not per matter.
 *
 * The admin directory is a people list, and a client can hold zero, one or
 * several matters. Deriving the list from `matters` alone would silently drop
 * a client who has signed up but not yet bought — exactly the person staff
 * most need to see — so `clients` is the driver and matters are joined onto it.
 *
 * `hubspotContactId` from the old mock is deliberately gone: there is no such
 * column anywhere in the schema and no code references HubSpot, so a field for
 * it could only ever be fake.
 */
export interface AdminClientDirectoryRow {
  userId: string;
  name: string;
  email: string;
  phone: string | null;
  language: 'EN' | 'ES';
  matterCount: number;
  /** Furthest stage across every matter this client holds. */
  stage: StageName | null;
  /**
   * Derived current stage for the most recent matter — the same value the
   * client dashboard and journey timeline show, via the shared
   * `deriveTimeline` model. `stage` above is only the furthest stage staff have
   * actually logged, so the two can differ by one step; prefer this for any
   * "where is this client now" display.
   */
  currentStage: StageName | null;
  /** From the most recent matter; null when the client has none. */
  service: string | null;
  tier: string | null;
  clioMatterId: string | null;
  shopifyOrderId: string | null;
  /** ISO timestamp of the newest journey_stages row, else matter creation. */
  lastActivityAt: string | null;
  intakeStatus: 'Not Started' | 'In Progress' | 'Completed';
  missingDocs: string[];
}

export interface AdminDirectoryData {
  rows: AdminClientDirectoryRow[];
  error: string | null;
  /** Nonfatal order-link enrichment failure; the client rows remain usable. */
  warning: string | null;
}

interface AdminClientRowRaw {
  user_id: string;
  email: string | null;
  display_name: string | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  preferred_language: string | null;
}

const displayNameOf = (c: AdminClientRowRaw): string => {
  if (c.display_name?.trim()) return c.display_name.trim();
  const joined = [c.first_name, c.last_name].filter(Boolean).join(' ').trim();
  if (joined) return joined;
  return c.email ?? '—';
};

export async function loadAdminClientDirectory(): Promise<AdminDirectoryData> {
  const [clientsRes, mattersRes] = await Promise.all([
    supabase
      .from('clients')
      .select('user_id, email, display_name, first_name, last_name, phone, preferred_language')
      .order('created_at', { ascending: false }),
    supabase.from('matters').select(MATTER_COLUMNS).order('created_at', { ascending: false }),
  ]);

  if (clientsRes.error) {
    return {
      rows: [],
      error: messageOf(clientsRes.error, 'Could not load clients.'),
      warning: null,
    };
  }

  const clients = (clientsRes.data as unknown as AdminClientRowRaw[]) ?? [];
  const matterRows = (mattersRes.data as unknown as AdminMatterRecord[]) ?? [];

  const matterIds = matterRows.map((m) => m.id);
  const [stages, missing, references] = await Promise.all([
    matterIds.length > 0 ? fetchJourneyStagesForMatters(matterIds) : Promise.resolve([]),
    matterIds.length > 0 ? fetchAdminMissingItems(matterIds) : Promise.resolve([]),
    fetchAdminOrderReferences(matterIds),
  ]);
  const matters = attachOrderReferences(matterRows, references.byMatter);

  const stagesByMatter = new Map<string, JourneyStageRow[]>();
  for (const row of stages) {
    const bucket = stagesByMatter.get(row.matter_id);
    if (bucket) bucket.push(row);
    else stagesByMatter.set(row.matter_id, [row]);
  }

  const pendingMissing = new Map<string, string[]>();
  for (const item of missing) {
    if (item.status !== 'pending') continue;
    const bucket = pendingMissing.get(item.matter_id);
    if (bucket) bucket.push(item.item);
    else pendingMissing.set(item.matter_id, [item.item]);
  }

  const rows: AdminClientDirectoryRow[] = clients.map((client) =>
    buildRow(client, matters, stagesByMatter, pendingMissing)
  );

  return { rows, error: null, warning: references.error };
}

function buildRow(
  client: AdminClientRowRaw,
  matters: AdminMatterRecord[],
  stagesByMatter: Map<string, JourneyStageRow[]>,
  pendingMissing: Map<string, string[]>
): AdminClientDirectoryRow {
  const own = matters.filter((m) => m.clients?.user_id === client.user_id);
  const latestMatter = own[0] ?? null;

  let stage: StageName | null = null;
  let stageRank = -1;
  let lastActivityAt: string | null = latestMatter?.created_at ?? null;
  const missingDocs: string[] = [];

  for (const matter of own) {
    const rows = stagesByMatter.get(matter.id) ?? [];
    for (const row of rows) {
      if (!lastActivityAt || row.entered_at > lastActivityAt) lastActivityAt = row.entered_at;
    }
    const reached = furthestReached(latestPerStage(rows), matter.workflow_version);
    if (reached) {
      const here = journeySequenceForWorkflow(matter.workflow_version).indexOf(reached);
      if (here > stageRank) {
        stage = reached;
        stageRank = here;
      }
    }
    missingDocs.push(...(pendingMissing.get(matter.id) ?? []));
  }

  const intakeStatus: AdminClientDirectoryRow['intakeStatus'] = own.some(
    (m) => m.intake_submitted_at
  )
    ? 'Completed'
    : own.some((m) => m.intake_url)
      ? 'In Progress'
      : 'Not Started';

  // Derived from the most recent matter through the shared model, so admin and
  // client always name the same current stage. Passing `created_at` is what
  // makes a purchased client with an empty log read Genie Welcome, not none.
  const currentStage: StageName | null = latestMatter
    ? currentStageForMatter(
        stagesByMatter.get(latestMatter.id) ?? [],
        latestMatter.created_at,
        (pendingMissing.get(latestMatter.id) ?? []).length > 0,
        latestMatter.workflow_version,
      )
    : null;

  return {
    userId: client.user_id,
    name: displayNameOf(client),
    email: client.email ?? '—',
    phone: client.phone,
    language: client.preferred_language === 'es' ? 'ES' : 'EN',
    matterCount: own.length,
    stage,
    currentStage,
    service: latestMatter?.service_name ?? latestMatter?.matter_type ?? null,
    tier: latestMatter?.service_tier ?? null,
    clioMatterId: latestMatter?.clio_matter_id ?? null,
    shopifyOrderId: latestMatter?.shopify_order_id ?? null,
    lastActivityAt,
    intakeStatus,
    missingDocs,
  };
}

/* ── Genie conversations (read) ─────────────────────────────────── */

/**
 * Conversation list for the admin side, with the client's name resolved.
 *
 * The Personal Genie writes these from the browser, so they are real rows, not
 * a stand-in. The most recent message is denormalised onto each conversation so
 * the list can be rendered without N+1 reads.
 */
export interface AdminConversationRow {
  id: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  matterId: string | null;
  /** `service_name` else `matter_type`, when a matter is linked. */
  service: string | null;
  title: string | null;
  status: string;
  language: string;
  createdAt: string;
  updatedAt: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  messageCount: number;
  /** Why the conversation was escalated; null until the function marks it. */
  escalationReason: string | null;
}

const CALLBACK_TITLE = 'Callback request';

export async function loadAdminConversations(
  opts: { onlyCallbacks?: boolean; onlyEscalated?: boolean } = {}
): Promise<{ rows: AdminConversationRow[]; error: string | null }> {
  let query = supabase
    .from('genie_conversations')
    .select(
      'id, client_id, matter_id, title, status, language, created_at, updated_at, escalation_reason, ' +
        'clients(user_id, email, display_name, first_name, last_name), ' +
        'matters(service_name, matter_type)'
    )
    .order('updated_at', { ascending: false });

  if (opts.onlyCallbacks) query = query.eq('title', CALLBACK_TITLE).eq('status', 'open');
  if (opts.onlyEscalated) query = query.eq('status', 'escalated');

  const { data, error } = await query;
  if (error) {
    return { rows: [], error: messageOf(error, 'Could not load conversations.') };
  }

  type Raw = {
    id: string;
    client_id: string;
    matter_id: string | null;
    title: string | null;
    status: string;
    language: string;
    created_at: string;
    updated_at: string;
    escalation_reason: string | null;
    clients: AdminClientRowRaw | null;
    matters: { service_name: string | null; matter_type: string } | null;
  };

  const convs = (data as unknown as Raw[]) ?? [];
  if (convs.length === 0) return { rows: [], error: null };

  const { data: msgs } = await supabase
    .from('genie_messages')
    .select('conversation_id, content, created_at')
    .in(
      'conversation_id',
      convs.map((c) => c.id)
    )
    .order('created_at', { ascending: true });

  const byConv = new Map<string, { content: string; created_at: string }[]>();
  for (const m of (msgs as { conversation_id: string; content: string; created_at: string }[]) ?? []) {
    const bucket = byConv.get(m.conversation_id);
    if (bucket) bucket.push({ content: m.content, created_at: m.created_at });
    else byConv.set(m.conversation_id, [{ content: m.content, created_at: m.created_at }]);
  }

  const rows = convs.map((c) => {
    const thread = byConv.get(c.id) ?? [];
    const last = thread[thread.length - 1] ?? null;
    const client = c.clients;
    return {
      id: c.id,
      clientId: c.client_id,
      clientName: client ? displayNameOf(client) : '—',
      clientEmail: client?.email ?? '—',
      matterId: c.matter_id,
      service: c.matters ? (c.matters.service_name ?? c.matters.matter_type) : null,
      title: c.title,
      status: c.status,
      language: c.language,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
      lastMessage: last?.content ?? null,
      lastMessageAt: last?.created_at ?? null,
      messageCount: thread.length,
      escalationReason: c.escalation_reason ?? null,
    };
  });

  return { rows, error: null };
}

export async function fetchAdminMessages(
  conversationId: string
): Promise<{ role: string; content: string; created_at: string }[]> {
  const { data, error } = await supabase
    .from('genie_messages')
    .select('role, content, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  if (error || !data) return [];
  return (data as { role: string; content: string; created_at: string }[]) ?? [];
}

/** Send a client-visible Care Team reply. Authorization is rechecked inside
 * `send_genie_admin_message`; no elevated credential is present in the UI. */
export async function sendAdminGenieMessage(
  conversationId: string,
  content: string
): Promise<{ role: string; content: string; created_at: string } | null> {
  const text = content.trim();
  if (!text || text.length > 10000) return null;
  const { data, error } = await supabase.rpc('send_genie_admin_message', {
    p_conversation_id: conversationId,
    p_content: text,
  });
  if (error || !data || typeof data !== 'object') return null;
  const row = data as { role?: unknown; content?: unknown; created_at?: unknown };
  if (
    typeof row.role !== 'string' ||
    typeof row.content !== 'string' ||
    typeof row.created_at !== 'string'
  ) return null;
  return { role: row.role, content: row.content, created_at: row.created_at };
}

/**
 * Close an open or escalated Genie conversation.
 *
 * Uses the admin's own session client and the column-level
 * `GRANT UPDATE (status, updated_at)` from the parity migration — never the
 * service-role key. RLS (`conversations_admin_update`, is_admin AND aal2)
 * rejects non-admin callers by returning ZERO rows with no error, so a missing
 * row in the response is reported as failure, not silence.
 */
export async function closeGenieConversation(conversationId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('genie_conversations')
    .update({ status: 'closed' })
    .eq('id', conversationId)
    .in('status', ['open', 'escalated'])
    .select('id');
  if (error) return false;
  return Array.isArray(data) && data.length > 0;
}



/**
 * Record that staff have reached a stage.
 *
 * Delegates to the `record_journey_stage` Postgres function so the matter
 * update and the stage row are written in ONE transaction. The previous shape
 * — `matters.update()` then `journey_stages.insert()` — could leave a matter
 * stamped with `intake_url` / `intake_submitted_at` and no matching stage row
 * whenever the second call failed, and the client timeline derives purely from
 * stage rows, so the client would have seen nothing happen.
 *
 * The function is SECURITY INVOKER, so RLS and the column-level grants still
 * decide what this call is allowed to touch:
 *   • it re-checks `is_staff_mfa()` (staff role AND aal2)
 *   • it validates the stage against the nine names
 *   • it validates the URL for Genie Discovery
 *   • it sets `intake_submitted_at` only when currently NULL, so a
 *     re-record does not move the timestamp of the real submission
 *
 * `staffUid` is deliberately NOT sent: `updated_by` is stamped from the JWT by
 * the `journey_stages_set_updated_by` trigger, so it cannot be spoofed.
 *
 * Re-recording a stage still appends another row. The log records passage, and
 * re-recording is a legitimate staff correction.
 */
export async function recordStage(params: {
  matterId: string;
  stage: StageName;
  /** Saved to `matters.intake_url` before the stage row is appended. */
  questionnaireUrl?: string;
}): Promise<ActionResult> {
  let intakeUrl: string | null = null;

  if (params.stage === 'Genie Discovery') {
    const checked = validateIntakeUrl(params.questionnaireUrl);
    if (!checked.ok) {
      return { ok: false, error: checked.message ?? 'That intake or meeting link is not valid.' };
    }
    intakeUrl = checked.value;
  }

  const { data, error } = await supabase.rpc('record_journey_stage', {
    p_matter_id: params.matterId,
    p_stage: params.stage,
    p_details: { recorded_from: 'admin_workbench' },
    p_intake_url: intakeUrl,
  });

  if (error) {
    return { ok: false, error: messageOf(error, `Could not record ${params.stage}.`) };
  }

  const result = data as { ok?: boolean; error?: string } | null;
  if (result?.ok !== true) {
    return {
      ok: false,
      error: result?.error ?? `Could not record ${params.stage}.`,
    };
  }

  return { ok: true };
}

/**
 * Retract a sent questionnaire link.
 *
 * Goes through `clear_intake_url` rather than `matters.update({ intake_url:
 * null })` so the `is_staff_mfa()` re-check still applies, and so the RPC's
 * idempotency rule ("already clear is success") is what staff get when they
 * double-click.
 *
 * It appends NO journey_stages row. That was the previous behaviour, via
 * `record_journey_stage(..., p_clear_intake_url := true)`, and it was wrong for
 * this action: clearing a link was appending a fresh `Genie Discovery` row that
 * looked like a send, so the log gained a stage entry for an operation the spec
 * says must not change journey history. The stage log now records only the
 * first send (and staff's own `Genie Received`, which retires the link as a
 * side effect of its own stage). `intake_submitted_at` is left alone — a
 * retraction is not a submission.
 */
export async function clearIntakeLink(params: {
  matterId: string;
}): Promise<ActionResult> {
  const { data, error } = await supabase.rpc('clear_intake_url', {
    p_matter_id: params.matterId,
  });

  if (error) {
    return { ok: false, error: messageOf(error, 'Could not remove the intake or meeting link.') };
  }

  const result = data as { ok?: boolean; error?: string } | null;
  if (result?.ok !== true) {
    return {
      ok: false,
      error: result?.error ?? 'Could not remove the intake or meeting link.',
    };
  }

  return { ok: true };
}

/**
 * Whether a given stage row was a retraction rather than a send.
 *
 * The RPC sets this automatically when Genie Received is recorded, so a
 * questionnaire that was answered shows as withdrawn rather than resent.
 *
 * Note this is history, not current state: a retraction row can sit in the log
 * while `matters.intake_url` holds a newer, corrected link. `matter.intake_url`
 * is the answer to "is there a link out right now".
 */
export function wasIntakeLinkCleared(row: JourneyStageRow | null | undefined): boolean {
  return row?.details?.intake_url_cleared === true;
}

/**
 * Replace a questionnaire link that has already been sent.
 *
 * Calls `correct_intake_url`, which writes only `matters.intake_url`. It
 * deliberately does NOT append a journey_stages row: the stage log records when
 * the link was first sent, and a correction is visible in the matter's
 * `updated_at`. Only `recordStage('Genie Discovery')` may create that stage.
 */
export async function correctIntakeLink(params: {
  matterId: string;
  questionnaireUrl: string;
}): Promise<ActionResult> {
  const checked = validateIntakeUrl(params.questionnaireUrl);
  if (!checked.ok) {
    return { ok: false, error: checked.message ?? 'That intake or meeting link is not valid.' };
  }

  const { data, error } = await supabase.rpc('correct_intake_url', {
    p_matter_id: params.matterId,
    p_intake_url: checked.value,
  });

  if (error) {
    return { ok: false, error: messageOf(error, 'Could not update the intake or meeting link.') };
  }

  const result = data as { ok?: boolean; error?: string } | null;
  if (result?.ok !== true) {
    return {
      ok: false,
      error: result?.error ?? 'Could not update the intake or meeting link.',
    };
  }

  return { ok: true };
}

/**
 * Edit `matter_type` in place.
 *
 * A bare column update rather than a bespoke RPC: `matter_type` is granted to
 * `authenticated` and `matters_staff_update` already requires `is_staff_mfa()`
 * for both USING and WITH CHECK, so the existing policies are the whole
 * authorisation story and a wrapper would only add a second path to audit.
 */
export async function updateMatterType(params: {
  matterId: string;
  matterType: string;
}): Promise<ActionResult> {
  const matterType = params.matterType.trim();
  if (!matterType) {
    return { ok: false, error: 'Enter a matter type.' };
  }

  const { error } = await supabase
    .from('matters')
    .update({ matter_type: matterType })
    .eq('id', params.matterId);

  if (error) return { ok: false, error: messageOf(error, 'Could not save the matter type.') };
  return { ok: true };
}

/* ── Step 4 follow-up items ───────────────────────────────────── */

export async function addMissingItem(params: {
  matterId: string;
  item: string;
}): Promise<ActionResult> {
  const item = params.item.trim();
  if (!item) return { ok: false, error: 'Describe what the client still needs to send.' };
  const { error } = await supabase.from('missing_information').insert({
    matter_id: params.matterId,
    item,
    status: 'pending',
  });
  if (error) return { ok: false, error: messageOf(error, 'Could not add that request.') };
  return { ok: true };
}

export async function resolveMissingItem(id: string): Promise<ActionResult> {
  const { error } = await supabase
    .from('missing_information')
    .update({ status: 'received', received_at: new Date().toISOString() })
    .eq('id', id);
  if (error) return { ok: false, error: messageOf(error, 'Could not mark that as received.') };
  return { ok: true };
}

export async function removeMissingItem(id: string): Promise<ActionResult> {
  const { error } = await supabase.from('missing_information').delete().eq('id', id);
  if (error) return { ok: false, error: messageOf(error, 'Could not remove that request.') };
  return { ok: true };
}

export async function reopenMissingItem(id: string, note?: string): Promise<ActionResult> {
  const updateData: Record<string, unknown> = {
    status: 'pending',
  };
  if (note !== undefined) {
    updateData.notes = note;
  }
  const { error } = await supabase
    .from('missing_information')
    .update(updateData)
    .eq('id', id);
  if (error) return { ok: false, error: messageOf(error, 'Could not request updated info.') };
  return { ok: true };
}
