import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { submitFw001Request } from '@/lib/client-journey';

export default function FeeWaiverRequest({
  matterId,
  response,
}: {
  matterId: string;
  response: boolean | null;
}) {
  const { t } = useTranslation();
  const [answer, setAnswer] = useState<boolean | null>(response);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const submit = async (requested: boolean) => {
    setSaving(true);
    setError(false);
    try {
      await submitFw001Request(matterId, requested);
      setAnswer(requested);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-black text-gray-900">{t('journey.fw001.title')}</h2>
      <p className="mt-1 text-xs leading-relaxed text-gray-600">
        {answer === null
          ? t('journey.fw001.question')
          : answer
            ? t('journey.fw001.requested')
            : t('journey.fw001.declined')}
      </p>
      {answer === null && (
        <>
          <p className="mt-1 text-xs leading-relaxed text-gray-500">
            {t('journey.fw001.note')}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void submit(true)}
              className="rounded-lg bg-[#00cfff] px-3 py-2 text-xs font-black text-black transition-colors hover:bg-[#00b8e6] disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? t('journey.fw001.saving') : t('journey.fw001.yes')}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void submit(false)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-wait disabled:opacity-60"
            >
              {t('journey.fw001.no')}
            </button>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs font-semibold text-red-600">
          {t('journey.fw001.error')}
        </p>
      )}
    </section>
  );
}
