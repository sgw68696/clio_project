import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, Mail, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useClientJourney } from '@/hooks/useClientJourney';
import { fetchClientCalendlyBookingState } from '@/lib/calendly-bookings';
import { clientOnboardingReminderDismissedKey } from '@/lib/client-onboarding-reminder';

export default function ClientOnboardingReminder() {
  const { user } = useAuth();
  const { activeMatter, initialLoading, purchaseStatus } = useClientJourney();
  const [bookingChecked, setBookingChecked] = useState(false);
  const [hasActiveBooking, setHasActiveBooking] = useState(false);
  const [open, setOpen] = useState(false);

  const matterId = activeMatter?.id ?? null;
  const ready = Boolean(user?.id && matterId && !initialLoading && purchaseStatus === 'purchased');

  useEffect(() => {
    if (!ready || !user?.id || !matterId) {
      setBookingChecked(false);
      return;
    }

    let current = true;
    setBookingChecked(false);
    void fetchClientCalendlyBookingState(user.id, matterId)
      .then((state) => {
        if (!current) return;
        setHasActiveBooking(Boolean(state.activeBooking));
      })
      .catch(() => {
        if (current) setHasActiveBooking(false);
      })
      .finally(() => {
        if (current) setBookingChecked(true);
      });

    return () => { current = false; };
  }, [matterId, ready, user?.id]);

  useEffect(() => {
    if (!ready || !bookingChecked || !user?.id) {
      setOpen(false);
      return;
    }
    setOpen(window.sessionStorage.getItem(clientOnboardingReminderDismissedKey(user.id)) !== 'true');
  }, [bookingChecked, ready, user?.id]);

  const dismiss = useCallback(() => {
    if (user?.id) window.sessionStorage.setItem(clientOnboardingReminderDismissedKey(user.id), 'true');
    setOpen(false);
  }, [user?.id]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dismiss, open]);

  if (!open || !user?.id) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget) dismiss();
    }}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="client-onboarding-reminder-title"
        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 bg-cyan-50 px-5 py-5 sm:px-6">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-cyan-800">Your next steps</p>
            <h2 id="client-onboarding-reminder-title" className="mt-1 text-xl font-black text-gray-900">
              Let’s get your service started
            </h2>
          </div>
          <button type="button" onClick={dismiss} aria-label="Close reminder" className="rounded-lg p-1.5 text-gray-500 hover:bg-white hover:text-gray-900">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex flex-col gap-3 px-5 py-5 sm:px-6">
          <article className="flex gap-3 rounded-xl border border-gray-200 p-4">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Mail className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-black text-gray-900">Sign your service agreement</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">
                Check your email for the agreement from our team, review it, and sign it through SuiteDash. If you have already signed, thank you.
              </p>
            </div>
          </article>

          <article className="flex gap-3 rounded-xl border border-gray-200 p-4">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-800">
              <CalendarDays className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-black text-gray-900">{hasActiveBooking ? 'Your intake meeting is scheduled' : 'Schedule your intake meeting'}</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">
                {hasActiveBooking
                  ? 'Your meeting is on the calendar. You can review its details or reschedule it from the booking page.'
                  : 'Choose a time for your intake meeting so our team can learn more about your case.'}
              </p>
            </div>
          </article>

          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={dismiss} className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50">
              Remind me later
            </button>
            <Link to="/client/booking" onClick={dismiss} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#00cfff] px-4 py-2.5 text-sm font-black text-gray-950 hover:bg-[#00b8e6]">
              {hasActiveBooking ? 'View meeting details' : 'Schedule intake meeting'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
