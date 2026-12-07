interface JourneyStepsSectionProps {
  serviceLabel?: string;
  className?: string;
  /** Name of the package already chosen, if any. Drives completion state. */
  selectedPackageName?: string | null;
  /** How many documents the customer has already chosen. */
  documentCount?: number;
  /** Opens the review & checkout step. Only called when steps 1 and 2 are done. */
  onReview?: () => void;
}

interface JourneyStep {
  num: number;
  icon: string;
  title: string;
  body: string;
  detail: string;
  action: string;
  target: string;
}

const STEPS: JourneyStep[] = [
  {
    num: 1,
    icon: 'ri-heart-3-line',
    title: 'Choose Your Genie',
    body: 'Pick the level of support that feels right for you.',
    detail: 'Every package includes complete preparation of the documents in your agreed scope.',
    action: 'Choose Your Genie',
    target: 'packages',
  },
  {
    num: 2,
    icon: 'ri-file-list-3-line',
    title: 'Tell Us What You Need',
    body: 'Choose your documents and share your information.',
    detail:
      'You select the forms yourself, then tell us what we need to prepare them. We never choose forms for you.',
    action: 'Choose Your Documents',
    target: 'form-library',
  },
  {
    num: 3,
    icon: 'ri-cup-line',
    title: 'Let Genie Handle the Paperwork',
    body: 'Review your order, check out securely, and we get to work.',
    detail:
      'You approve every draft and sign what the court requires. Then we prepare, review, and assist with filing.',
    action: 'Review & Checkout',
    target: 'form-library',
  },
];

const JourneyStepsSection = ({
  serviceLabel,
  className = '',
  selectedPackageName = null,
  documentCount = 0,
  onReview,
}: JourneyStepsSectionProps) => {
  const hasPackage = Boolean(selectedPackageName);
  const hasDocuments = documentCount > 0;
  const reviewReady = hasPackage && hasDocuments;
  const currentStep = reviewReady ? 3 : hasPackage ? 2 : 1;

  const scrollToId = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - 88;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  const handleStepAction = (step: JourneyStep) => {
    if (step.num === 3) {
      if (reviewReady && onReview) {
        onReview();
        return;
      }
      scrollToId(hasPackage ? 'form-library' : 'packages');
      return;
    }
    scrollToId(step.target);
  };

  const stepStatus = (stepNumber: number, isActive: boolean, isComplete: boolean) => {
    if (isActive) return "You're here";
    if (isComplete) return 'Completed';
    return null;
  };

  const buttonNote = (stepNumber: number) => {
    if (stepNumber === 1) {
      return hasPackage ? 'Your package is saved on this page.' : 'Start here — pick your support level.';
    }
    if (stepNumber === 2) {
      return hasDocuments
        ? `${documentCount} document${documentCount === 1 ? '' : 's'} chosen so far.`
        : 'Choose the forms you have decided to file.';
    }
    return reviewReady
      ? 'Everything is ready — review, sign, and pay securely.'
      : 'Available once Steps 1 and 2 are complete.';
  };

  return (
    <section
      id="how-it-works"
      className={`w-full bg-white px-4 sm:px-6 lg:px-10 pt-12 pb-14 sm:pt-14 sm:pb-16 ${className}`}
    >
      <div className="max-w-6xl mx-auto">
        {/* Heading */}
        <div className="max-w-3xl mx-auto text-center mb-8 sm:mb-10">
          <p className="text-[10px] font-black tracking-[0.22em] uppercase text-[#009ab8] mb-2.5">
            How it works
          </p>
          <h2 className="text-[26px] sm:text-4xl lg:text-[44px] font-black text-gray-900 leading-[1.12] tracking-tight">
            Getting Started Is as Easy as 1, 2, 3.
          </h2>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed mt-3">
            Three simple steps. We&apos;ll take care of the paperwork.
          </p>
          <p className="text-xs text-gray-500 leading-relaxed mt-2 max-w-xl mx-auto">
            You stay in charge of every decision
            {serviceLabel ? ` in your ${serviceLabel}` : ''}. We handle the paperwork around it.
          </p>
        </div>

        {/* Steps */}
        <ol className="list-none flex flex-col md:grid md:grid-cols-3 md:gap-6 md:items-stretch">
          {STEPS.map((step, index) => {
            const isLast = index === STEPS.length - 1;
            const isActive = step.num === currentStep;
            const isComplete =
              (step.num === 1 && hasPackage) || (step.num === 2 && hasDocuments);

            return (
              <li key={step.num} className="relative flex flex-col min-w-0">
                <div
                  className={`relative flex flex-1 flex-col rounded-2xl border-2 px-4 py-4 sm:px-5 sm:py-5 transition-colors ${
                    isActive
                      ? 'border-[#00cfff] bg-[#f1fdff]'
                      : isComplete
                        ? 'border-[#00cfff]/40 bg-white'
                        : 'border-gray-100 bg-white'
                  }`}
                >
                  {/* Small service icon, kept secondary to the number */}
                  <div className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-gray-900">
                    <i className={`${step.icon} text-sm text-[#00cfff]`}></i>
                  </div>

                  {/* Number badge + title */}
                  <div className="flex items-start gap-3.5 pr-12">
                    <div className="relative flex-shrink-0">
                      <span
                        className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center rounded-xl bg-[#00cfff] text-black font-black leading-none tracking-tight text-[30px] sm:text-[34px]"
                        aria-hidden="true"
                      >
                        {step.num}
                      </span>
                      {isComplete && (
                        <span className="absolute -top-1.5 -right-1.5 w-6 h-6 flex items-center justify-center rounded-full bg-gray-900 border-2 border-white">
                          <i className="ri-check-line text-[#00cfff] text-xs font-black"></i>
                        </span>
                      )}
                      <span className="sr-only">Step {step.num} of 3</span>
                    </div>

                    <div className="min-w-0 flex-1 pt-0.5">
                      <h3 className="text-base sm:text-lg font-black text-gray-900 leading-snug">
                        {step.title}
                      </h3>
                      {stepStatus(step.num, isActive, isComplete) && (
                        <span
                          className={`inline-flex items-center gap-1 mt-1.5 text-[9px] font-black uppercase tracking-[0.12em] whitespace-nowrap ${
                            isActive ? 'text-[#007d94]' : 'text-gray-400'
                          }`}
                        >
                          {isActive && <i className="ri-map-pin-2-fill text-[9px]"></i>}
                          {isComplete && !isActive && <i className="ri-check-line text-[9px]"></i>}
                          {stepStatus(step.num, isActive, isComplete)}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm font-semibold text-gray-800 leading-relaxed mt-3.5">
                    {step.body}
                  </p>
                  <p className="text-xs text-gray-500 leading-relaxed mt-1.5">{step.detail}</p>

                  <div className="mt-auto pt-4">
                    {step.num === 3 ? (
                      <button
                        type="button"
                        onClick={() => handleStepAction(step)}
                        className={`w-full inline-flex items-center justify-between gap-2 rounded-md px-4 py-3 text-sm font-black whitespace-nowrap cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[#00cfff] text-gray-900 hover:bg-[#00b8e6]'
                            : 'bg-gray-900 text-white hover:bg-gray-800'
                        }`}
                      >
                        {step.action}
                        <i className="ri-arrow-right-line text-base"></i>
                      </button>
                    ) : (
                      <a
                        href={`#${step.target}`}
                        onClick={(event) => {
                          event.preventDefault();
                          scrollToId(step.target);
                        }}
                        className={`w-full inline-flex items-center justify-between gap-2 rounded-md px-4 py-3 text-sm font-black whitespace-nowrap cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[#00cfff] text-gray-900 hover:bg-[#00b8e6]'
                            : 'bg-gray-900 text-white hover:bg-gray-800'
                        }`}
                      >
                        {step.action}
                        <i className="ri-arrow-right-line text-base"></i>
                      </a>
                    )}
                    <p className="text-[10px] text-gray-400 leading-relaxed mt-2">
                      {buttonNote(step.num)}
                    </p>
                  </div>
                </div>

                {/* Mobile connector */}
                {!isLast && (
                  <div className="md:hidden flex flex-col items-center py-1.5" aria-hidden="true">
                    <span className="w-px h-3 bg-[#00cfff]/60"></span>
                    <span className="w-7 h-7 flex items-center justify-center rounded-full bg-[#00cfff] my-0.5">
                      <i className="ri-arrow-down-line text-gray-900 text-sm font-bold"></i>
                    </span>
                    <span className="w-px h-3 bg-[#00cfff]/60"></span>
                  </div>
                )}

                {/* Desktop connector */}
                {!isLast && (
                  <div
                    className="hidden md:flex absolute top-[42px] -right-[24px] z-10 w-6 h-6 items-center justify-center rounded-full bg-[#00cfff]"
                    aria-hidden="true"
                  >
                    <i className="ri-arrow-right-line text-gray-900 text-sm font-bold"></i>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {/* Clarification + CTA */}
        <div className="mt-8 flex flex-col lg:flex-row items-center justify-between gap-4 rounded-2xl bg-gray-900 px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex items-start gap-3">
            <i className="ri-edit-circle-line text-[#00cfff] text-base mt-0.5 flex-shrink-0"></i>
            <p className="text-xs text-white/70 leading-relaxed max-w-2xl">
              You review and approve every document we prepare and complete any signatures the court
              requires. These three steps explain how to hire Genie — the general stages of a
              California court case are explained further down the page.
            </p>
          </div>
          <a
            href="#packages"
            onClick={(event) => {
              event.preventDefault();
              scrollToId('packages');
            }}
            className="inline-flex items-center justify-center gap-2 bg-[#00cfff] text-gray-900 font-black text-sm px-7 py-3.5 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors flex-shrink-0 w-full sm:w-auto"
          >
            Get Started With Genie
            <i className="ri-arrow-right-line"></i>
          </a>
        </div>
      </div>
    </section>
  );
};

export default JourneyStepsSection;