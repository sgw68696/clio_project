import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  History,
  Loader2,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  STAGE_BADGE,
  completedTimelineCount,
  currentStageForMatter,
  deriveTimeline,
  journeySequenceForWorkflow,
  latestPerStage,
  stageLabelKey,
} from '@/lib/journey-status';
import type { AdminMatterRecord, AdminMissingItem } from '@/lib/admin-journey-actions';
import type { JourneyStageRow } from '@/lib/client-journey';
import { getServiceTierDisplayName } from '@/lib/service-tier';
import { useAdminData } from '../context/AdminDataContext';
import JourneyActions from './JourneyActions';
import CaseAssignmentSection from './CaseAssignmentSection';
import CaseWorkflowPanel from './CaseWorkflowPanel';
import IntakeTranscripts from './IntakeTranscripts';
import Modal from './Modal';
import StatusHistory from './StatusHistory';

const EMPTY_MATTERS: AdminMatterRecord[] = [];
const EMPTY_STAGES: JourneyStageRow[] = [];
const EMPTY_MISSING_ITEMS: AdminMissingItem[] = [];

const clientName = (matter: AdminMatterRecord): string => {
  const client = matter.clients;
  if (!client) return '—';
  if (client.display_name) return client.display_name;
  if (client.first_name || client.last_name) {
    return [client.first_name, client.last_name].filter(Boolean).join(' ');
  }
  return client.email ?? '—';
};

export default function AdminJourneyMatter() {
  const { matterId } = useParams<{ matterId: string }>();
  const { t } = useTranslation();
  const { journey, clients } = useAdminData();
  const matters = journey.data?.matters ?? EMPTY_MATTERS;
  const stages = journey.data?.stages ?? EMPTY_STAGES;
  const missing = journey.data?.missing ?? EMPTY_MISSING_ITEMS;
  const matter = matters.find((row) => row.id === matterId) ?? null;
  const [historyOpen, setHistoryOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'journey' | 'operations'>('journey');

  const matterStages = useMemo(
    () => (matterId ? stages.filter((stage) => stage.matter_id === matterId) : []),
    [stages, matterId],
  );
  const matterMissing = useMemo(
    () => (matterId ? missing.filter((item) => item.matter_id === matterId) : []),
    [missing, matterId],
  );
  const latest = useMemo(() => latestPerStage(matterStages), [matterStages]);
  const stageSequence = journeySequenceForWorkflow(matter?.workflow_version);
  const timeline = useMemo(
    () => deriveTimeline(matterStages, {
      matterCreatedAt: matter?.created_at,
      hasPendingMissingInfo: matterMissing.some((item) => item.status === 'pending' || item.status === 'submitted'),
      workflowVersion: matter?.workflow_version,
    }),
    [matterStages, matter?.created_at, matter?.workflow_version, matterMissing],
  );
  const timelineByStage = useMemo(() => new Map(timeline.map((step) => [step.name, step])), [timeline]);
  const completedCount = completedTimelineCount(timeline);
  const currentStage = matter
    ? currentStageForMatter(
        matterStages,
        matter.created_at,
        matterMissing.some((item) => item.status === 'pending' || item.status === 'submitted'),
        matter.workflow_version,
      )
    : null;

  const refresh = () => void Promise.all([journey.refetch(true), clients.refetch(true)]);

  if (journey.loading && !journey.data) {
    return (
      <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t('adminJourney.loading')}
      </div>
    );
  }

  if (!matter) {
    return (
      <div className="flex flex-col gap-4">
        <Link to="/admin/journey" className="inline-flex items-center gap-2 text-sm font-bold text-[#009ab8]">
          <ArrowLeft className="h-4 w-4" />
          {t('adminJourney.detail.back')}
        </Link>
        <p className="rounded-xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-500">
          {journey.data?.error ?? t('adminJourney.detail.notFound')}
        </p>
      </div>
    );
  }

  const displayName = clientName(matter);
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  const feeWaiverLabel =
    matter.fw001_requested == null
      ? t('adminJourney.fw001.pending')
      : matter.fw001_requested
        ? t('adminJourney.fw001.requested')
        : t('adminJourney.fw001.declined');
  const createdDate = matter.created_at
    ? new Date(matter.created_at).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '—';

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 pb-8">
      <Link
        to="/admin/journey"
        className="inline-flex w-fit items-center gap-2 text-xs font-bold text-[#0086a0] transition-colors hover:text-[#006d80]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t('adminJourney.detail.back')}
      </Link>

      <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-6 p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
            <div className="flex min-w-0 items-center gap-4">
              <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-cyan-50 text-lg font-black text-[#007a91]">
                {initials || '—'}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#0086a0]">
                  {t('adminJourney.detail.eyebrow')}
                </p>
                <h1 className="mt-1 truncate text-2xl font-black tracking-tight text-gray-950 sm:text-3xl">
                  {displayName}
                </h1>
                <p className="mt-1 truncate text-sm text-gray-500">
                  {matter.clients?.email ?? '—'}
                  {matter.clients?.preferred_language
                    ? ` · ${matter.clients.preferred_language.toUpperCase()}`
                    : ''}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-700 transition-colors hover:bg-gray-50"
              >
                <History className="h-3.5 w-3.5" />
                {t('adminJourney.history.title')}
                {matterStages.length > 0 && (
                  <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-13px">
                    {matterStages.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={refresh}
                disabled={journey.refreshing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gray-950 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-gray-800 disabled:opacity-50"
              >
                {journey.refreshing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {t('adminJourney.refresh')}
              </button>
            </div>
          </div>

          <div className="grid gap-2 border-t border-gray-100 pt-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                {t('adminJourney.col.service')}
              </p>
              <p className="mt-1.5 truncate text-sm font-bold text-gray-950">
                {matter.service_name ?? matter.matter_type}
              </p>
              {matter.service_tier && (
                <p className="mt-0.5 truncate text-xs text-gray-500">
                  {getServiceTierDisplayName(matter.service_tier) ?? matter.service_tier}
                </p>
              )}
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                {t('adminJourney.detail.currentStage')}
              </p>
                <p className="mt-1.5 flex items-center gap-2 text-sm font-bold text-gray-950">
                {currentStage ? (
                  <>
                    <span className={`h-2 w-2 rounded-full ${STAGE_BADGE[currentStage].split(' ')[0]}`} />
                    {t(stageLabelKey(currentStage))}
                  </>
                ) : (
                  t('adminJourney.status.none')
                )}
              </p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                {t('adminJourney.fw001.label')}
              </p>
                <p className="mt-1.5 flex items-center gap-2 text-sm font-bold text-gray-950">
                {matter.fw001_requested === true ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                ) : matter.fw001_requested === false ? (
                  <span className="h-2 w-2 rounded-full bg-gray-400" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-amber-300" />
                )}
                {feeWaiverLabel}
              </p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                {t('adminJourney.col.created')}
              </p>
                <p className="mt-1.5 flex items-center gap-2 text-sm font-bold text-gray-950">
                  <CalendarDays className="h-4 w-4 text-[#0086a0]" />
                {createdDate}
              </p>
            </div>
          </div>
        </div>
      </section>

      {journey.data?.warning && (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          Order links are temporarily unavailable: {journey.data.warning}
        </p>
      )}

      <nav
        role="tablist"
        aria-label="Client matter workspace"
        className="grid grid-cols-1 gap-1.5 rounded-2xl border border-gray-200 bg-gray-100 p-1.5 sm:grid-cols-2"
      >
        <button
          type="button"
          role="tab"
          id="journey-detail-tab"
          aria-selected={activeTab === 'journey'}
          aria-controls="journey-detail-panel"
          onClick={() => setActiveTab('journey')}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black transition-colors ${
            activeTab === 'journey'
              ? 'bg-gray-950 text-white shadow-sm'
              : 'text-gray-600 hover:bg-white hover:text-gray-950'
          }`}
        >
          <ClipboardList className="h-4 w-4" /> Journey Detail
        </button>
        <button
          type="button"
          role="tab"
          id="internal-operations-tab"
          aria-selected={activeTab === 'operations'}
          aria-controls="internal-operations-panel"
          onClick={() => setActiveTab('operations')}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black transition-colors ${
            activeTab === 'operations'
              ? 'bg-gray-950 text-white shadow-sm'
              : 'text-gray-600 hover:bg-white hover:text-gray-950'
          }`}
        >
          <ShieldCheck className="h-4 w-4" /> Internal Operations
        </button>
      </nav>

      <div id="journey-detail-panel" role="tabpanel" aria-labelledby="journey-detail-tab" aria-hidden={activeTab !== 'journey'} className={activeTab === 'journey' ? 'flex flex-col gap-5' : 'hidden'}>
          <IntakeTranscripts matterId={matter.id} />
          <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div>
                <h2 className="text-base font-black text-gray-950">Journey progress</h2>
                <p className="mt-1 text-xs text-gray-500">Milestones shared with the client</p>
              </div>
              <p className="text-xs font-bold text-[#187D88]">
                {completedCount} of {stageSequence.length} stages complete
              </p>
            </div>
            <div className="mt-5 overflow-x-auto pb-2">
              <ol className="flex min-w-[900px] items-start">
                {stageSequence.map((stage, index) => {
                  const recorded = timelineByStage.get(stage)?.status === 'completed';
                  const isCurrent = currentStage === stage;
                  const isLast = index === stageSequence.length - 1;
                  return (
                    <li key={stage} className="relative flex min-w-0 flex-1 flex-col items-center text-center">
                      {!isLast && (
                        <span className={`absolute left-1/2 top-[13px] h-[2px] w-full ${recorded ? 'bg-teal-500' : 'bg-gray-200'}`} />
                      )}
                      <span className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 ${
                        isCurrent
                          ? 'border-teal-700 bg-white ring-4 ring-teal-50'
                          : recorded
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-gray-300 bg-white'
                      }`}>
                        {recorded ? <CheckCircle2 className="h-4 w-4" /> : <span className="h-1.5 w-1.5 rounded-full bg-gray-300" />}
                      </span>
                      <span className={`mt-2 max-w-28 text-[11px] leading-snug ${isCurrent ? 'font-black text-teal-800' : recorded ? 'font-bold text-gray-700' : 'text-gray-500'}`}>
                        {t(stageLabelKey(stage))}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>

          <div className="flex items-center gap-3 px-1">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-[#0086a0]">
              <ClipboardList className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-black text-gray-900">{t('adminJourney.detail.actionsTitle')}</h2>
              <p className="text-xs text-gray-500">{t('adminJourney.detail.actionsSubtitle')}</p>
            </div>
          </div>
          <JourneyActions
            key={matter.id}
            matter={matter}
            latest={latest}
            missingItems={matterMissing}
            onChanged={refresh}
            onOpenOperations={() => setActiveTab('operations')}
          />
      </div>

      <section id="internal-operations-panel" role="tabpanel" aria-labelledby="internal-operations-tab" aria-hidden={activeTab !== 'operations'} className={`overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm sm:p-6 ${activeTab === 'operations' ? 'block' : 'hidden'}`}>
          <div className="mb-5 flex items-start gap-3 border-b border-gray-100 pb-4">
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-[#0086a0]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-black text-gray-950">Internal Operations</h2>
              <p className="mt-1 text-sm text-gray-500">Private staff assignments, operational checklist and document QC.</p>
            </div>
          </div>
          <CaseWorkflowPanel
            key={`wf-${matter.id}`}
            matterId={matter.id}
            onJourneyUpdated={() => journey.refetch(true)}
          />
          <CaseAssignmentSection matterId={matter.id} defaultOpen />
      </section>

      {historyOpen && (
        <Modal onClose={() => setHistoryOpen(false)} title={t('adminJourney.history.title')}>
          <StatusHistory rows={matterStages} />
        </Modal>
      )}
    </div>
  );
}
