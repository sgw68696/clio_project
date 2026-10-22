import { useTranslation } from 'react-i18next';
import { CheckCircle } from 'lucide-react';
import { prettyDate } from '@/lib/client-journey';
import {
  stageDescriptionKey,
  stageLabelKey,
  type TimelineStatus,
  type TimelineStep,
} from '@/lib/journey-status';

const stepColors: Record<
  TimelineStatus,
  { bg: string; text: string; border: string }
> = {
  completed: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  current: { bg: 'bg-[#00cfff]/10', text: 'text-cyan-700', border: 'border-[#00cfff]/40' },
  upcoming: { bg: 'bg-gray-50', text: 'text-gray-400', border: 'border-gray-200' },
};

export interface StepRowProps {
  step: TimelineStep;
  isLast: boolean;
  /**
   * The questionnaire widget, rendered inside the Genie Discovery card. Passed
   * in rather than read here so this component stays presentational.
   */
  discoveryWidget?: React.ReactNode;
}

/**
 * One row of the client journey timeline. Shared by My Journey (with the
 * Discovery widget attached) and the service detail page, so both render the
 * nine stages identically.
 */
export const StepRow = ({ step, isLast, discoveryWidget }: StepRowProps) => {
  const { t } = useTranslation();
  const colors = stepColors[step.status];
  const date = prettyDate(step.date);

  return (
    <div className="flex gap-4">
      {/* Left: line + dot */}
      <div className="flex flex-col items-center flex-shrink-0">
        <div
          className={`w-4 h-4 rounded-full flex-shrink-0 mt-1 ${
            step.status === 'completed'
              ? 'bg-emerald-500'
              : step.status === 'current'
                ? 'bg-[#00cfff] ring-4 ring-[#00cfff]/20'
                : 'bg-gray-300'
          }`}
        >
          {step.status === 'completed' && <CheckCircle className="w-4 h-4 text-white" />}
        </div>
        {!isLast && (
          <div
            className={`w-px flex-1 min-h-[40px] ${
              step.status === 'completed' ? 'bg-emerald-300' : 'bg-gray-200'
            }`}
          ></div>
        )}
      </div>

      {/* Right: content */}
      <div className={`flex-1 pb-6 ${isLast ? 'pb-0' : ''}`}>
        <div
          className={`rounded-lg border ${colors.border} ${colors.bg} p-4 ${
            step.status === 'current' ? 'ring-1 ring-[#00cfff]/20' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            {/* Heading 0.875rem -> 0.95rem. Explicit px/rem rather than a Tailwind
                token because the portal scale (index.css `.portal-scope`) has to
                stay exactly one notch down for every other page; this is a
                deliberate local exception on the status widgets. */}
            <p className={`text-[0.95rem] font-black ${colors.text}`}>
              {t(stageLabelKey(step.name))}
            </p>
            {date && <span className="text-14px text-gray-400 font-medium">{date}</span>}
          </div>
          {/* Caption 0.75rem -> 0.8rem. The step heading, this caption and the
              status chips were previously 14 / 12 / 13px, so the chips nearly
              matched the heading and the caption sat below them. The order is
              now 15.2 / 12.8 / 13px, which reads correctly top to bottom. */}
          <p className="text-[0.8rem] text-gray-600 mt-1">
            {t(stageDescriptionKey(step.name))}
          </p>
          {step.awaitingInfo && (
            <span className="inline-flex items-center gap-1 mt-2 text-14px font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
              {t('journey.awaitingYourInfo')}
            </span>
          )}
          {step.isNext && step.status !== 'completed' && (
            <span className="inline-flex items-center gap-1 mt-2 text-14px font-bold text-[#009ab8] bg-[#00cfff]/10 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 bg-[#00cfff] rounded-full animate-pulse"></span>
              {t('journey.nextStage')}
            </span>
          )}
          {step.status === 'current' && !step.isNext && (
            <span className="inline-flex items-center gap-1 mt-2 text-14px font-bold text-[#009ab8] bg-[#00cfff]/10 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 bg-[#00cfff] rounded-full animate-pulse"></span>
              {t('journey.inProgress')}
            </span>
          )}
          {step.status === 'completed' && (
            <span className="inline-flex items-center gap-1 mt-2 text-14px font-bold text-emerald-600">
              <CheckCircle className="w-3 h-3" />
              {t('journey.completed')}
            </span>
          )}
          {/* The link the client needs, attached to the stage that produced it. */}
          {discoveryWidget}
        </div>
      </div>
    </div>
  );
};
