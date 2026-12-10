import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { FileText, Loader2, Upload } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { supabase } from '@/lib/supabase';
import {
  fetchCaseIntakeTranscripts,
  uploadCaseIntakeTranscript,
  type CaseIntakeTranscript,
} from '@/lib/case-intake-transcripts';
import { fetchCaseAssignments } from '@/lib/case-ops-actions';

function dateLabel(value: string | null): string {
  if (!value) return 'Date not provided';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date not provided' : date.toLocaleString();
}

export default function IntakeTranscripts({ matterId }: { matterId: string }) {
  const { user } = useAuth();
  const { isOwner, isOpsManager } = usePermissions();
  const [transcripts, setTranscripts] = useState<CaseIntakeTranscript[]>([]);
  const [canUpload, setCanUpload] = useState(false);
  const [consentStatus, setConsentStatus] = useState<'loading' | 'confirmed' | 'missing' | 'declined'>('loading');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [meetingLabel, setMeetingLabel] = useState('Intake call 1');
  const [meetingAt, setMeetingAt] = useState('');
  const [language, setLanguage] = useState<CaseIntakeTranscript['language']>('unknown');
  const [file, setFile] = useState<File | null>(null);
  const [recordingConsentConfirmed, setRecordingConsentConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rows, assignments, consentResult] = await Promise.all([
        fetchCaseIntakeTranscripts(matterId),
        fetchCaseAssignments(matterId),
        supabase.from('meeting_recording_consents').select('consented,recorded_at').eq('matter_id', matterId).order('recorded_at', { ascending: false }).limit(1),
      ]);
      if (consentResult.error) throw consentResult.error;
      setTranscripts(rows);
      const latestConsent = consentResult.data?.[0];
      setConsentStatus(latestConsent?.consented ? 'confirmed' : latestConsent ? 'declined' : 'missing');
      const assigned = assignments.some((row) =>
        row.is_active && row.user_id === user?.id && ['intake_agent', 'approver'].includes(row.role),
      );
      setCanUpload(isOwner || isOpsManager || assigned);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load case transcripts.');
    } finally {
      setLoading(false);
    }
  }, [isOpsManager, isOwner, matterId, user?.id]);

  useEffect(() => { void refresh(); }, [refresh]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      setError('Choose the transcript .txt file first.');
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await uploadCaseIntakeTranscript({
        matterId,
        file,
        meetingLabel,
        meetingAt: meetingAt ? new Date(meetingAt).toISOString() : null,
        language,
        recordingConsentConfirmed,
      });
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      setMeetingLabel(`Intake call ${transcripts.length + 2}`);
      setMeetingAt('');
      setLanguage('unknown');
      setRecordingConsentConfirmed(false);
      setNotice('Transcript saved to this case.');
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the transcript.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div>
        <h2 className="text-sm font-black text-gray-950">Client story &amp; intake transcripts</h2>
        <p className="mt-1 text-xs text-gray-500">Upload a plain-text transcript for each intake call. The text is saved to this case; audio is not uploaded or stored here.</p>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}

      {consentStatus !== 'confirmed' && !loading && (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {consentStatus === 'declined'
            ? 'The latest client recording-consent response is no. Do not upload a transcript from a recording.'
            : 'No client recording consent is recorded for this case. Obtain and record consent before uploading a transcript from a recording.'}
        </p>
      )}

      {canUpload && consentStatus === 'confirmed' && (
        <form onSubmit={(event) => void submit(event)} className="grid gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">
            Meeting label
            <input value={meetingLabel} onChange={(event) => setMeetingLabel(event.target.value)} maxLength={120} required placeholder="Intake call 1 / Follow-up call" className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-normal text-gray-900" />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">
            Meeting date (optional)
            <input type="datetime-local" value={meetingAt} onChange={(event) => setMeetingAt(event.target.value)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-normal text-gray-900" />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">
            Transcript language
            <select value={language} onChange={(event) => setLanguage(event.target.value as CaseIntakeTranscript['language'])} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-normal text-gray-900">
              <option value="unknown">Not specified</option>
              <option value="en">English</option>
              <option value="es">Spanish</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">
            Transcript file (.txt, up to 2 MB)
            <input ref={fileInput} type="file" accept=".txt,text/plain" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-normal text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-gray-100 file:px-2 file:py-1" />
          </label>
          <label className="flex items-start gap-2 text-xs leading-relaxed text-gray-600 sm:col-span-2">
            <input type="checkbox" checked={recordingConsentConfirmed} onChange={(event) => setRecordingConsentConfirmed(event.target.checked)} className="mt-0.5" />
            I confirm the client gave consent before this conversation was recorded and transcribed.
          </label>
          <button type="submit" disabled={saving || !file || !meetingLabel.trim() || !recordingConsentConfirmed} className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2 sm:justify-self-start">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {saving ? 'Saving transcript…' : 'Upload transcript to case'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-3 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading transcripts…</div>
      ) : transcripts.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-200 px-3 py-5 text-center text-sm text-gray-500">No intake transcripts are attached to this case yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {transcripts.map((transcript) => (
            <details key={transcript.id} className="rounded-lg border border-gray-200">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-bold text-gray-800 hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
                <FileText className="h-4 w-4 flex-shrink-0 text-[#0086a0]" />
                <span className="min-w-0 flex-1 truncate">{transcript.meeting_label}</span>
                <span className="text-xs font-normal text-gray-500">{dateLabel(transcript.meeting_at)} · {transcript.language.toUpperCase()}</span>
              </summary>
              <div className="border-t border-gray-100 px-3 py-3">
                <p className="mb-2 text-xs text-gray-500">{transcript.source_file_name} · uploaded {dateLabel(transcript.created_at)} · recording consent confirmed</p>
                <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-3 text-sm leading-6 text-gray-800">{transcript.transcript_text}</pre>
              </div>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
