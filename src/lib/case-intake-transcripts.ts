import { supabase } from './supabase';

export const MAX_TRANSCRIPT_BYTES = 2 * 1024 * 1024;

export interface CaseIntakeTranscript {
  id: string;
  matter_id: string;
  meeting_label: string;
  meeting_at: string | null;
  language: 'en' | 'es' | 'unknown';
  source_file_name: string;
  transcript_text: string;
  recording_consent_confirmed: boolean;
  uploaded_by: string;
  created_at: string;
}

export function validateTranscriptFile(file: Pick<File, 'name' | 'size'>): string | null {
  if (!/\.txt$/i.test(file.name)) return 'Choose a .txt transcript file.';
  if (file.size < 1 || file.size > MAX_TRANSCRIPT_BYTES) return 'Transcript files must be between 1 byte and 2 MB.';
  return null;
}

function raise(error: { message?: string } | null, fallback: string): void {
  if (error) throw new Error(error.message || fallback);
}

export async function fetchCaseIntakeTranscripts(matterId: string): Promise<CaseIntakeTranscript[]> {
  const { data, error } = await supabase
    .from('case_intake_transcripts')
    .select('id,matter_id,meeting_label,meeting_at,language,source_file_name,transcript_text,recording_consent_confirmed,uploaded_by,created_at')
    .eq('matter_id', matterId)
    .order('meeting_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });
  raise(error, 'Could not load the case transcripts.');
  return (data ?? []) as CaseIntakeTranscript[];
}

export async function uploadCaseIntakeTranscript(input: {
  matterId: string;
  file: File;
  meetingLabel: string;
  meetingAt: string | null;
  language: CaseIntakeTranscript['language'];
  recordingConsentConfirmed: boolean;
}): Promise<void> {
  const invalid = validateTranscriptFile(input.file);
  if (invalid) throw new Error(invalid);
  const meetingLabel = input.meetingLabel.trim();
  if (!meetingLabel) throw new Error('Enter a meeting label, such as Intake call 1.');
  if (!input.recordingConsentConfirmed) throw new Error('Confirm that the client consented to recording before uploading this transcript.');

  const transcriptText = (await input.file.text()).replace(/^\uFEFF/, '').trim();
  if (!transcriptText) throw new Error('The selected text file is empty.');

  const { error } = await supabase.from('case_intake_transcripts').insert({
    matter_id: input.matterId,
    meeting_label: meetingLabel,
    meeting_at: input.meetingAt,
    language: input.language,
    source_file_name: input.file.name,
    transcript_text: transcriptText,
    recording_consent_confirmed: true,
  });
  raise(error, 'Could not save the transcript. Confirm you are assigned to this case.');
}
