import { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { InlineWidget, useCalendlyEventListener } from 'react-calendly';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useClientJourney } from '@/hooks/useClientJourney';
import {
  fetchClientCalendlyBookingState,
  addCalendlyMatterTracking,
  getCompletedCalendlyBookingForMatter,
  isValidCalendlyActionUrl,
  getCalendlySchedulingUrl,
  hasCalendlyBookingEnded,
  isValidCalendlySchedulingUrl,
  type CalendlyBooking,
} from '@/lib/calendly-bookings';
import { normalizeServiceTier } from '@/lib/service-tier';
import RecordingConsentNotice from './RecordingConsentNotice';

const SCHEDULING_URLS = {
  thirtyMinute:
    import.meta.env.VITE_CALENDLY_30_MIN_SCHEDULING_URL?.trim() ||
    'https://calendly.com/thelegaldocumentgenie-info/intake-meeting-clone-1',
  sixtyMinute:
    import.meta.env.VITE_CALENDLY_60_MIN_SCHEDULING_URL?.trim() ||
    'https://calendly.com/thelegaldocumentgenie-info/intake-meeting-clone',
  signature: import.meta.env.VITE_CALENDLY_SIGNATURE_SCHEDULING_URL?.trim() ?? '',
};

function CalendlyScheduler({
  url,
  matterId,
  clientName,
  clientEmail,
  onScheduled,
}: {
  url: string;
  matterId: string;
  clientName: string;
  clientEmail: string;
  onScheduled: () => void;
}) {
  useCalendlyEventListener({ onEventScheduled: onScheduled });

  return (
    <InlineWidget
      url={addCalendlyMatterTracking(url, matterId)}
      prefill={{ name: clientName, email: clientEmail }}
      iframeTitle="Schedule a meeting"
      styles={{ height: '760px', minWidth: '320px' }}
    />
  );
}

export default function ClientBooking() {
  const { user, mfaVerified } = useAuth();
  const { loading, purchaseStatus, profile, activeMatter } = useClientJourney();
  const [latestBooking, setLatestBooking] = useState<CalendlyBooking | null>(null);
  const [activeBooking, setActiveBooking] = useState<CalendlyBooking | null>(null);
  const [historyBookings, setHistoryBookings] = useState<CalendlyBooking[]>([]);
  const [checkingBooking, setCheckingBooking] = useState(true);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [scheduledMatterId, setScheduledMatterId] = useState<string | null>(null);

  const authorized = Boolean(user && mfaVerified && purchaseStatus === 'purchased');

  const loadBooking = useCallback(async (showLoading = true) => {
    if (!user || !activeMatter?.id || !authorized) {
      if (showLoading) setCheckingBooking(false);
      return;
    }
    if (showLoading) setCheckingBooking(true);
    setBookingError(null);
    try {
      const state = await fetchClientCalendlyBookingState(user.id, activeMatter.id);
      setLatestBooking(state.latestBooking);
      setActiveBooking(state.activeBooking);
      setHistoryBookings(state.historyBookings);
      if (state.activeBooking) setScheduledMatterId(activeMatter.id);
      else if (
        state.latestBooking?.status === 'canceled' ||
        (state.latestBooking && hasCalendlyBookingEnded(state.latestBooking))
      ) {
        setScheduledMatterId(null);
      }
    } catch {
      setBookingError('We could not check your meeting status. Please try again.');
    } finally {
      if (showLoading) setCheckingBooking(false);
    }
  }, [activeMatter?.id, authorized, user]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  useEffect(() => {
    if (!authorized) return;

    const intervalId = window.setInterval(() => {
      void loadBooking(false);
    }, 15_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void loadBooking(false);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [authorized, loadBooking]);

  const handleScheduled = useCallback(() => {
    if (activeMatter?.id) setScheduledMatterId(activeMatter.id);
    if (user && activeMatter?.id) {
      void fetchClientCalendlyBookingState(user.id, activeMatter.id)
        .then(({ latestBooking: latest, activeBooking: active, historyBookings: history }) => {
          setLatestBooking(latest);
          setActiveBooking(active);
          setHistoryBookings(history);
        })
        .catch(() => {
          setBookingError(
            'Your meeting is scheduled. Its details will appear here after confirmation.',
          );
        });
    }
  }, [activeMatter?.id, user]);

  const clientName =
    profile?.display_name ||
    [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') ||
    user?.email ||
    '';
  const serviceTier = normalizeServiceTier(activeMatter?.service_tier);
  const schedulingUrl = getCalendlySchedulingUrl(serviceTier, SCHEDULING_URLS);
  const completedMatterBooking = getCompletedCalendlyBookingForMatter(
    historyBookings,
    activeMatter?.id ?? null,
  );
  const alreadyBooked = scheduledMatterId === activeMatter?.id || activeBooking !== null;
  const scheduler = !activeMatter ? (
    <div className="rounded-xl border border-amber-100 bg-amber-50 px-5 py-6 text-sm text-amber-800">
      We could not identify the matter to associate with your meeting. Please contact our team for help.
    </div>
  ) : !serviceTier ? (
    <div className="rounded-xl border border-amber-100 bg-amber-50 px-5 py-6 text-sm text-amber-800">
      We could not determine your service tier for meeting scheduling. Please contact our team for help.
    </div>
  ) : !schedulingUrl ? (
    <div className="rounded-xl border border-amber-100 bg-amber-50 px-5 py-6 text-sm text-amber-800">
      Meeting scheduling is not configured for your service tier yet. Please contact our team for help.
    </div>
  ) : !isValidCalendlySchedulingUrl(schedulingUrl) ? (
    <div className="rounded-xl border border-amber-100 bg-amber-50 px-5 py-6 text-sm text-amber-800">
      The meeting scheduling link for your service tier is invalid. Please contact our team for help.
    </div>
  ) : (
    <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
      <CalendlyScheduler
        url={schedulingUrl}
        matterId={activeMatter.id}
        clientName={clientName}
        clientEmail={user?.email ?? ''}
        onScheduled={handleScheduled}
      />
    </section>
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-gray-900">Book a Meeting</h1>
          <p className="mt-1 text-xs text-gray-500">
            Schedule a time to speak with our team about your service.
          </p>
        </div>
        <RecordingConsentNotice />
      </header>

      {loading || (authorized && checkingBooking) ? (
        <div className="rounded-xl border border-gray-100 bg-white px-5 py-12 text-center text-sm text-gray-500">
          <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
          Checking your booking access...
        </div>
      ) : !user || !mfaVerified ? (
        <div className="rounded-xl border border-amber-100 bg-amber-50 px-5 py-6 text-sm text-amber-800">
          Verify your account before scheduling a meeting.{' '}
          <Link
            to="/client/mfa/setup?next=%2Fclient%2Fbooking"
            className="font-bold underline"
          >
            Set up verification
          </Link>
        </div>
      ) : !user.email ? (
        <div className="rounded-xl border border-amber-100 bg-amber-50 px-5 py-6 text-sm text-amber-800">
          Add a verified email address to your account before scheduling a meeting.
        </div>
      ) : purchaseStatus === 'unavailable' ? (
        <div className="rounded-xl border border-amber-100 bg-amber-50 px-5 py-6 text-sm text-amber-800">
          We could not verify your purchase right now. Please try again shortly.
          <button
            type="button"
            onClick={() => void loadBooking()}
            className="ml-2 inline-flex items-center gap-1 font-bold underline"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      ) : purchaseStatus !== 'purchased' ? (
        <div className="rounded-xl border border-gray-100 bg-white px-5 py-8 text-center">
          <CalendarDays className="mx-auto h-8 w-8 text-gray-300" />
          <p className="mt-3 text-sm font-bold text-gray-900">
            Meeting booking is available after purchase.
          </p>
          <Link to="/client/matters" className="mt-3 inline-block text-sm font-bold text-cyan-700">
            View your services
          </Link>
        </div>
      ) : bookingError && !alreadyBooked ? (
        <div className="rounded-xl border border-red-100 bg-red-50 px-5 py-6 text-sm text-red-700">
          {bookingError}
          <button
            type="button"
            onClick={() => void loadBooking()}
            className="ml-2 inline-flex items-center gap-1 font-bold underline"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      ) : completedMatterBooking ? (
        <section className="rounded-xl border border-gray-100 bg-white px-5 py-8 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <h2 className="mt-3 text-base font-black text-gray-900">Meeting completed for this matter</h2>
          {completedMatterBooking.starts_at && (
            <p className="mt-1 text-sm text-gray-600">
              {new Date(completedMatterBooking.starts_at).toLocaleString()}
            </p>
          )}
          <p className="mt-3 text-sm text-gray-600">
            Another meeting cannot be scheduled for this matter after a meeting has been completed.
            Please contact our team if you need further help.
          </p>
        </section>
      ) : alreadyBooked ? (
        <section className="rounded-xl border border-emerald-100 bg-white px-5 py-8 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <h2 className="mt-3 text-base font-black text-gray-900">Your meeting is scheduled</h2>
          {activeBooking?.event_name && (
            <p className="mt-1 text-sm font-semibold text-gray-700">
              {activeBooking.event_name}
            </p>
          )}
          {activeBooking?.starts_at && (
            <p className="mt-1 text-sm text-gray-600">
              {new Date(activeBooking.starts_at).toLocaleString()}
            </p>
          )}
          {activeBooking && (
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {isValidCalendlyActionUrl(activeBooking.reschedule_url) && (
                <a
                  href={activeBooking.reschedule_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-cyan-700 px-4 py-2 text-sm font-bold text-cyan-800 hover:bg-cyan-50"
                >
                  Reschedule meeting
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              {isValidCalendlyActionUrl(activeBooking.cancel_url) && (
                <a
                  href={activeBooking.cancel_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50"
                >
                  Cancel meeting
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          )}
          {activeBooking &&
            !isValidCalendlyActionUrl(activeBooking.reschedule_url) &&
            !isValidCalendlyActionUrl(activeBooking.cancel_url) && (
              <p className="mt-4 text-xs text-gray-500">
                Self-service cancellation and rescheduling links are unavailable for this meeting. Please contact our team for help.
              </p>
            )}
          {bookingError && (
            <p className="mt-2 text-sm text-gray-500">{bookingError}</p>
          )}
          <p className="mt-3 text-xs text-gray-500">
            The booking scheduler is hidden because you already have a meeting scheduled.
          </p>
        </section>
      ) : latestBooking?.status === 'canceled' ? (
        <>
          <section className="rounded-xl border border-gray-100 bg-white px-5 py-5 shadow-sm">
            <h2 className="text-sm font-black text-gray-900">Previous appointment</h2>
            <p className="mt-2 text-sm font-semibold text-gray-700">
              {latestBooking.event_name}
            </p>
            <p className="mt-1 text-sm text-gray-600">
              {latestBooking.starts_at
                ? new Date(latestBooking.starts_at).toLocaleString()
                : 'Date unavailable'}
            </p>
            <p className="mt-2 text-xs font-bold text-gray-500">Canceled</p>
            {latestBooking.cancellation_reason && (
              <p className="mt-1 text-xs text-gray-500">
                Cancellation reason: {latestBooking.cancellation_reason}
              </p>
            )}
          </section>
          {bookingError ? (
            <div className="rounded-xl border border-red-100 bg-red-50 px-5 py-4 text-sm text-red-700">
              {bookingError}
              <button
                type="button"
                onClick={() => void loadBooking()}
                className="ml-2 inline-flex items-center gap-1 font-bold underline"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            </div>
          ) : scheduler}
        </>
      ) : (
        scheduler
      )}

      {authorized && historyBookings.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-5 py-4">
            <h2 className="text-sm font-black text-gray-900">Meeting history</h2>
            <p className="mt-1 text-xs text-gray-500">Past, canceled, and rescheduled appointments for this matter.</p>
          </div>
          <div className="divide-y divide-gray-100">
            {historyBookings.map((booking) => {
              const rescheduled = booking.status === 'canceled' &&
                booking.cancellation_reason?.toLowerCase() === 'rescheduled';
              const past = booking.status === 'completed' || hasCalendlyBookingEnded(booking);
              const status = rescheduled
                ? 'Rescheduled'
                : booking.status === 'canceled'
                ? 'Canceled'
                : booking.status === 'completed'
                ? 'Completed'
                : past
                ? 'Past'
                : 'Scheduled';
              return (
                <article key={booking.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-gray-900">{booking.event_name}</h3>
                    <p className="mt-1 text-xs text-gray-600">
                      {booking.starts_at ? new Date(booking.starts_at).toLocaleString() : 'Date unavailable'}
                    </p>
                    {booking.cancellation_reason && !rescheduled && (
                      <p className="mt-1 text-xs text-gray-500">Reason: {booking.cancellation_reason}</p>
                    )}
                  </div>
                  <span className="self-start rounded-full bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-600">{status}</span>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
