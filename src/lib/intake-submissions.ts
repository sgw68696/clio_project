import { supabase } from './supabase';

export type IntakeSubmissionStatus = 'in_progress' | 'submitted' | 'in_review' | 'completed';

export interface IntakeSubmissionRow {
  id: string;
  client_id: string;
  matter_id: string | null;
  form_code: string;
  status: IntakeSubmissionStatus;
  answers: Record<string, string>;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

// Admin list joins the owning client + matter for display. `matter_number` was
// dropped from `matters`, so the matter contributes only its editable type.
export interface IntakeSubmissionWithOwner extends IntakeSubmissionRow {
  clients?: { display_name: string | null; email: string | null } | null;
  matters?: { matter_type: string | null } | null;
}

/** The matter join used by both staff readers above. */
const MATTER_JOIN = '*, clients(display_name, email), matters(matter_type)';

const rowOrNull = <T>(data: unknown): T | null => (data ? (data as T) : null);

export async function fetchIntakeSubmission(
  clientId: string,
  formCode: string
): Promise<IntakeSubmissionRow | null> {
  const { data, error } = await supabase
    .from('intake_submissions')
    .select('*')
    .eq('client_id', clientId)
    .eq('form_code', formCode)
    .maybeSingle();
  if (error || !data) return null;
  return rowOrNull<IntakeSubmissionRow>(data);
}

export async function getOrCreateIntakeSubmission(
  clientId: string,
  matterId: string | null | undefined,
  formCode: string
): Promise<IntakeSubmissionRow | null> {
  const existing = await fetchIntakeSubmission(clientId, formCode);
  if (existing) return existing;

  const { data, error } = await supabase
    .from('intake_submissions')
    .insert({
      client_id: clientId,
      matter_id: matterId ?? null,
      form_code: formCode,
      status: 'in_progress',
      answers: {},
    })
    .select()
    .maybeSingle();
  if (error || !data) return null;
  return rowOrNull<IntakeSubmissionRow>(data);
}

export async function saveIntakeSubmission(
  clientId: string,
  matterId: string | null | undefined,
  formCode: string,
  answers: Record<string, string>,
  submitted: boolean
): Promise<boolean> {
  const { error } = await supabase
    .from('intake_submissions')
    .upsert(
      {
        client_id: clientId,
        matter_id: matterId ?? null,
        form_code: formCode,
        status: submitted ? 'submitted' : 'in_progress',
        answers,
        submitted_at: submitted ? new Date().toISOString() : null,
      },
      { onConflict: 'client_id,form_code' }
    );
  return !error;
}

// ── Admin / staff ────────────────────────────────────────────────

export async function fetchAllIntakeSubmissions(): Promise<IntakeSubmissionWithOwner[]> {
  const { data, error } = await supabase
    .from('intake_submissions')
    .select(MATTER_JOIN)
    .order('updated_at', { ascending: false });
  if (error || !data) return [];
  const rows = data as IntakeSubmissionWithOwner[];
  return rows.map((row) => {
    const plain: IntakeSubmissionRow = {
      id: row.id,
      client_id: row.client_id,
      matter_id: row.matter_id,
      form_code: row.form_code,
      status: row.status,
      answers: row.answers as Record<string, string>,
      submitted_at: row.submitted_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
    return { ...plain, clients: row.clients ?? null, matters: row.matters ?? null };
  });
}

export async function fetchIntakeSubmissionById(
  id: string
): Promise<IntakeSubmissionWithOwner | null> {
  const { data, error } = await supabase
    .from('intake_submissions')
    .select(MATTER_JOIN)
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as IntakeSubmissionWithOwner;
  const plain: IntakeSubmissionRow = {
    id: row.id,
    client_id: row.client_id,
    matter_id: row.matter_id,
    form_code: row.form_code,
    status: row.status,
    answers: row.answers as Record<string, string>,
    submitted_at: row.submitted_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
  return { ...plain, clients: row.clients ?? null, matters: row.matters ?? null };
}

export async function updateIntakeSubmissionStatus(
  id: string,
  status: IntakeSubmissionStatus
): Promise<boolean> {
  const { error } = await supabase.from('intake_submissions').update({ status }).eq('id', id);
  return !error;
}

/**
 * Tell the portal that the questionnaire was completed.
 *
 * The form is answered on Clio Draft, which this app cannot observe, so until
 * this existed the client's "I finished" signal only ever arrived as staff
 * inference. `mark_intake_submitted` writes `matters.intake_submitted_at` for
 * the caller's own matter and nothing else — no stage row, no link clearing.
 *
 * Returns the RPC's structured result rather than a bare boolean, because the
 * "already submitted" case is a success the UI should not present as an error.
 */
export async function markIntakeSubmitted(
  matterId: string
): Promise<{ ok: boolean; alreadySubmitted: boolean; error: string | null }> {
  const { data, error } = await supabase.rpc('mark_intake_submitted', {
    p_matter_id: matterId,
  });

  if (error) {
    return { ok: false, alreadySubmitted: false, error: error.message };
  }

  const result = (data as { ok?: boolean; already_submitted?: boolean; error?: string } | null) ?? null;
  if (result?.ok !== true) {
    return {
      ok: false,
      alreadySubmitted: false,
      error: result?.error ?? 'Could not record your submission.',
    };
  }

  return { ok: true, alreadySubmitted: result.already_submitted === true, error: null };
}