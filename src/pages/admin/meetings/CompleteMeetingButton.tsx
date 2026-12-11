import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import {
  canManuallyCompleteCalendlyBooking,
  completeCalendlyBooking,
  type CalendlyBooking,
} from '@/lib/calendly-bookings';

interface CompleteMeetingButtonProps {
  booking: CalendlyBooking;
  onCompleted: (bookingId: string) => void;
}

export default function CompleteMeetingButton({
  booking,
  onCompleted,
}: CompleteMeetingButtonProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!canManuallyCompleteCalendlyBooking(booking)) return null;

  const markCompleted = async () => {
    const invitee = booking.invitee_name || booking.invitee_email || 'this client';
    if (!window.confirm(`Mark the meeting with ${invitee} as completed? This only updates the local booking record.`)) {
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await completeCalendlyBooking(booking.id);
      onCompleted(booking.id);
    } catch {
      setError('Could not mark this meeting as completed. Refresh the list and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void markCompleted()}
        disabled={saving}
        className="inline-flex items-center gap-1 self-start rounded-lg border border-emerald-100 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
      >
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
        Mark completed
      </button>
      {error && <span role="alert" className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
