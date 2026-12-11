import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CheckCircle, ClipboardList, Route } from 'lucide-react';
import { useClientJourney } from '@/hooks/useClientJourney';
import MatterSelector from '../components/MatterSelector';
import { StepRow } from '../components/StepRow';
import { safeIntakeUrl } from '@/lib/intake-url';
import MarkIntakeDone from '../MarkIntakeDone';
import {
  PREPARATION_BAND,
  completedTimelineCount,
  stageDescriptionKey,
  stageLabelKey,
} from '@/lib/journey-status';

/**
 * The questionnaire call to action, attached to the Genie Discovery step.
 *
 * Same three states the dashboard already distinguishes, driven by the same
 * two shared helpers rather than a re-derived condition:
 *   • needsQuestionnaire true + a valid stored URL → open the link
 *   • needsQuestionnaire true + no/invalid URL   → pending, nothing to click
 *   • needsQuestionnaire false                   → submitted, link withdrawn
 *
 * `safeIntakeUrl` runs before the URL ever reaches the DOM. The value can
 * arrive from Make.com or a dashboard edit, not only from the workbench, so
 * the client does not assume the admin side was the only way in.
 */
const DiscoveryWidget = ({
  state,
  questionnaireUrl,
  matterId,
  intakeSubmittedAt,
}: {
  state: 'available' | 'pending' | 'done';
  questionnaireUrl: string | null;
  matterId: string | null;
  intakeSubmittedAt: string | null;
}) => {
  const { t } = useTranslation();

  if (state === 'done') {
    return (
      <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
        <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
        <div className="min-w-0">
          <p className="text-[0.95rem] font-black text-emerald-800">
            {t('journey.questionnaire.doneTitle')}
          </p>
          <p className="text-[0.8rem] text-emerald-700 leading-relaxed mt-0.5">
            {t('journey.questionnaire.doneBody')}
          </p>
        </div>
      </div>
    );
  }

  if (state === 'pending' || !questionnaireUrl) {
    return (
      <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3">
        <ClipboardList className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="min-w-0">
          <p className="text-[0.95rem] font-black text-amber-800">
            {t('journey.questionnaire.pendingTitle')}
          </p>
          <p className="text-[0.8rem] text-amber-700 leading-relaxed mt-0.5">
            {t('journey.questionnaire.pendingBody')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-lg border border-[#00cfff]/30 bg-[#00cfff]/[0.06] p-3">
      <div className="flex items-start gap-2.5">
        <ClipboardList className="w-4 h-4 text-[#009ab8] flex-shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="text-[0.95rem] font-black text-gray-900">
            {t('journey.questionnaire.title')}
          </p>
          <p className="text-[0.8rem] text-gray-600 leading-relaxed mt-0.5">
            {t('journey.questionnaire.body')}
          </p>
          {/* The link itself, so the client can see where it goes before
              clicking — this is what "cover the intake url" means. */}
          <p className="mt-1.5 text-13px text-gray-400 font-medium break-all">
            {questionnaireUrl}
          </p>
        </div>
      </div>
      <a
        href={questionnaireUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2.5 inline-flex items-center justify-center gap-1.5 w-full sm:w-auto bg-[#00cfff] text-black text-xs font-black px-3.5 py-2 rounded-lg hover:bg-[#00b8e6] transition-colors no-underline"
      >
        {t('journey.questionnaire.cta')}
      </a>
      {/* The client cannot reach the third-party form's own receipt, so the app
          has to be the place they say they finished. Hidden once they have, and
          once staff records Genie Received — at which point `state` is 'done'
          and this widget is not rendered at all. */}
      {!intakeSubmittedAt && (
        <MarkIntakeDone matterId={matterId} className="mt-2" />
      )}
    </div>
  );
};

const ClientJourney = () => {
  const { t } = useTranslation();
  const {
    loading,
    initialLoading,
    timeline,
    currentStep,
    hasMatter,
    purchaseStatus,
    needsQuestionnaire,
    statusLog,
    activeMatter,
    matters,
    selectedMatterId,
    selectMatter,
  } = useClientJourney();

  // The banner names the last completed stage; this is the one to work on next.
  // Absent once every stage is done, so the line is simply not rendered.
  const nextStepName = timeline.find((step) => step.isNext && step.status !== 'completed')?.name;

  // safeIntakeUrl runs here, once, on the matter the page already loaded. The
  // widget used to call useClientJourney() itself, which doubled the five
  // Supabase round trips the hook makes and gave the widget a second loading
  // state that could disagree with the page around it.
  const questionnaireUrl = safeIntakeUrl(activeMatter?.intake_url);

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-sm text-gray-500">{t('journey.loading')}</div>
      </div>
    );
  }

  // A purchase may arrive before its portal matter is reconciled. Do not show
  // a journey until the actual matter exists.
  if (!hasMatter) {
    const pendingSetup = purchaseStatus === 'purchased';
    const purchaseUnavailable = purchaseStatus === 'unavailable';
    return (
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-lg font-black text-gray-900">{t('journey.title')}</h1>
          <p className="text-xs text-gray-500">{t('journey.subtitle')}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-10 text-center">
          <span className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
            <Route className="w-6 h-6" />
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
          {purchaseStatus === 'none' && (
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
        <h1 className="text-lg font-black text-gray-900">{t('journey.title')}</h1>
        <p className="text-xs text-gray-500">{t('journey.subtitle')}</p>
      </div>

      {/* Multi-matter accounts pick which service this page describes. */}
      <MatterSelector
        matters={matters}
        selectedMatterId={selectedMatterId}
        onSelect={selectMatter}
      />

      {/* ── Current stage highlight ── */}
      {currentStep && (
        <div className="bg-[#00cfff]/5 border border-[#00cfff]/20 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-full bg-[#00cfff] flex items-center justify-center flex-shrink-0">
              <CheckCircle className="w-5 h-5 text-black" />
            </span>
            <div className="min-w-0">
              {/* Same treatment as the stage rows: heading +12%, captions +20%. */}
              <p className="text-[0.9rem] font-bold uppercase tracking-wider text-[#009ab8]">
                {t('journey.currentStage')}
              </p>
              <p className="text-[1.25rem] font-black text-gray-900">
                {t(stageLabelKey(currentStep.name))}
              </p>
              <p className="text-[1.05rem] text-gray-600 mt-0.5">
                {t(stageDescriptionKey(currentStep.name))}
              </p>
              {/* Names the stage to work on, which is always ahead of the one
                  above — that gap is the whole point of the two being separate. */}
              {nextStepName && (
                <p className="text-[0.95rem] text-[#009ab8] font-bold mt-2">
                  {t('journey.nextStage')}: {t(stageLabelKey(nextStepName))}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Timeline ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-gray-100">
          <h2 className="text-base font-black text-gray-900">{t('journey.timeline')}</h2>
          {timeline.length > 0 && (
            <p className="text-xs font-bold text-[#187D88]">
              {t('journey.stagesComplete', {
                completed: completedTimelineCount(timeline),
                total: timeline.length,
              })}
            </p>
          )}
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
                  <StepRow
                    step={step}
                    isLast={i === timeline.length - 1}
                    // The widget lives on the Discovery step, and only once
                    // Discovery has been recorded at all — before that there is
                    // no link and no reason to mention one. `needsQuestionnaire`
                    // is the shared condition: true → open it, false → done.
                    discoveryWidget={
                      step.name === 'Genie Discovery' && statusLog.has('Genie Discovery') ? (
                        <DiscoveryWidget
                          state={needsQuestionnaire ? 'available' : 'done'}
                          questionnaireUrl={questionnaireUrl}
                          matterId={activeMatter?.id ?? null}
                          intakeSubmittedAt={activeMatter?.intake_submitted_at ?? null}
                        />
                      ) : undefined
                    }
                  />
                </Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientJourney;
