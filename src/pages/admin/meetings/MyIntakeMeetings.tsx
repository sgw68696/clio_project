import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { activeDepartmentRoles } from '@/lib/staff-routes';
import {
  fetchMyAssignedCalendlyBookings,
  hasCalendlyBookingEnded,
  type CalendlyBooking,
} from '@/lib/calendly-bookings';
import CompleteMeetingButton from './CompleteMeetingButton';

function formatDate(value: string | null): string {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}

function bookingStatus(booking: CalendlyBooking): string {
  if (booking.status === 'canceled') return 'Canceled';
  if (booking.status === 'completed') return 'Completed';
  const now = Date.now();
  const startsAt = booking.starts_at ? new Date(booking.starts_at).getTime() : Number.NaN;
  const endsAt = booking.ends_at
    ? new Date(booking.ends_at).getTime()
    : startsAt;
  if (Number.isFinite(startsAt) && startsAt <= now && Number.isFinite(endsAt) && endsAt >= now) {
    return 'Ongoing';
  }
  return hasCalendlyBookingEnded(booking, now) ? 'Past' : 'Scheduled';
}

export default function MyIntakeMeetings() {
  const { user } = useAuth();
  const { profile } = usePermissions();
  const meetingRoleKey = activeDepartmentRoles(profile)
    .filter((role): role is 'intake_agent' | 'approver' => role === 'intake_agent' || role === 'approver')
    .join(',');
  const [meetings, setMeetings] = useState<CalendlyBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user?.id) {
      setMeetings([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setMeetings(await fetchMyAssignedCalendlyBookings(
        user.id,
        meetingRoleKey ? meetingRoleKey.split(',') as Array<'intake_agent' | 'approver'> : [],
      ));
    } catch {
      setError('Could not load meetings for your assigned Intake cases. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, meetingRoleKey]);

  useEffect(() => { void refresh(); }, [refresh]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-gray-900">My meetings</h1>
          <p className="mt-1 text-xs text-gray-500">Bookings for cases currently assigned to you. Only your assigned case meetings are shown.</p>
        </div>
        <button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Refresh
        </button>
      </header>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {loading ? (
          <div className="px-5 py-12 text-center text-sm text-gray-500"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Loading assigned meetings…</div>
        ) : meetings.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-gray-500"><CalendarDays className="mx-auto mb-2 h-7 w-7 text-gray-300" />No meetings are linked to your assigned Intake cases yet.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {meetings.map((meeting) => (
              <article key={meeting.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-gray-900">{meeting.invitee_name || 'Unknown invitee'}</h2>
                  <p className="mt-0.5 truncate text-xs text-gray-500">{meeting.invitee_email || 'Email unavailable'}</p>
                  <p className="mt-1 text-xs font-semibold text-gray-700">{meeting.event_name} · {formatDate(meeting.starts_at)}</p>
                  {meeting.invitee_phone && <p className="mt-1 text-xs text-gray-600">Client phone: <a className="font-semibold text-cyan-800 hover:underline" href={`tel:${meeting.invitee_phone}`}>{meeting.invitee_phone}</a></p>}
                  {meeting.meeting_location_details && <p className="mt-1 text-xs text-gray-500">{meeting.meeting_location_details}</p>}
                  <p className="mt-1 font-mono text-[11px] text-gray-400">Case {meeting.matter_id?.slice(0, 8).toUpperCase() ?? 'unlinked'}</p>
                  {meeting.cancellation_reason && <p className="mt-1 text-xs text-gray-500">Cancellation reason: {meeting.cancellation_reason}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${bookingStatus(meeting) === 'Scheduled' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>{bookingStatus(meeting)}</span>
                  <CompleteMeetingButton
                    booking={meeting}
                    onCompleted={(bookingId) => {
                      setMeetings((current) => current.map((item) =>
                        item.id === bookingId ? { ...item, status: 'completed' } : item,
                      ));
                    }}
                  />
                  {meeting.matter_id && <Link to={`/admin/journey/${encodeURIComponent(meeting.matter_id)}`} className="inline-flex items-center gap-1 rounded-lg border border-cyan-100 px-2.5 py-1.5 text-xs font-bold text-cyan-800 hover:bg-cyan-50">Open case <ExternalLink className="h-3.5 w-3.5" /></Link>}
                  {meeting.meeting_join_url && <a href={meeting.meeting_join_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-emerald-100 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50">Join meeting <ExternalLink className="h-3.5 w-3.5" /></a>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
