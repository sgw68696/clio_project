import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Loader2 } from 'lucide-react';
import { markIntakeSubmitted } from '@/lib/intake-submissions';

/**
 * The client's own "I finished the questionnaire" signal.
 *
 * The form lives on Clio Draft, so this app cannot observe the submission.
 * Without this button the only way `matters.intake_submitted_at` ever got set
 * was staff inferring it and recording Genie Received — the client had no way
 * to say anything.
 *
 * Shown on both client surfaces that render the questionnaire CTA (dashboard
 * banner and the Discovery step on the journey page) because those are the two
 * places a client is actually looking at the form.
 *
 * What this does NOT do, by design: it writes `intake_submitted_at` only. It
 * records no journey stage — clients still cannot write journey history, and
 * Genie Received stays a staff statement about the answers — and it does not
 * clear `intake_url`, so the client keeps access to their own form. Staff
 * retire the link with Clear, or by recording Genie Received.
 */
interface MarkIntakeDoneProps {
  matterId: string | null | undefined;
  /** Current value; when set, the button renders as confirmation, not action. */
  submittedAt?: string | null;
  className?: string;
}

const MarkIntakeDone = ({ matterId, submittedAt, className }: MarkIntakeDoneProps) => {
  const { t } = useTranslation();
  const [done, setDone] = useState(submittedAt != null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!matterId) return null;

  if (done) {
    return (
      <p
        className={`flex items-center gap-1.5 text-14px font-bold text-emerald-700 ${className ?? ''}`}
      >
        <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" />
        {t('journey.questionnaire.markedDone')}
      </p>
    );
  }

  const submit = async () => {
    setBusy(true);
    setError(null);
    const result = await markIntakeSubmitted(matterId);
    setBusy(false);
    if (result.ok) {
      setDone(true);
      return;
    }
    setError(result.error);
  };

  return (
    <div className={`flex flex-col gap-1 ${className ?? ''}`}>
      <button
        onClick={() => void submit()}
        disabled={busy}
        className="inline-flex items-center justify-center gap-1.5 text-14px font-bold text-[#009ab8] hover:text-[#007a94] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <CheckCircle className="w-3.5 h-3.5" />
        )}
        {t('journey.questionnaire.markDone')}
      </button>
      {error && <p className="text-13px text-red-600">{error}</p>}
    </div>
  );
};

export default MarkIntakeDone;