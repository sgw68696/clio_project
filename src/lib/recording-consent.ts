import { supabase } from '@/lib/supabase';

export const RECORDING_CONSENT_NOTICE_VERSION = 'recording-consent-v1';

export interface RecordingConsentRow {
  id: string;
  client_id: string;
  matter_id: string;
  notice_version: string;
  consented: boolean;
  recorded_at: string;
}

export async function fetchRecordingConsent(
  clientId: string,
  matterId: string,
): Promise<RecordingConsentRow | null> {
  const { data, error } = await supabase
    .from('meeting_recording_consents')
    .select('id, client_id, matter_id, notice_version, consented, recorded_at')
    .eq('client_id', clientId)
    .eq('matter_id', matterId)
    .eq('notice_version', RECORDING_CONSENT_NOTICE_VERSION)
    .maybeSingle();

  if (error) throw error;
  return (data as RecordingConsentRow | null) ?? null;
}

export async function submitRecordingConsent(
  matterId: string,
  consented: boolean,
): Promise<void> {
  const { error } = await supabase.rpc('submit_meeting_recording_consent', {
    p_matter_id: matterId,
    p_consented: consented,
    p_notice_version: RECORDING_CONSENT_NOTICE_VERSION,
  });

  if (error) throw error;
}
