interface StickyJourneyBarProps {
  packageLabel: string | null;
  hasDocuments: boolean;
  onReview: () => void;
  /**
   * Pass true while the product catalog is loading or errored.
   * Disables the "Review & Checkout" button so users cannot open the
   * modal before the catalog state is known.
   */
  catalogLoading?: boolean;
}

interface BarStep {
  num: number;
  label: string;
  href: string | null;
}

const BAR_STEPS: BarStep[] = [
  { num: 1, label: 'Choose Your Genie', href: '#packages' },
  { num: 2, label: 'Select Your Documents', href: '#form-library' },
  { num: 3, label: 'Review & Checkout', href: null },
];

/**
 * Shown once a package is chosen. Keeps the three purchasing steps visible and
 * lets the customer jump back to an earlier step without losing anything.
 */
const StickyJourneyBar = ({ packageLabel, hasDocuments, onReview, catalogLoading = false }: StickyJourneyBarProps) => {
  if (!packageLabel) return null;

  const currentStep = hasDocuments ? 3 : 2;
  const reviewDisabled = !hasDocuments || catalogLoading;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none">
      <div className="pointer-events-auto mx-auto w-full max-w-xl rounded-2xl bg-gray-900 border border-white/15 pl-3 pr-1.5 py-1.5 flex items-center gap-2 sm:gap-3">
        {/* 1-2-3 progress dots */}
        <ol className="flex items-center gap-1 list-none" aria-label="Your progress">
          {BAR_STEPS.map((step, index) => {
            const isActive = step.num === currentStep;
            const isDone = step.num < currentStep;

            const dot = (
              <span
                className={`w-8 h-8 flex items-center justify-center rounded-full text-[13px] font-black leading-none transition-colors ${
                  isDone
                    ? 'bg-[#00cfff] text-gray-900'
                    : isActive
                      ? 'bg-white text-gray-900 ring-2 ring-[#00cfff] ring-offset-2 ring-offset-gray-900'
                      : 'bg-white/15 text-white/70'
                }`}
              >
                {isDone ? <i className="ri-check-line text-[13px] font-black text-gray-900"></i> : step.num}
              </span>
            );

            return (
              <li key={step.num} className="flex items-center gap-1">
                {step.href ? (
                  <a
                    href={step.href}
                    className="flex items-center justify-center rounded-full cursor-pointer hover:opacity-80 transition-opacity"
                    aria-label={`Step ${step.num} of 3: ${step.label}${isDone ? ' (completed)' : ''}`}
                    aria-current={isActive ? 'step' : undefined}
                  >
                    {dot}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onReview}
                    disabled={reviewDisabled}
                    className="flex items-center justify-center rounded-full cursor-pointer hover:opacity-80 transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
                    aria-label={`Step 3 of 3: ${step.label}`}
                    aria-current={isActive ? 'step' : undefined}
                  >
                    {dot}
                  </button>
                )}
                {index < BAR_STEPS.length - 1 && (
                  <span
                    className={`w-2.5 h-px ${isDone ? 'bg-[#00cfff]' : 'bg-white/25'}`}
                    aria-hidden="true"
                  ></span>
                )}
              </li>
            );
          })}
        </ol>

        <button
          type="button"
          onClick={onReview}
          disabled={reviewDisabled}
          className="ml-auto flex-shrink-0 bg-[#00cfff] text-gray-900 text-[11px] font-black px-3 py-2 rounded-full whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {catalogLoading ? 'Loading…' : 'Review & Checkout'}
        </button>
      </div>
      <p className="hidden sm:block text-center text-[9px] font-semibold text-white/40 mt-1.5">
        {packageLabel} · kept with your documents
      </p>
    </div>
  );
};

export default StickyJourneyBar;