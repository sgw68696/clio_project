import { supabase } from './supabase';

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
