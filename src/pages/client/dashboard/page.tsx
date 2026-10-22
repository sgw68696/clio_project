import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Route,
  FileText,
  Briefcase,
  Phone,
  MessageSquare,
  CheckCircle,
  Clock,
  ExternalLink,
  ArrowRight,
  ClipboardList,
} from 'lucide-react';
import StatCard from '../../admin/components/StatCard';
import MatterSelector from '../components/MatterSelector';
import { useClientJourney } from '@/hooks/useClientJourney';
import { intakeStatusKey, stageLabelKey } from '@/lib/journey-status';
import { safeIntakeUrl } from '@/lib/intake-url';
import MarkIntakeDone from '../MarkIntakeDone';

function stageStepClass(isCurrent: boolean, isCompleted: boolean): string {
  if (isCurrent) return 'bg-[#00cfff]/10 text-cyan-700 border border-[#00cfff]/30';
  if (isCompleted) return 'bg-emerald-50 text-emerald-700';
  return 'bg-gray-50 text-gray-400';
}

const ClientDashboard = () => {
  const { t } = useTranslation();
  const {
    loading,
    activeMatter,
    matters,
    selectedMatterId,
    selectMatter,
    missingInfo,
    statusLog,
    timeline,
    currentStep,
    nextStepKey,
    hasMatter,
    purchaseStatus,
    needsQuestionnaire: owesQuestionnaire,
  } = useClientJourney();

  const hasPendingMissingInfo = missingInfo.some((m) => m.status === 'pending');
  const currentStageShort = currentStep
    ? t(stageLabelKey(currentStep.name)).replace('Genie ', '')
    : '—';
  const intakeStatus = t(intakeStatusKey(statusLog, hasPendingMissingInfo));
  const missingItems = missingInfo.map((m) => m.item);

  // Only ever hand a link to the DOM if it passes the same validator the
  // workbench and the database use. A value can also arrive from Make or a
  // dashboard edit, so the client does not assume the workbench was the only
  // way in. An invalid stored link renders nothing rather than a dead or
  // dangerous call to action.
  const questionnaireUrl = safeIntakeUrl(activeMatter?.intake_url);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-sm text-gray-500">{t('journey.loading')}</div>
      </div>
    );
  }

  // A tracking row can confirm purchase before reconciliation creates the
  // portal matter, so keep that state distinct from an account with no order.
  if (!hasMatter) {
    const pendingSetup = purchaseStatus === 'purchased';
    const purchaseUnavailable = purchaseStatus === 'unavailable';
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-lg font-black text-gray-900">{t('dashboard.title')}</h1>
          <p className="text-xs text-gray-500">{t('dashboard.subtitle')}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-10 text-center">
          <span className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </span>
          <h2 className="text-base font-black text-gray-900 mt-4">
            {pendingSetup
              ? t('journey.purchasePending.title')
              : purchaseUnavailable
                ? t('journey.purchaseUnavailable.title')
                : t('journey.noMatter.title')}
          </h2>
          <p className="text-sm text-gray-500 mt-1.5 max-w-md mx-auto leading-relaxed">
            {pendingSetup
              ? t('journey.purchasePending.body')
              : purchaseUnavailable
                ? t('journey.purchaseUnavailable.body')
                : t('journey.noMatter.body')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            {purchaseStatus === 'none' && (
              <Link
                to="/services"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-black bg-gray-900 text-white hover:bg-gray-700 transition-colors"
              >
                {t('journey.noMatter.cta')}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            <Link
              to="/client/genie"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-black bg-white text-gray-700 border border-gray-200 hover:border-gray-300 transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              {t('journey.askGenie')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Multi-matter accounts pick which service this page describes. */}
      <MatterSelector
        matters={matters}
        selectedMatterId={selectedMatterId}
        onSelect={selectMatter}
      />

      {/* ── Questionnaire call to action ──
          The single highest-value block on the page: if the client owes a
          questionnaire, this is the one thing they came to do. It stays at the
          top and unmissable. */}
      {owesQuestionnaire && (
        <div className="bg-[#00cfff]/5 border border-[#00cfff]/25 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#00cfff] flex items-center justify-center flex-shrink-0">
            <ClipboardList className="w-5 h-5 text-black" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-black text-gray-900">
              {t('journey.questionnaire.title')}
            </p>
            <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
              {questionnaireUrl
                ? t('journey.questionnaire.body')
                : t('journey.questionnaire.unavailable')}
            </p>
          </div>
          <div className="flex flex-col items-stretch sm:items-end gap-1.5 flex-shrink-0">
            {questionnaireUrl && (
              <a
                href={questionnaireUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-[#00cfff] text-black text-sm font-black px-4 py-2.5 rounded-lg hover:bg-[#00b8e6] transition-colors no-underline"
              >
                <ExternalLink className="w-4 h-4" />
                {t('journey.questionnaire.cta')}
              </a>
            )}
            {/* The form is answered on Clio Draft, which this app cannot
                observe — so the client tells us here instead. Staff see the
                resulting timestamp in the workbench. */}
            <MarkIntakeDone
              matterId={activeMatter?.id}
              submittedAt={activeMatter?.intake_submitted_at}
              className="self-end"
            />
          </div>
        </div>
      )}

      {/* ── Key matter details ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard
          label={t('journey.currentStage')}
          value={currentStageShort}
          icon={Route}
          accent="bg-cyan-100"
        />
        <StatCard
          label={t('journey.serviceName')}
          value={activeMatter?.service_name ?? activeMatter?.matter_type ?? '—'}
          icon={Briefcase}
          accent="bg-amber-100"
        />
        <StatCard
          label={t('journey.documents.intake')}
          value={intakeStatus}
          icon={FileText}
          accent="bg-emerald-100"
        />
      </div>

      {/* ── Two-column layout ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Left: Journey progress + next steps */}
        <div className="xl:col-span-2 flex flex-col gap-4">
          {/* Journey progress */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h2 className="text-base font-black text-gray-900">{t('journey.progress')}</h2>
              <Link
                to="/client/journey"
                className="flex items-center gap-1 text-sm font-bold text-[#009ab8] hover:text-[#007a94] cursor-pointer transition-colors"
              >
                {t('journey.viewAll')} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="px-4 py-4">
              {timeline.length === 0 ? (
                <p className="text-sm text-gray-400">{t('journey.noMatter')}</p>
              ) : (
                <div className="flex items-center gap-1 overflow-x-auto pb-2">
                  {timeline.map((step, i) => (
                    <div key={step.name} className="flex items-center gap-1 flex-shrink-0">
                      <div
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${stageStepClass(
                          step.status === 'current',
                          step.status === 'completed'
                        )}`}
                      >
                        {step.status === 'completed' && <CheckCircle className="w-3.5 h-3.5" />}
                        {step.status === 'current' && (
                          <span className="w-1.5 h-1.5 bg-[#00cfff] rounded-full animate-pulse" />
                        )}
                        {step.status === 'upcoming' && (
                          <span className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
                        )}
                        <span className="hidden sm:inline">{t(stageLabelKey(step.name))}</span>
                        <span className="sm:hidden">{i + 1}</span>
                      </div>
                      {i < timeline.length - 1 && (
                        <div
                          className={`w-4 h-px flex-shrink-0 ${
                            step.status === 'completed' ? 'bg-emerald-300' : 'bg-gray-200'
                          }`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* What happens next — the primary action lives here and ONLY here.
              It used to also appear in Quick Actions and in the Genie Team
              card, so "Ask the Genie" was three identical buttons on one
              screen. "Request a Callback" was two. */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h2 className="text-base font-black text-gray-900">{t('journey.whatNext')}</h2>
            </div>
            <div className="px-4 py-4 flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-[#00cfff]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Clock className="w-3.5 h-3.5 text-[#009ab8]" />
                </span>
                <p className="text-sm font-bold text-gray-900 leading-relaxed">
                  {t(nextStepKey)}
                </p>
              </div>
              <Link
                to="/client/genie"
                className="flex items-center justify-center gap-2 bg-[#00cfff] text-black text-sm font-black px-4 py-2.5 rounded-lg hover:bg-[#00b8e6] transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                {t('journey.askGenie')}
              </Link>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-4">
          {/* Missing information */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h2 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-orange-500" />{' '}
                {t('journey.missingInfo.dashboardTitle')}
              </h2>
            </div>
            <div className="px-4 py-4">
              {missingInfo.length === 0 ? (
                <div className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-sm font-bold">{t('journey.missingInfo.none')}</span>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-col gap-1.5">
                    {missingInfo.map((m) => {
                      const isSubmitted = m.status === 'submitted';
                      return (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-2 text-sm"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                isSubmitted ? 'bg-sky-500' : 'bg-red-500'
                              }`}
                            />
                            <span
                              className={`truncate font-medium ${
                                isSubmitted ? 'text-gray-700' : 'text-red-700 font-semibold'
                              }`}
                            >
                              {m.item}
                            </span>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider flex-shrink-0 ${
                              isSubmitted
                                ? 'bg-sky-50 text-sky-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {isSubmitted ? 'In Review' : 'Needs Details'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <Link
                    to="/client/documents"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#00708a] hover:text-black transition-colors pt-2 border-t border-gray-100 mt-1"
                  >
                    <span>View & respond in Documents</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Quick actions. Secondary navigation only.
              The questionnaire link was removed from here because it already
              has a full-width banner at the top of the page, and "Ask the
              Genie" was removed because it is the primary CTA directly above.
              What remains is three destinations reachable nowhere else on this
              screen. */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h2 className="text-sm font-black text-gray-900">
                {t('journey.quickActions.title')}
              </h2>
            </div>
            <div className="px-4 py-3 flex flex-col gap-1">
              <Link
                to="/client/callback"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Phone className="w-4 h-4 text-amber-500 flex-shrink-0" />
                {t('journey.quickActions.call')}
              </Link>
              <Link
                to="/client/documents"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <FileText className="w-4 h-4 text-blue-500 flex-shrink-0" />
                {t('journey.documents.title')}
              </Link>
              <a
                href="https://clients.clio.com/login"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                {t('journey.quickActions.clio')}
              </a>
            </div>
          </div>

          {/* ── Removed: the "Your Genie Team" card ──
              It duplicated the "Handled By" stat card immediately above it, and
              then repeated both Quick Actions as outlined buttons. It also
              rendered the hardcoded initials "GG" — the founder's — as though
              they were a specific assigned person, next to a name that said
              "Your Genie Team" anyway.

              The anonymity reasoning that card documented still holds and is
              preserved in git history: the client is not shown
              `matters.assigned_staff_id` or `consumer_status.assigned_concierge`,
              and the `staff` table has no client-read policy, so no real person
              can be resolved for a client to see. Nothing readable was lost by
              removing the card — the sidebar keeps "Ask the Genie" and "Request
              a Call" one click away on every page. */}
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
