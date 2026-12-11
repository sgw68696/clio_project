import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, ExternalLink, FileText, Loader2, RefreshCw, X, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  fetchAdminCalendlyBookings,
  type CalendlyBooking,
} from '@/lib/calendly-bookings';
import CompleteMeetingButton from './CompleteMeetingButton';
import { supabase } from '@/lib/supabase';
import {
  fetchAdminCalendlyTranscript,
  fetchAdminCalendlyTranscriptSummaries,
  resolveAdminCalendlyTranscript,
  type CalendlyTranscript,
  type CalendlyTranscriptSummary,
} from '@/lib/calendly-transcripts';
import { useAdminData } from '../context/AdminDataContext';

function formatDate(value: string | null): string {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}

function meetingHasStarted(value: string | null): boolean {
  if (!value) return false;
  const startsAt = new Date(value).getTime();
  return Number.isFinite(startsAt) && startsAt <= Date.now();
}

interface CancellationResponse {
  error?: string;
  status?: number;
  detail?: string | null;
  ok?: boolean;
  local_sync_pending?: boolean;
}

async function readInvokeBody(error: unknown): Promise<CancellationResponse | null> {
  const context = (error as { context?: Response } | null)?.context;
  if (!context || typeof context.json !== 'function') return null;
  try {
    return await context.json() as CancellationResponse;
  } catch {
    return null;
  }
}

function cancellationErrorMessage(
  code?: string,
  status?: number,
  detail?: string | null,
): string {
  const appendDetail = (message: string) => detail ? `${message} (${detail})` : message;
  switch (code) {
    case 'calendly_token_not_configured':
      return 'The Calendly personal access token is not configured in Supabase.';
    case 'calendly_token_rejected':
      return 'Calendly rejected the personal access token. Replace the Supabase secret with a valid token.';
    case 'calendly_forbidden':
      return appendDetail('Calendly denied the cancellation. Check the Calendly explanation below and confirm the token owner can cancel this event.');
    case 'calendly_event_not_found':
      return appendDetail('Calendly could not find this event. It may have been deleted or belong to another account.');
    case 'calendly_request_rejected':
      return appendDetail('Calendly rejected the cancellation request. The event may already be canceled.');
    case 'calendly_unreachable':
      return 'Could not reach Calendly to cancel this meeting. Please try again.';
    case 'event_in_past':
      return 'This meeting has already started, so it can no longer be canceled in Calendly.';
    case 'booking_not_active':
      return 'This booking is no longer active. Refreshing the list.';
    case 'booking_not_found':
      return 'This booking could not be found. Refresh the list and try again.';
    case 'booking_lookup_failed':
      return 'The booking could not be loaded for cancellation. Please try again.';
    case 'invalid_event_reference':
      return 'The stored Calendly event reference is invalid for this booking.';
    default:
      return appendDetail(`Could not cancel this meeting in Calendly. Please try again.${status ? ` (HTTP ${status})` : ''}`);
  }
}

export default function AdminMeetings() {
  const { journey } = useAdminData();
  const [meetings, setMeetings] = useState<CalendlyBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tokenConfigured, setTokenConfigured] = useState<boolean | null>(null);
  const [cancelingId, setCancelingId] = useState<string | null>(null);
  const [transcriptSummaries, setTranscriptSummaries] = useState<CalendlyTranscriptSummary[]>([]);
  const [activeTranscript, setActiveTranscript] = useState<CalendlyTranscript | null>(null);
  const [loadingTranscriptId, setLoadingTranscriptId] = useState<string | null>(null);
  const [resolvingTranscriptId, setResolvingTranscriptId] = useState<string | null>(null);
  const [transcriptError, setTranscriptError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const loadMeetings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setMeetings(await fetchAdminCalendlyBookings());
    } catch {
      setError('Could not load scheduled meetings. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTranscripts = useCallback(async () => {
    try {
      setTranscriptSummaries(await fetchAdminCalendlyTranscriptSummaries());
    } catch {
      setTranscriptSummaries([]);
    }
  }, []);

  const openTranscript = async (transcriptId: string) => {
    setLoadingTranscriptId(transcriptId);
    setTranscriptError(null);
    try {
      setActiveTranscript(await fetchAdminCalendlyTranscript(transcriptId));
    } catch {
      setTranscriptError('Could not load this transcript. Refresh the page and try again.');
    } finally {
      setLoadingTranscriptId(null);
    }
  };

  const resolveTranscript = async (transcriptId: string, bookingId: string) => {
    setResolvingTranscriptId(transcriptId);
    setError(null);
    try {
      await resolveAdminCalendlyTranscript(transcriptId, bookingId);
      setNotice('Transcript matched to the selected client booking.');
      await loadTranscripts();
    } catch {
      setError('Could not match this transcript. Confirm the selected booking belongs to the same Calendly event.');
    } finally {
      setResolvingTranscriptId(null);
    }
  };

  const loadTokenStatus = useCallback(async () => {
    const { data, error: invokeError } = await supabase.functions.invoke('calendly-admin', {
      body: { action: 'status' },
    });
    if (invokeError || data?.error) {
      setTokenConfigured(null);
      return;
    }
    setTokenConfigured(data.calendlyTokenConfigured === true);
  }, []);

  useEffect(() => {
    void loadMeetings();
    void loadTranscripts();
    void loadTokenStatus();
  }, [loadMeetings, loadTokenStatus, loadTranscripts]);

  const transcriptsByBookingId = new Map(
    transcriptSummaries
      .filter((item) => item.match_status === 'matched' && item.booking_id)
      .map((item) => [item.booking_id as string, item]),
  );
  const reviewTranscripts = transcriptSummaries.filter((item) => item.match_status === 'needs_review');

  const cancelMeeting = async (meeting: CalendlyBooking) => {
    const reason = window.prompt(
      `Cancel the meeting with ${meeting.invitee_name || meeting.invitee_email || 'this client'}? Add a cancellation reason:`,
    );
    if (reason === null) return;
    if (reason.length > 500) {
      setError('Cancellation reason must be 500 characters or fewer.');
      return;
    }

    setCancelingId(meeting.id);
    setError(null);
    setNotice(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('calendly-admin', {
        body: { action: 'cancel', bookingId: meeting.id, reason: reason.trim() },
      });
      const body = invokeError ? await readInvokeBody(invokeError) : data as CancellationResponse | null;

      if (body?.ok === true) {
        if (body.local_sync_pending) {
          setNotice('Canceled in Calendly, but the local booking did not update. Refresh and check this booking.');
        }
        await loadMeetings();
        return;
      }

      const status = body?.status ?? (invokeError as { context?: Response } | null)?.context?.status;
      setError(cancellationErrorMessage(body?.error, status, body?.detail));
      if (body?.error === 'booking_not_active') await loadMeetings();
    } catch {
      setError('Could not reach the cancellation service. Please try again.');
    } finally {
      setCancelingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-gray-900">Scheduled Meetings</h1>
          <p className="text-xs text-gray-500">
            Client bookings synchronized from Calendly. Canceling here also cancels it in Calendly.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void loadMeetings();
            void loadTranscripts();
            void loadTokenStatus();
          }}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {tokenConfigured === false && (
        <div className="rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Calendly cancellation is not configured. Add the personal access token as the
          <code className="mx-1 font-bold">CALENDLY_PERSONAL_ACCESS_TOKEN</code>
          Supabase Edge Function secret.
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {notice}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {loading ? (
          <div className="px-5 py-12 text-center text-sm text-gray-400">
            <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
            Loading meetings...
          </div>
        ) : !error && meetings.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-gray-400">
            <CalendarDays className="mx-auto mb-2 h-7 w-7" />
            No Calendly meetings received yet.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {meetings.map((meeting) => {
              const startsAt = meeting.starts_at ? new Date(meeting.starts_at).getTime() : Number.NaN;
              const endsAt = meeting.ends_at ? new Date(meeting.ends_at).getTime() : startsAt;
              const isOngoing = meeting.status === 'scheduled' && Number.isFinite(startsAt) && startsAt <= now && Number.isFinite(endsAt) && endsAt >= now;
              const isPast = meeting.status === 'completed' ||
                (meeting.status === 'scheduled' && meetingHasStarted(meeting.ends_at ?? meeting.starts_at) && !isOngoing);
              const relatedMatter = meeting.matter_id
                ? journey.data?.matters.find((matter) => matter.id === meeting.matter_id)
                : journey.data?.matters.find((matter) => matter.clients?.user_id === meeting.client_id);
              const journeyHref = relatedMatter
                ? `/admin/journey/${encodeURIComponent(relatedMatter.id)}`
                : meeting.client_id
                  ? `/admin/clients/${encodeURIComponent(meeting.client_id)}`
                  : null;
              return (
              <article
                key={meeting.id}
                className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-gray-900">
                    {meeting.invitee_name || 'Unknown invitee'}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-gray-500">
                    {meeting.invitee_email || 'Email unavailable'}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-gray-700">
                    {meeting.event_name} · {formatDate(meeting.starts_at)}
                  </p>
                  {meeting.invitee_phone && (
                    <p className="mt-1 text-xs text-gray-600">
                      Client phone: <a className="font-semibold text-cyan-800 hover:underline" href={`tel:${meeting.invitee_phone}`}>{meeting.invitee_phone}</a>
                    </p>
                  )}
                  {meeting.meeting_location_details && (
                    <p className="mt-1 text-xs text-gray-500">{meeting.meeting_location_details}</p>
                  )}
                  {meeting.cancellation_reason && (
                    <p className="mt-1 text-xs text-gray-500">
                      Cancellation reason: {meeting.cancellation_reason}
                    </p>
                  )}
                </div>
                <span
                  className={`self-start rounded-full px-2.5 py-1 text-xs font-bold ${
                    isOngoing
                      ? 'bg-blue-50 text-blue-700'
                      : meeting.status === 'scheduled' && !isPast
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {isOngoing
                    ? 'Ongoing'
                    : meeting.status === 'completed'
                    ? 'Completed'
                    : isPast
                    ? 'Past'
                    : meeting.status === 'scheduled'
                    ? 'Scheduled'
                    : 'Canceled'}
                </span>
                {meeting.meeting_join_url && (
                  <a href={meeting.meeting_join_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 self-start rounded-lg border border-emerald-100 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50">
                    Join meeting <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {journeyHref && (
                  <Link
                    to={journeyHref}
                    className="inline-flex items-center gap-1 self-start rounded-lg border border-cyan-100 px-2.5 py-1.5 text-xs font-bold text-cyan-800 hover:bg-cyan-50"
                  >
                    Open client journey details <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
                {transcriptsByBookingId.get(meeting.id) && (
                  <button
                    type="button"
                    onClick={() => void openTranscript(transcriptsByBookingId.get(meeting.id)!.id)}
                    disabled={loadingTranscriptId !== null}
                    className="inline-flex items-center gap-1 self-start rounded-lg border border-cyan-100 px-2.5 py-1.5 text-xs font-bold text-cyan-800 hover:bg-cyan-50 disabled:opacity-50"
                  >
                    {loadingTranscriptId === transcriptsByBookingId.get(meeting.id)!.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" />
                    )}
                    View transcript
                  </button>
                )}
                {meeting.status === 'scheduled' && !isPast && !isOngoing && (
                  <button
                    type="button"
                    onClick={() => void cancelMeeting(meeting)}
                    disabled={cancelingId !== null}
                    className="inline-flex items-center gap-1 self-start rounded-lg border border-red-100 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    {cancelingId === meeting.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    Cancel
                  </button>
                )}
                <CompleteMeetingButton
                  booking={meeting}
                  onCompleted={(bookingId) => {
                    setMeetings((current) => current.map((item) =>
                      item.id === bookingId ? { ...item, status: 'completed' } : item,
                    ));
                  }}
                />
              </article>
              );
            })}
          </div>
        )}
      </section>

      {reviewTranscripts.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-amber-200 bg-amber-50">
          <div className="border-b border-amber-200 px-5 py-4">
            <h2 className="text-sm font-black text-amber-950">Transcripts needing case matching</h2>
            <p className="mt-1 text-xs text-amber-800">
              These transcripts could not be safely linked to one booking. Review and match them before using them for intake.
            </p>
          </div>
          <div className="divide-y divide-amber-200">
            {reviewTranscripts.map((item) => (
              <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="text-sm font-bold text-amber-950">{item.event_name || 'Calendly meeting'}</p>
                  <p className="mt-1 text-xs text-amber-800">{formatDate(item.starts_at)} · No case matched</p>
                </div>
                <button
                  type="button"
                  onClick={() => void openTranscript(item.id)}
                  disabled={loadingTranscriptId !== null}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                >
                  {loadingTranscriptId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
                  Review transcript
                </button>
                {meetings.some((meeting) => meeting.calendly_event_uri === item.calendly_event_uri && meeting.client_id && meeting.matter_id) && (
                  <label className="flex flex-col gap-1 text-xs font-semibold text-amber-950 sm:flex-row sm:items-center">
                    <span>Match to booking</span>
                    <select
                      defaultValue=""
                      disabled={resolvingTranscriptId !== null}
                      onChange={(event) => {
                        const bookingId = event.currentTarget.value;
                        if (bookingId) void resolveTranscript(item.id, bookingId);
                      }}
                      className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 disabled:opacity-50"
                    >
                      <option value="" disabled>Select the correct client</option>
                      {meetings
                        .filter((meeting) => meeting.calendly_event_uri === item.calendly_event_uri && meeting.client_id && meeting.matter_id)
                        .map((meeting) => (
                          <option key={meeting.id} value={meeting.id}>
                            {meeting.invitee_name || meeting.invitee_email || 'Client'} · {formatDate(meeting.starts_at)}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {transcriptError && (
        <div role="alert" className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {transcriptError}
        </div>
      )}

      {activeTranscript && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setActiveTranscript(null);
        }}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="meeting-transcript-title"
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4">
              <div>
                <h2 id="meeting-transcript-title" className="text-base font-black text-gray-900">
                  {activeTranscript.event_name || 'Meeting transcript'}
                </h2>
                <p className="mt-1 text-xs text-gray-500">{formatDate(activeTranscript.starts_at)}</p>
                {activeTranscript.match_status === 'needs_review' && (
                  <p className="mt-2 text-xs font-bold text-amber-700">This transcript is not linked to a client case.</p>
                )}
              </div>
              <button type="button" onClick={() => setActiveTranscript(null)} aria-label="Close transcript" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                <X className="h-4 w-4" />
              </button>
            </header>
            <pre className="overflow-auto whitespace-pre-wrap px-5 py-4 text-sm leading-6 text-gray-800">{activeTranscript.transcript}</pre>
          </section>
        </div>
      )}
    </div>
  );
}
