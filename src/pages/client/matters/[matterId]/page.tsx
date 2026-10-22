import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ArrowLeft, ArrowRight, FileText, Scale } from 'lucide-react';
import { useClientJourney } from '@/hooks/useClientJourney';
import { StepRow } from '../../components/StepRow';
import {
  DOCUMENT_STATUS_META,
  fetchDocuments,
  fetchJourneyStages,
  fetchMissingInfo,
  prettyDate,
  type DocumentRow,
  type JourneyStageRow,
  type MissingInfoRow,
} from '@/lib/client-journey';
import { PREPARATION_BAND, deriveTimeline } from '@/lib/journey-status';

/**
 * One purchased service in full: header, nine-stage timeline, outstanding
 * missing-information requests, and the document list.
 *
 * The matter comes from the URL, not the hook's selection, so a client can
 * deep-link or open two services in two tabs. The URL id is still written
 * back into the shared selection (`selectMatter`) so Dashboard / My Journey /
 * Documents describe the service the client was just reading.
 */
const MatterDetail = () => {
  const { t } = useTranslation();
  const { matterId } = useParams<{ matterId: string }>();
  const { loading, matters, selectedMatterId, selectMatter, purchaseStatus } =
    useClientJourney();

  const [stages, setStages] = useState<JourneyStageRow[]>([]);
  const [missing, setMissing] = useState<MissingInfoRow[]>([]);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [detailLoading, setDetailLoading] = useState(true);

  const matter = matters.find((m) => m.id === matterId) ?? null;

  useEffect(() => {
    if (!matterId) {
      setDetailLoading(false);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    Promise.all([
      fetchJourneyStages(matterId),
      fetchMissingInfo(matterId),
      fetchDocuments(matterId),
    ])
      .then(([stageRows, missingRows, docRows]) => {
        if (cancelled) return;
        setStages(stageRows);
        setMissing(missingRows);
        setDocuments(docRows);
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [matterId]);

  // Persist this matter as the portal-wide selection, but only when this URL
  // actually changes it — otherwise every render of an already-selected
  // matter would re-trigger the hook's stage fetch.
  useEffect(() => {
    if (matter && selectedMatterId !== matter.id) selectMatter(matter.id);
  }, [matter, selectedMatterId, selectMatter]);

  const hasPendingMissingInfo = missing.some((m) => m.status === 'pending');
  const timeline = useMemo(
    () =>
      deriveTimeline(stages, {
        matterCreatedAt: matter?.created_at,
        hasPendingMissingInfo,
      }),
    [stages, matter?.created_at, hasPendingMissingInfo]
  );

  const intakeLabelKey =
    matter?.intake_status === 'completed'
      ? 'journey.intake.completed'
      : matter?.intake_status === 'in_progress'
        ? 'journey.matters.intakeInProgress'
        : 'journey.intake.awaitingLink';

  const backLink = (
    <Link
      to="/client/matters"
      className="inline-flex items-center gap-1.5 text-[0.82rem] font-black text-[#009ab8] hover:text-[#00b8e6] transition-colors no-underline"
    >
      <ArrowLeft className="w-3.5 h-3.5" />
      {t('journey.matterDetail.back')}
    </Link>
  );

  if (loading || detailLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-sm text-gray-500">{t('journey.loading')}</div>
      </div>
    );
  }

  // RLS means a foreign or bogus id simply returns no rows here.
  if (!matter) {
    return (
      <div className="flex flex-col gap-4">
        {backLink}
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-10 text-center">
          <span className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
            <Scale className="w-6 h-6" />
          </span>
          <h2 className="text-base font-black text-gray-900 mt-4">
            {t('journey.matterDetail.notFound.title')}
          </h2>
          <p className="text-sm text-gray-500 mt-1.5 max-w-md mx-auto leading-relaxed">
            {t('journey.matterDetail.notFound.body')}
          </p>
          {purchaseStatus === 'none' && (
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 mt-6 px-4 py-2.5 rounded-lg text-xs font-black bg-gray-900 text-white hover:bg-gray-700 transition-colors no-underline"
            >
              {t('journey.noMatter.cta')}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    );
  }

  const purchased = prettyDate(matter.created_at);
  const intakeSubmitted = prettyDate(matter.intake_submitted_at);
  const completed = prettyDate(matter.completed_at);

  return (
    <div className="flex flex-col gap-4">
      {backLink}

      {/* ── Header ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-5">
        <div className="flex items-start gap-3.5">
          <span className="w-11 h-11 rounded-lg bg-[#00cfff]/10 flex items-center justify-center flex-shrink-0">
            <Scale className="w-5 h-5 text-[#009ab8]" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-[1.15rem] font-black text-gray-900 break-words">
              {matter.service_name ?? matter.matter_type}
            </h1>
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-13px font-bold text-gray-600 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded-full">
                {matter.service_tier}
              </span>
              <span className="text-13px font-bold text-[#009ab8] bg-[#00cfff]/10 px-2 py-0.5 rounded-full">
                {t(intakeLabelKey)}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-[0.78rem] text-gray-500 font-medium">
              {purchased && (
                <span>
                  {t('journey.matters.purchased')}: {purchased}
                </span>
              )}
              {intakeSubmitted && (
                <span>
                  {t('journey.intake.submitted')}: {intakeSubmitted}
                </span>
              )}
              {completed && (
                <span className="text-emerald-600 font-bold">
                  {t('journey.intake.completed')}: {completed}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Outstanding requests ── */}
      {missing.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-2">
            <h2 className="text-base font-black text-gray-900">
              {t('journey.missingInfo.dashboardTitle')}
            </h2>
            <Link
              to="/client/documents"
              className="text-[0.78rem] font-black text-[#009ab8] hover:text-[#00b8e6] transition-colors no-underline"
            >
              {t('journey.missingInfo.provide')}
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {missing.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  <p className="text-[0.88rem] text-gray-700 font-semibold break-words">
                    {item.item}
                  </p>
                </div>
                <span
                  className={`text-13px font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                    item.status === 'submitted'
                      ? 'text-[#009ab8] bg-[#00cfff]/10'
                      : 'text-amber-700 bg-amber-50'
                  }`}
                >
                  {t(
                    item.status === 'submitted'
                      ? 'journey.missingInfo.submitted'
                      : 'journey.missingInfo.actionNeeded'
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Timeline ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="text-base font-black text-gray-900">{t('journey.timeline')}</h2>
        </div>
        <div className="px-5 py-6">
          <div className="flex flex-col gap-0">
            {timeline.map((step, i) => {
              const startsBand =
                PREPARATION_BAND.includes(step.name) &&
                !PREPARATION_BAND.includes(timeline[i - 1]?.name);

              return (
                <Fragment key={step.name}>
                  {startsBand && (
                    <div className="mb-4 ml-8 rounded-lg bg-gray-50 border border-gray-100 px-4 py-3">
                      <p className="text-[0.88rem] font-black text-gray-900">
                        {t('journey.preparing.title')}
                      </p>
                      <p className="text-[0.95rem] text-gray-500 mt-0.5 leading-relaxed">
                        {t('journey.preparing.body')}
                      </p>
                    </div>
                  )}
                  <StepRow step={step} isLast={i === timeline.length - 1} />
                </Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Documents ── */}
      {documents.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-2">
            <h2 className="text-base font-black text-gray-900">
              {t('journey.documents.title')}
            </h2>
            <Link
              to="/client/documents"
              className="inline-flex items-center gap-1 text-[0.78rem] font-black text-[#009ab8] hover:text-[#00b8e6] transition-colors no-underline"
            >
              {t('journey.matters.openDocuments')}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {documents.map((doc) => {
              const meta = DOCUMENT_STATUS_META[doc.status];
              return (
                <div key={doc.id} className="px-4 py-3 flex items-center gap-3">
                  <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <p className="text-[0.88rem] text-gray-700 font-semibold min-w-0 flex-1 break-words">
                    {doc.name}
                  </p>
                  <span
                    className={`text-13px font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${meta.badge}`}
                  >
                    {meta.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default MatterDetail;
