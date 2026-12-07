import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck, Video } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useClientJourney } from '@/hooks/useClientJourney';
import {
  fetchRecordingConsent,
  submitRecordingConsent,
} from '@/lib/recording-consent';

const NOTICE = {
  eyebrow: 'Client meeting notice',
  title: 'Recording consent & secure transcript handling',
  intro:
    'To keep an accurate record of your consultation, our team may record meetings and prepare written transcripts. Please review how this information is handled before you continue.',
  items: [
    {
      icon: Video,
      title: 'Why we record',
      body: 'Recordings help us capture the guidance provided, maintain an accurate record for your matter, and improve the quality of our service. They are not used for advertising.',
    },
    {
      icon: Lock,
      title: 'Secure transcript handling',
      body: 'Transcripts are stored in access-controlled systems and limited to your matter team and authorized staff. They are retained only as long as needed for your case and legal recordkeeping.',
    },
    {
      icon: ShieldCheck,
      title: 'Your choices',
      body: 'If you prefer not to be recorded, tell your consultant at the start of the meeting. We will continue with note-taking and provide the same guidance. You may ask about copies or retention at any time.',
    },
  ],
  consent: 'I consent to recording',
  decline: 'I do not consent',
} as const;

export default function RecordingConsentNotice() {
  const { user } = useAuth();
  const { loading, activeMatter } = useClientJourney();
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);
  const [checking, setChecking] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checkError, setCheckError] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const goBack = useCallback(() => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/client/dashboard');
  }, [navigate]);

  useEffect(() => {
    if (loading) return;
    if (!user?.id || !activeMatter?.id) {
      setChecking(false);
      return;
    }

    let cancelled = false;
    setChecking(true);

    fetchRecordingConsent(user.id, activeMatter.id)
      .then((record) => {
        if (cancelled) return;
        setOpen(record?.consented !== true);
      })
      .catch(() => {
        if (cancelled) return;
        setCheckError(true);
        setOpen(false);
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeMatter?.id, goBack, loading, reloadKey, user?.id]);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !panelRef.current) return;

      const focusable = panelRef.current.querySelectorAll<HTMLElement>('button, [href]');
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  const handleDecision = async (consented: boolean) => {
    if (!user?.id || !activeMatter?.id || saving) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await submitRecordingConsent(activeMatter.id, consented);
      setOpen(false);
      setCheckError(false);
      if (!consented) goBack();
    } catch {
      setSubmitError('We could not save your response. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const retryCheck = () => {
    setCheckError(false);
    setSubmitError(null);
    setReloadKey((key) => key + 1);
  };

  if (loading || checking || !user?.id || !activeMatter?.id) return null;

  if (checkError) {
    return (
      <div role="alert" className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">
        <p className="font-black">We could not verify your recording consent status.</p>
        <p className="mt-1">Please retry before continuing.</p>
        <button
          type="button"
          onClick={retryCheck}
          className="mt-2 rounded-lg border border-red-200 bg-white px-3 py-1.5 font-bold hover:bg-red-50"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="recording-consent-title"
        aria-describedby="recording-consent-description"
        className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border border-gray-100 bg-white shadow-2xl"
      >
        <div className="border-b border-gray-100 px-6 py-5">
          <p className="text-xs font-black uppercase tracking-widest text-cyan-700">
            {NOTICE.eyebrow}
          </p>
          <h2 id="recording-consent-title" className="mt-2 text-lg font-black text-gray-900">
            {NOTICE.title}
          </h2>
          <p id="recording-consent-description" className="mt-2 text-sm leading-relaxed text-gray-600">
            {NOTICE.intro}
          </p>
        </div>

        <div className="flex flex-col gap-4 px-6 py-5">
          {NOTICE.items.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-3">
              <span className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-cyan-50 text-cyan-700">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-black text-gray-900">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-gray-600">{body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-100 px-6 py-5">
          {submitError && (
            <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {submitError}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="button"
              data-autofocus
              disabled={saving}
              onClick={() => void handleDecision(true)}
              className="rounded-lg bg-cyan-700 px-4 py-2.5 text-sm font-black text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving…' : NOTICE.consent}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleDecision(false)}
              className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {NOTICE.decline}
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-gray-500">
            You must choose one of the options above to continue. See our{' '}
            <Link to="/privacy-policy" className="font-bold text-cyan-700 hover:underline">
              Privacy Policy
            </Link>{' '}
            for more detail.
          </p>
        </div>
      </div>
    </div>
  );
}
