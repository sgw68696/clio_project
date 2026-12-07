import { useTranslation } from 'react-i18next';
import { CheckCircle2 } from 'lucide-react';
import { asStageName, stageLabelKey, STAGE_BADGE } from '@/lib/journey-status';
import type { JourneyStageRow } from '@/lib/client-journey';

interface StatusHistoryProps {
  rows: JourneyStageRow[];
}

const StatusHistory = ({ rows }: StatusHistoryProps) => {
  const { t, i18n } = useTranslation();

  const ordered = [...rows].sort((a, b) => (b.entered_at ?? '').localeCompare(a.entered_at ?? ''));
  const known = ordered.filter((row) => asStageName(row.stage));

  const formatStamp = (iso: string | null | undefined): string => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(i18n.language, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-14px font-black uppercase tracking-wider text-gray-500">
        {t('adminJourney.history.title')}
      </p>

      {known.length === 0 ? (
        <p className="text-xs text-gray-400">{t('adminJourney.history.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {known.map((row) => {
            const stage = asStageName(row.stage)!;
            return (
              <li key={row.id} className="flex items-start gap-2.5">
                <span
                  className={`px-1.5 py-0.5 rounded text-13px font-black flex-shrink-0 mt-0.5 ${STAGE_BADGE[stage]}`}
                >
                  {t(stageLabelKey(stage))}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-14px text-gray-500 leading-relaxed">
                    {t('adminJourney.history.recorded')}
                  </p>
                  <p className="text-14px text-gray-400">
                    {formatStamp(row.entered_at)}
                    {row.updated_by ? ` · ${t('adminJourney.history.by')} ${row.updated_by}` : ''}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default StatusHistory;
