import { supabase } from '@/lib/supabase';

export interface CalendlyTranscriptSummary {
  id: string;
  booking_id: string | null;
  matter_id: string | null;
  calendly_event_uri: string;
  event_name: string | null;
  starts_at: string | null;
  match_status: 'matched' | 'needs_review';
}

export interface CalendlyTranscript extends CalendlyTranscriptSummary {
  transcript: string;
}

export async function fetchAdminCalendlyTranscriptSummaries(): Promise<CalendlyTranscriptSummary[]> {
  const { data, error } = await supabase
    .from('calendly_meeting_transcripts')
    .select('id, booking_id, matter_id, calendly_event_uri, event_name, starts_at, match_status')
    .order('starts_at', { ascending: false, nullsFirst: false })
    .limit(300);

  if (error) throw error;
  return (data ?? []) as CalendlyTranscriptSummary[];
}

export async function fetchAdminCalendlyTranscript(id: string): Promise<CalendlyTranscript> {
  const { data, error } = await supabase
    .from('calendly_meeting_transcripts')
    .select('id, booking_id, matter_id, calendly_event_uri, event_name, starts_at, match_status, transcript')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('Transcript not found');
  return data as CalendlyTranscript;
}

export async function resolveAdminCalendlyTranscript(
  transcriptId: string,
  bookingId: string,
): Promise<void> {
  const { error } = await supabase.rpc('resolve_calendly_meeting_transcript', {
    p_transcript_id: transcriptId,
    p_booking_id: bookingId,
  });

  if (error) throw error;
}
