interface CheckoutProgressProps {
  active: 'genie' | 'documents' | 'checkout';
  className?: string;
  /** Tighter sizing for use inside the checkout modal. */
  compact?: boolean;
}

interface ProgressStep {
  id: CheckoutProgressProps['active'];
  number: string;
  label: string;
  href: string | null;
}

const STEPS: ProgressStep[] = [
  { id: 'genie', number: '1', label: 'Choose Your Genie', href: '#packages' },
  { id: 'documents', number: '2', label: 'Select Your Documents', href: '#form-library' },
  { id: 'checkout', number: '3', label: 'Review & Checkout', href: null },
];

const CheckoutProgress = ({ active, className = '', compact = false }: CheckoutProgressProps) => {
  const activeIndex = STEPS.findIndex((step) => step.id === active);

  return (
    <div className={`w-full ${className}`}>
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 list-none">
        {STEPS.map((step, index) => {
          const isActive = index === activeIndex;
          const isDone = index < activeIndex;
          const canRevisit = isDone && Boolean(step.href);

          const card = (
            <div
              className={`h-full rounded-xl border transition-colors ${
                compact ? 'px-3 py-3' : 'px-4 py-4 sm:px-5 sm:py-5'
              } ${
                isActive
                  ? 'bg-[#f1fdff] border-[#00cfff]'
                  : isDone
                    ? 'bg-white border-[#00cfff]/40'
                    : 'bg-white border-gray-200'
              } ${canRevisit ? 'hover:border-[#00cfff]' : ''}`}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={`relative flex-shrink-0 flex items-center justify-center rounded-lg font-black leading-none text-gray-900 ${
                    compact ? 'w-9 h-9 text-[22px]' : 'w-12 h-12 text-[28px]'
                  } ${isActive || isDone ? 'bg-[#00cfff]' : 'bg-gray-100'}`}
                >
                  {step.number}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={`font-black leading-snug ${
                      compact ? 'text-xs' : 'text-sm'
                    } ${isDone || isActive ? 'text-gray-900' : 'text-gray-600'}`}
                  >
                    {step.label}
                  </p>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-black uppercase tracking-wider text-gray-900 whitespace-nowrap">
                      <i className="ri-map-pin-2-fill text-[9px] text-[#009ab8]"></i>
                      You&apos;re here
                    </span>
                  )}
                  {isDone && !isActive && (
                    <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-black uppercase tracking-wider text-[#009ab8] whitespace-nowrap">
                      <i className="ri-check-line text-[9px] font-black"></i>
                      Completed
                    </span>
                  )}
                </div>
              </div>
            </div>
          );

          return (
            <li key={step.id} className="min-w-0">
              {canRevisit ? (
                <a
                  href={step.href ?? '#'}
                  className="block h-full cursor-pointer"
                  aria-label={`Go back to step ${step.number}: ${step.label}`}
                >
                  {card}
                </a>
              ) : (
                card
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default CheckoutProgress;