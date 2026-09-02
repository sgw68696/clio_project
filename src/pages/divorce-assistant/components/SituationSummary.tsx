import type { QuizAnswer } from '../types';
import { QUESTIONS } from '../data';

interface SituationSummaryProps {
  answers: QuizAnswer[];
}

// ─── Human-readable label maps ────────────────────────────────────────────────

const GOAL_LABELS: Record<string, string> = {
  start: 'start the divorce process',
  respond: 'respond to a divorce filing',
  finalize: 'finalize an existing case',
  unsure: 'understand your options',
};

const CONTESTED_BULLETS: Record<string, string> = {
  yes: 'You and your spouse agree on everything — this is an uncontested divorce',
  mostly: 'You and your spouse agree on most things but still have a few details to work out',
  no: 'There are key issues you and your spouse still disagree on',
  unsure: 'You\'re still figuring out where you and your spouse stand on the major issues',
};

const CHILDREN_BULLETS: Record<string, string> = {
  yes: 'You have minor children involved, so custody and support documents will be needed',
  no: 'No minor children are involved, which simplifies the process',
  adult: 'Your children are adults, so no custody or support forms are required',
};

const ASSETS_BULLETS: Record<string, string> = {
  yes_property: 'You share real estate or property that will need to be addressed in the agreement',
  yes_other: 'You have shared accounts, vehicles, or debts that need to be divided',
  minimal: 'You have minimal shared assets, which keeps things straightforward',
  no: 'You have no shared assets, which simplifies the financial side significantly',
};

const TIMELINE_BULLETS: Record<string, string> = {
  asap: 'You want to move forward as quickly as possible',
  few_months: 'You\'re planning to complete this within the next few months',
  no_rush: 'You want to take your time and make sure everything is done correctly',
  unsure: 'You haven\'t set a specific timeline yet',
};

const buildSummaryBullets = (answers: QuizAnswer[]): string[] => {
  const bullets: string[] = [];

  const contested = answers.find((a) => a.questionId === 'contested')?.value;
  const children = answers.find((a) => a.questionId === 'children')?.value;
  const assets = answers.find((a) => a.questionId === 'assets')?.value;
  const timeline = answers.find((a) => a.questionId === 'timeline')?.value;

  if (contested && CONTESTED_BULLETS[contested]) {
    bullets.push(CONTESTED_BULLETS[contested]);
  }
  if (children && CHILDREN_BULLETS[children]) {
    bullets.push(CHILDREN_BULLETS[children]);
  }
  if (assets && ASSETS_BULLETS[assets]) {
    bullets.push(ASSETS_BULLETS[assets]);
  }
  if (timeline && TIMELINE_BULLETS[timeline]) {
    bullets.push(TIMELINE_BULLETS[timeline]);
  }

  return bullets;
};

const getGoalLabel = (answers: QuizAnswer[]): string => {
  const goal = answers.find((a) => a.questionId === 'goal')?.value;
  return goal ? (GOAL_LABELS[goal] ?? 'move forward with your divorce') : 'move forward with your divorce';
};

const SituationSummary = ({ answers }: SituationSummaryProps) => {
  if (!answers.length) return null;

  const goalLabel = getGoalLabel(answers);
  const bullets = buildSummaryBullets(answers);

  if (!bullets.length) return null;

  return (
    <div className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 md:p-7">
      {/* Section label */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
          <i className="ri-user-heart-line text-[#00cfff] text-base"></i>
        </div>
        <p className="text-xs font-black tracking-widest text-[#00cfff] uppercase">
          Your Situation
        </p>
      </div>

      {/* Headline */}
      <h3 className="text-lg font-black text-gray-900 mb-1 leading-snug">
        Here&apos;s What We Understand About Your Situation
      </h3>

      {/* Intro line */}
      <p className="text-sm text-gray-500 mb-5 leading-relaxed">
        You&apos;re looking to{' '}
        <strong className="text-gray-700 font-semibold">{goalLabel}</strong> where:
      </p>

      {/* Dynamic bullets */}
      <ul className="flex flex-col gap-3 mb-6">
        {bullets.map((bullet) => (
          <li key={bullet} className="flex items-start gap-3 text-sm text-gray-700 leading-relaxed">
            <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
              <i className="ri-checkbox-circle-fill text-[#00cfff] text-base"></i>
            </div>
            <span>{bullet}</span>
          </li>
        ))}
      </ul>

      {/* Transition line */}
      <div className="pt-4 border-t border-gray-100">
        <p className="text-sm font-semibold text-gray-800 flex items-center gap-2">
          <i className="ri-arrow-right-circle-line text-[#00cfff] text-base"></i>
          Based on this, here&apos;s the best way to move forward:
        </p>
      </div>
    </div>
  );
};

export default SituationSummary;
