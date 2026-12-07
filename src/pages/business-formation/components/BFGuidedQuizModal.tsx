import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface BFGuidedQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Screen = 'intro' | 'questions' | 'result';

interface Answers {
  goal?: string;
  partners?: string;
  income?: string;
  handson?: string;
  speed?: string;
}

const QUESTIONS = [
  {
    id: 'goal',
    step: 1,
    question: 'What are you trying to do?',
    options: [
      { value: 'new', label: 'Start a new business' },
      { value: 'protect', label: 'Already running a business, need protection' },
      { value: 'unsure', label: 'Not sure yet' },
    ],
  },
  {
    id: 'partners',
    step: 2,
    question: 'Will you have partners or co-owners?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
    ],
  },
  {
    id: 'income',
    step: 3,
    question: 'How much do you expect to make in profit this year?',
    options: [
      { value: 'low', label: 'Less than $50,000' },
      { value: 'mid', label: '$50,000 – $150,000' },
      { value: 'high', label: '$150,000+' },
    ],
  },
  {
    id: 'handson',
    step: 4,
    question: 'How hands-on do you want to be?',
    options: [
      { value: 'full', label: 'I want you to handle everything' },
      { value: 'diy', label: "I'm okay doing some steps myself" },
    ],
  },
  {
    id: 'speed',
    step: 5,
    question: 'How quickly do you want this done?',
    options: [
      { value: 'asap', label: 'ASAP' },
      { value: 'weeks', label: 'Within a few weeks' },
      { value: 'exploring', label: 'Just exploring' },
    ],
  },
];

type PackageKey = 'foundation' | 'fullbuild' | 'empire';

const PACKAGES: Record<PackageKey, {
  name: string;
  price: string;
  tagline: string;
  desc: string;
  items: string[];
  highlight: boolean;
}> = {
  foundation: {
    name: "Business Formation — Genie, Let's Get Started",
    price: '$399',
    tagline: 'For simple, solo setups',
    desc: 'Everything you need to get your business legally formed and ready to operate — at the most accessible price.',
    items: [
      'Core formation documents prepared',
      'Operating Agreement or Bylaws',
      'Registered Agent designation',
      'EIN application guidance',
      'Step-by-step filing instructions',
      '48-hour turnaround',
    ],
    highlight: false,
  },
  fullbuild: {
    name: 'Business Formation — Genie Take This Off My Hands',
    price: '$649',
    tagline: 'Most popular — best value',
    desc: 'We prepare and file everything for you. Done correctly with no stress — the most popular choice for a reason.',
    items: [
      "Everything in Business Formation — Genie, Let's Get Started",
      'State filing service — we file for you',
      'Statement of Information',
      'Banking & Initial Resolutions',
      'Business license checklist',
      'Priority support',
    ],
    highlight: true,
  },
  empire: {
    name: 'Business Formation — Genie VIP',
    price: '$999',
    tagline: 'For advanced or multi-member businesses',
    desc: 'For multi-member businesses, S-Corp elections, and complex structures that need everything done right.',
    items: [
      'Everything in Business Formation — Genie Take This Off My Hands',
      'S-Corp Election (Form 2553)',
      'Multi-member Operating Agreement',
      'Buy-Sell Agreement template',
      'Membership Certificates',
      'Priority 24-hr turnaround',
    ],
    highlight: false,
  },
};

function getRecommendation(answers: Answers): { primary: PackageKey; showEmpireUpgrade: boolean } {
  const wantsFullService = answers.handson === 'full';
  const highIncome = answers.income === 'high' || answers.income === 'mid';
  const unsure = answers.goal === 'unsure';
  const hasPartners = answers.partners === 'yes';
  const diy = answers.handson === 'diy';
  const lowIncome = answers.income === 'low';

  const showEmpireUpgrade = hasPartners || answers.income === 'high';

  if (wantsFullService || highIncome || unsure) {
    return { primary: 'fullbuild', showEmpireUpgrade };
  }
  if (diy && lowIncome) {
    return { primary: 'foundation', showEmpireUpgrade };
  }
  return { primary: 'fullbuild', showEmpireUpgrade };
}

const BFGuidedQuizModal = ({ isOpen, onClose }: BFGuidedQuizModalProps) => {
  const [screen, setScreen] = useState<Screen>('intro');
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [animating, setAnimating] = useState(false);
  const navigate = useNavigate();

  const buildCheckoutUrl = (tier: PackageKey, entity?: string) => {
    const params = new URLSearchParams({ plan: tier });
    if (entity) params.set('entity', entity);
    return `/business-formation-checkout?${params.toString()}`;
  };

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Reset on open
  useEffect(() => {
    if (isOpen) {
      setScreen('intro');
      setCurrentQ(0);
      setAnswers({});
      setSelected(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const question = QUESTIONS[currentQ];
  const totalSteps = QUESTIONS.length;
  const progress = ((currentQ) / totalSteps) * 100;

  const handleStart = () => {
    setScreen('questions');
    setCurrentQ(0);
    setSelected(null);
  };

  const handleSelect = (value: string) => {
    setSelected(value);
  };

  const handleNext = () => {
    if (!selected) return;
    const newAnswers = { ...answers, [question.id]: selected };
    setAnswers(newAnswers);

    if (currentQ < QUESTIONS.length - 1) {
      setAnimating(true);
      setTimeout(() => {
        setCurrentQ((q) => q + 1);
        setSelected(null);
        setAnimating(false);
      }, 200);
    } else {
      setAnimating(true);
      setTimeout(() => {
        const rec = getRecommendation(newAnswers);
        const pkg = PACKAGES[rec.primary];
        // Persist quiz answers + result for checkout page
        const summary = QUESTIONS.map((q) => {
          const a = newAnswers[q.id as keyof typeof newAnswers];
          const opt = q.options.find((o) => o.value === a);
          return { question: q.question, answer: opt?.label ?? (a ?? '') };
        });
        sessionStorage.setItem('bf_quiz_answers', JSON.stringify(summary));
        sessionStorage.setItem('bf_quiz_result', JSON.stringify({ entity: rec.primary, title: pkg.name }));
        sessionStorage.setItem('bf_suggested_tier', rec.primary);
        setScreen('result');
        setAnimating(false);
      }, 300);
    }
  };

  const handleBack = () => {
    if (currentQ === 0) {
      setScreen('intro');
      setSelected(null);
    } else {
      setCurrentQ((q) => q - 1);
      const prevQ = QUESTIONS[currentQ - 1];
      setSelected((answers as Record<string, string>)[prevQ.id] ?? null);
    }
  };

  const handleRestart = () => {
    setScreen('intro');
    setCurrentQ(0);
    setAnswers({});
    setSelected(null);
  };

  const recommendation = screen === 'result' ? getRecommendation(answers) : null;
  const primaryPkg = recommendation ? PACKAGES[recommendation.primary] : null;
  const empirePkg = PACKAGES.empire;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-lg bg-white overflow-hidden flex flex-col max-h-[90vh]">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-black transition-colors cursor-pointer"
        >
          <i className="ri-close-line text-xl"></i>
        </button>

        {/* INTRO SCREEN */}
        {screen === 'intro' && (
          <div className="flex flex-col items-center text-center px-8 py-12 gap-6">
            <div className="w-16 h-16 flex items-center justify-center rounded-full bg-black">
              <i className="ri-questionnaire-line text-[#00cfff] text-3xl"></i>
            </div>
            <div className="flex flex-col gap-3">
              <h2 className="text-2xl font-black text-black leading-tight">
                Compare Business Structure Options in 60 Seconds
              </h2>
              <p className="text-sm text-gray-500 leading-relaxed">
                Answer a few simple questions to see common business structure options based on situations similar to yours.
              </p>
              <p className="text-xs text-gray-400 leading-relaxed">
                This tool provides general information only and does not offer legal or tax advice.
              </p>
            </div>

            {/* Important Notice Disclaimer */}
            <div className="w-full bg-amber-50 border border-amber-200 rounded-xl p-4 text-left">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-5 h-5 flex items-center justify-center">
                  <i className="ri-information-line text-amber-600 text-sm"></i>
                </div>
                <p className="text-xs font-black text-gray-900">Important Notice</p>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed mb-1.5">
                This tool provides general information based on common scenarios to help you understand business structure options.
              </p>
              <p className="text-xs text-gray-600 leading-relaxed mb-1.5">
                The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072) and does not provide legal, tax, or financial advice.
              </p>
              <p className="text-xs text-gray-600 leading-relaxed mb-1.5">
                We prepare documents based on the option you select — we do not determine or recommend what you should choose.
              </p>
              <p className="text-xs text-gray-600 leading-relaxed font-semibold">
                All final decisions regarding your business structure are your responsibility.
              </p>
            </div>

            <div className="flex flex-col gap-2 w-full">
              <button
                onClick={handleStart}
                className="group w-full flex items-center justify-center gap-2 bg-black text-white font-black text-base py-4 whitespace-nowrap cursor-pointer hover:bg-[#00cfff] hover:text-black transition-all duration-300"
              >
                Start
                <i className="ri-arrow-right-line group-hover:translate-x-1 transition-transform"></i>
              </button>
              <p className="text-xs text-gray-400 text-center">No signup required · General information only</p>
            </div>

            {/* How This Works */}
            <div className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-left">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-5 h-5 flex items-center justify-center">
                  <i className="ri-file-list-3-line text-[#00cfff] text-sm"></i>
                </div>
                <p className="text-xs font-black text-gray-900">How This Works</p>
              </div>
              <p className="text-xs text-gray-500 leading-relaxed">
                We help you understand available options and prepare your documents based on your selection. We do not determine or recommend what you should choose.
              </p>
            </div>

            <div className="flex items-center gap-6 pt-2">
              {[
                { icon: 'ri-timer-line', label: '60 seconds' },
                { icon: 'ri-user-unfollow-line', label: 'No signup' },
                { icon: 'ri-lightbulb-flash-line', label: 'Instant result' },
              ].map((item) => (
                <div key={item.label} className="flex flex-col items-center gap-1">
                  <div className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100">
                    <i className={`${item.icon} text-black text-sm`}></i>
                  </div>
                  <span className="text-xs text-gray-400 whitespace-nowrap">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* QUESTIONS SCREEN */}
        {screen === 'questions' && (
          <div className={`flex flex-col transition-opacity duration-200 ${animating ? 'opacity-0' : 'opacity-100'}`}>
            {/* Progress bar */}
            <div className="w-full h-1 bg-gray-100">
              <div
                className="h-full bg-[#00cfff] transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <button
                onClick={handleBack}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-black transition-colors cursor-pointer whitespace-nowrap"
              >
                <i className="ri-arrow-left-line"></i>
                Back
              </button>
              <span className="text-xs font-black text-gray-400">
                Step {currentQ + 1} of {totalSteps}
              </span>
              <div className="w-12" />
            </div>

            {/* Question */}
            <div className="px-8 py-8 flex flex-col gap-6 overflow-y-auto">
              <h3 className="text-xl font-black text-black leading-tight">
                {question.question}
              </h3>

              <div className="flex flex-col gap-3">
                {question.options.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full text-left px-5 py-4 border-2 transition-all duration-200 cursor-pointer font-semibold text-sm ${
                      selected === opt.value
                        ? 'border-black bg-black text-white'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                        selected === opt.value ? 'border-[#00cfff] bg-[#00cfff]' : 'border-gray-300'
                      }`}>
                        {selected === opt.value && (
                          <i className="ri-check-line text-black text-xs font-black"></i>
                        )}
                      </div>
                      {opt.label}
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={handleNext}
                disabled={!selected}
                className={`w-full py-4 font-black text-sm whitespace-nowrap cursor-pointer transition-all ${
                  selected
                    ? 'bg-black text-white hover:bg-[#00cfff] hover:text-black'
                    : 'bg-gray-100 text-gray-300 cursor-not-allowed'
                }`}
              >
                {currentQ < QUESTIONS.length - 1 ? 'Next →' : 'View Suggested Options →'}
              </button>
            </div>
          </div>
        )}

        {/* RESULT SCREEN */}
        {screen === 'result' && primaryPkg && recommendation && (
          <div className={`flex flex-col overflow-y-auto transition-opacity duration-300 ${animating ? 'opacity-0' : 'opacity-100'}`}>
            {/* Result header */}
            <div className="bg-black px-8 py-8 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 flex items-center justify-center rounded-full bg-[#00cfff]/20">
                  <i className="ri-information-line text-[#00cfff] text-sm"></i>
                </div>
                <span className="text-xs font-black tracking-widest uppercase text-[#00cfff]">Suggested Option Based on Common Scenarios</span>
              </div>
              <h2 className="text-2xl font-black text-white leading-tight">
                Here's What Many People in Similar Situations Consider
              </h2>
              <p className="text-sm text-white/60">
                Based on your responses — for general information only, not a recommendation.
              </p>
            </div>

            <div className="px-8 py-6 flex flex-col gap-6 overflow-y-auto">
              {/* Primary package */}
              <div className={`border-2 p-6 flex flex-col gap-4 ${primaryPkg.highlight ? 'border-black' : 'border-gray-200'}`}>
                {primaryPkg.highlight && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black tracking-widest uppercase bg-black text-[#00cfff] px-3 py-1">
                      ⭐ MOST POPULAR
                    </span>
                  </div>
                )}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-black text-black">{primaryPkg.name}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">{primaryPkg.tagline}</p>
                  </div>
                  <div className="text-3xl font-black text-black whitespace-nowrap">{primaryPkg.price}</div>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">{primaryPkg.desc}</p>

                {/* Value explanation */}
                <div className="bg-gray-50 p-4 flex flex-col gap-2">
                  <p className="text-xs font-black text-black uppercase tracking-wide">This structure is commonly associated with:</p>
                  {[
                    'Personal asset protection',
                    'Flexibility in tax treatment',
                    'Straightforward document preparation',
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2">
                      <i className="ri-check-line text-black text-sm flex-shrink-0"></i>
                      <span className="text-sm text-gray-700">{item}</span>
                    </div>
                  ))}
                </div>

                {/* Compliance notice */}
                <div className="bg-amber-50 border border-amber-200 p-4 flex flex-col gap-1.5">
                  <p className="text-xs font-black text-amber-800 uppercase tracking-wide">Important Notice</p>
                  <p className="text-xs text-amber-700 leading-relaxed mb-1">
                    This tool provides general information based on common scenarios to help you understand business structure options.
                  </p>
                  <p className="text-xs text-amber-700 leading-relaxed mb-1">
                    The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072) and does not provide legal, tax, or financial advice.
                  </p>
                  <p className="text-xs text-amber-700 leading-relaxed mb-1">
                    We prepare documents based on the option you select — we do not determine or recommend what you should choose.
                  </p>
                  <p className="text-xs text-amber-700 leading-relaxed font-semibold">
                    All final decisions regarding your business structure are your responsibility.
                  </p>
                </div>

                {/* Pain/consequence */}
                <div className="bg-red-50 border border-red-100 p-4 flex flex-col gap-2">
                  <p className="text-xs font-black text-red-700 uppercase tracking-wide">Most people make mistakes here that:</p>
                  {[
                    'Delay their business for weeks',
                    'Cost them more in taxes',
                    'Leave them personally exposed',
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2">
                      <i className="ri-error-warning-line text-red-400 text-sm flex-shrink-0"></i>
                      <span className="text-sm text-red-700">{item}</span>
                    </div>
                  ))}
                </div>

                {/* Features */}
                <ul className="flex flex-col gap-2">
                  {primaryPkg.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-gray-600">
                      <i className="ri-check-line text-black flex-shrink-0 mt-0.5"></i>
                      {item}
                    </li>
                  ))}
                </ul>

                {/* Trust line */}
                <div className="flex items-center gap-2 bg-[#00cfff]/10 border border-[#00cfff]/20 px-4 py-3">
                  <i className="ri-shield-check-line text-black text-sm flex-shrink-0"></i>
                  <span className="text-xs font-semibold text-black">If anything is incorrect, we fix it at no cost.</span>
                </div>

                {/* Primary CTA */}
                <button
                  onClick={() => { onClose(); navigate(buildCheckoutUrl(recommendation.primary, recommendation.primary)); }}
                  className="block w-full text-center bg-black text-white font-black text-base py-4 whitespace-nowrap cursor-pointer hover:bg-[#00cfff] hover:text-black transition-all duration-300"
                >
                  Continue with This Option →
                </button>
                <p className="text-center text-xs text-gray-400">Secure checkout · Flat fee · 48-hour turnaround</p>
              </div>

              {/* Empire upgrade (conditional) */}
              {recommendation.showEmpireUpgrade && recommendation.primary !== 'empire' && (
                <div className="border border-gray-200 p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <i className="ri-arrow-up-circle-line text-gray-400 text-sm"></i>
                    <span className="text-xs font-black text-gray-500 uppercase tracking-wide">Optional Upgrade</span>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h4 className="text-base font-black text-black">{empirePkg.name}</h4>
                      <p className="text-xs text-gray-400 mt-0.5">{empirePkg.tagline}</p>
                    </div>
                    <div className="text-2xl font-black text-black whitespace-nowrap">{empirePkg.price}</div>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed">{empirePkg.desc}</p>
                  <button
                    onClick={() => { onClose(); navigate(buildCheckoutUrl('empire')); }}
                    className="block w-full text-center border-2 border-black text-black font-black text-sm py-3 whitespace-nowrap cursor-pointer hover:bg-black hover:text-white transition-all duration-300"
                  >
                    View Business Formation — Genie VIP Package Options →
                  </button>
                </div>
              )}

              {/* Restart */}
              <button
                onClick={handleRestart}
                className="text-xs text-gray-400 underline underline-offset-4 cursor-pointer hover:text-black transition-colors text-center"
              >
                Retake the quiz
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BFGuidedQuizModal;
