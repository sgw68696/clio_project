import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Scale } from 'lucide-react';
import { useClientJourney } from '@/hooks/useClientJourney';
import { prettyDate, type Matter } from '@/lib/client-journey';
import { getServiceTierDisplayName } from '@/lib/service-tier';

/**
 * The client's "My Services" list: one card per purchased matter.
 *
 * Unlike Dashboard/My Journey this page describes *all* matters, so it does
 * not render the MatterSelector — the cards are the selection UI here.
 */
const ClientMatters = () => {
  const { t } = useTranslation();
  const { initialLoading, matters, purchaseStatus } = useClientJourney();

  const intakeLabelKey = (status: string) =>
    status === 'completed'
      ? 'journey.intake.completed'
      : status === 'in_progress'
        ? 'journey.matters.intakeInProgress'
        : 'journey.intake.awaitingLink';

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-sm text-gray-500">{t('journey.loading')}</div>
      </div>
    );
  }

  if (matters.length === 0) {
    const pendingSetup = purchaseStatus === 'purchased';
    return (
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-lg font-black text-gray-900">{t('journey.matters.title')}</h1>
          <p className="text-xs text-gray-500">{t('journey.matters.subtitle')}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-10 text-center">
          <span className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
            <Scale className="w-6 h-6" />
          </span>
          <h2 className="text-base font-black text-gray-900 mt-4">
            {pendingSetup
              ? t('journey.purchasePending.title')
              : t('journey.noMatter.title')}
          </h2>
          <p className="text-sm text-gray-500 mt-1.5 max-w-md mx-auto leading-relaxed">
            {pendingSetup ? t('journey.purchasePending.body') : t('journey.noMatter.body')}
          </p>
          {!pendingSetup && purchaseStatus !== 'unavailable' && (
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 mt-6 px-4 py-2.5 rounded-lg text-xs font-black bg-gray-900 text-white hover:bg-gray-700 transition-colors"
            >
              {t('journey.noMatter.cta')}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-black text-gray-900">{t('journey.matters.title')}</h1>
        <p className="text-xs text-gray-500">{t('journey.matters.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {matters.map((m: Matter) => {
          const purchased = prettyDate(m.created_at);
          const completed = prettyDate(m.completed_at);
          return (
            <Link
              key={m.id}
              to={`/client/matters/${m.id}`}
              className="group bg-white border border-gray-100 rounded-xl shadow-sm p-5 flex flex-col gap-3 hover:border-[#00cfff] hover:shadow-md transition-all no-underline"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="w-10 h-10 rounded-lg bg-[#00cfff]/10 flex items-center justify-center flex-shrink-0">
                  <Scale className="w-5 h-5 text-[#009ab8]" />
                </span>
                <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-[#00cfff] transition-colors mt-1.5" />
              </div>

              <div className="min-w-0">
                <p className="text-[0.95rem] font-black text-gray-900 break-words">
                  {m.service_name ?? m.matter_type}
                </p>
                {m.service_name && (
                  <p className="text-[0.8rem] text-gray-500 mt-0.5">{m.matter_type}</p>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <span className="text-13px font-bold text-gray-600 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded-full">
                  {getServiceTierDisplayName(m.service_tier) ?? '—'}
                </span>
                <span className="text-13px font-bold text-[#009ab8] bg-[#00cfff]/10 px-2 py-0.5 rounded-full">
                  {t(intakeLabelKey(m.intake_status))}
                </span>
              </div>

              <div className="mt-auto pt-1 border-t border-gray-50 flex items-center justify-between gap-2">
                <span className="text-[0.75rem] text-gray-400 font-medium">
                  {purchased && `${t('journey.matters.purchased')}: ${purchased}`}
                </span>
                <span className="text-[0.78rem] font-black text-[#009ab8]">
                  {t('journey.matters.viewDetails')}
                </span>
              </div>

              {completed && (
                <span className="text-[0.75rem] font-bold text-emerald-600 -mt-2">
                  {t('journey.intake.completed')}: {completed}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default ClientMatters;
