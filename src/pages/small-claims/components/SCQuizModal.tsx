import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { createGenieCart } from '@/lib/genie-checkout';

const SHOPIFY_CART_URLS: Record<string, string> = {
  starter: 'https://puzzfn-jt.myshopify.com/cart/52711105659199:1',
  done_for_you: 'https://puzzfn-jt.myshopify.com/cart/52711107625279:1',
  get_paid: 'https://puzzfn-jt.myshopify.com/cart/52711110836543:1',
};

interface SCQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  tierProducts: Array<{
    product: ShopifyProduct | null;
    tier: TierInfo;
  }>;
  productsLoading: boolean;
  supabaseUrl: string;
}

interface ShopifyProduct {
  id: string;
  title: string;
  handle: string;
  featuredImage: { url: string; altText: string } | null;
  priceRange: { minVariantPrice: { amount: string; currencyCode: string } };
  variants: { edges: { node: { id: string; title: string; price: { amount: string; currencyCode: string }; availableForSale: boolean } }[] };
  availableForSale: boolean;
}

interface TierInfo {
  name: string;
  price: string;
  ctaLabel: string;
  shopifyUrl: string;
}

type Screen = 'intro' | 'q1' | 'q2' | 'q3' | 'q4' | 'q5' | 'result';

interface Answers {
  q1: string;
  q2: string;
  q3: string;
  q4: string;
  q5: string;
}

const TOTAL_STEPS = 5;

const questions = [
  {
    id: 'q1' as keyof Answers,
    step: 1,
    text: 'What best describes your situation?',
    options: [
      { label: 'I need to file a new small claims case', value: 'file_new' },
      { label: 'I already filed but need help preparing', value: 'already_filed' },
      { label: 'I already won and need help collecting', value: 'already_won' },
      { label: "I'm not sure", value: 'not_sure' },
    ],
  },
  {
    id: 'q2' as keyof Answers,
    step: 2,
    text: 'How confident are you filling out legal forms correctly?',
    options: [
      { label: 'Not confident at all', value: 'not_confident' },
      { label: 'Somewhat confident', value: 'somewhat_confident' },
      { label: 'Very confident', value: 'very_confident' },
    ],
  },
  {
    id: 'q3' as keyof Answers,
    step: 3,
    text: 'What matters most to you right now?',
    options: [
      { label: 'Getting it done correctly the first time', value: 'done_correctly' },
      { label: 'Saving money', value: 'saving_money' },
      { label: 'Doing it myself', value: 'diy' },
      { label: 'Just getting this over with fast', value: 'fast' },
    ],
  },
  {
    id: 'q4' as keyof Answers,
    step: 4,
    text: 'How much is your claim worth?',
    options: [
      { label: 'Under $3,000', value: 'under_3k' },
      { label: '$3,000 – $7,500', value: '3k_7500' },
      { label: '$7,500 – $12,500', value: '7500_12500' },
    ],
  },
  {
    id: 'q5' as keyof Answers,
    step: 5,
    text: 'Do you want help avoiding mistakes that could delay or dismiss your case?',
    options: [
      { label: "Yes — I don't want to risk it", value: 'yes_avoid' },
      { label: 'Maybe', value: 'maybe' },
      { label: "No, I'll handle it myself", value: 'no_handle' },
    ],
  },
];

type RecommendedPackage = 'done_for_you' | 'starter' | 'get_paid';

function computeRecommendation(answers: Answers): RecommendedPackage {
  // Already won → Get Paid
  if (answers.q1 === 'already_won') return 'get_paid';

  // Starter only when: confident + diy/saving + lower claim + no risk concern
  const isConfident = answers.q2 === 'very_confident';
  const wantsDIYOrSaving = answers.q3 === 'diy' || answers.q3 === 'saving_money';
  const lowerClaim = answers.q4 === 'under_3k';
  const noRiskConcern = answers.q5 === 'no_handle';

  if (isConfident && wantsDIYOrSaving && lowerClaim && noRiskConcern) return 'starter';

  // Everything else → Done-For-You
  return 'done_for_you';
}

const packageDetails: Record<RecommendedPackage, {
  name: string;
  price: string;
  tagline: string;
  copy: string;
  bullets: string[];
  ctaLabel: string;
  tierIndex: number;
}> = {
  done_for_you: {
    name: 'Small Claims — Genie Take This Off My Hands',
    price: '$349',
    tagline: 'Most Popular',
    copy: 'Based on your answers, we recommend Small Claims — Genie Take This Off My Hands so your documents are prepared correctly and you avoid delays, rejection, or costly mistakes. Most people in your situation choose this option to make sure everything is handled right the first time.',
    bullets: [
      'We prepare all required court documents',
      'Reviewed by licensed California LDA professionals',
      'Filed correctly to avoid delays or rejection',
      '48-hour turnaround',
    ],
    ctaLabel: 'Handle Everything For Me',
    tierIndex: 1,
  },
  starter: {
    name: "Small Claims — Genie, Let's Get Started",
    price: '$199',
    tagline: 'Budget-Friendly',
    copy: 'Based on your answers, Small Claims — Genie, Let\'s Get Started is a good fit. You\'ll get all the correct forms prepared and ready to file yourself — with step-by-step instructions so nothing gets missed.',
    bullets: [
      'Plaintiff\'s Claim & Order (SC-100) prepared',
      'Proof of Service form included',
      'Court selection guide (correct venue)',
      '48-hour turnaround',
    ],
    ctaLabel: 'Start My Case',
    tierIndex: 0,
  },
  get_paid: {
    name: 'Small Claims — Genie VIP',
    price: '$449',
    tagline: 'Judgment Enforcement',
    copy: 'Since you\'ve already won your case, you need the right enforcement documents to actually collect your money. Small Claims — Genie VIP has everything you need — wage garnishment, bank levy, and abstract of judgment.',
    bullets: [
      'Abstract of Judgment (EJ-001)',
      'Writ of Execution (EJ-130)',
      'Earnings Withholding Order (WG-002)',
      'Priority 24-hour turnaround',
    ],
    ctaLabel: 'Help Me Collect My Money',
    tierIndex: 2,
  },
};

const SCQuizModal = ({ isOpen, onClose, tierProducts, productsLoading, supabaseUrl }: SCQuizModalProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [screen, setScreen] = useState<Screen>('intro');
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [buying, setBuying] = useState(false);
  const [buyError, setBuyError] = useState('');

  if (!isOpen) return null;

  const currentQuestionIndex = questions.findIndex(q => q.id === screen);
  const currentQuestion = currentQuestionIndex >= 0 ? questions[currentQuestionIndex] : null;

  const handleAnswer = (questionId: keyof Answers, value: string) => {
    const newAnswers = { ...answers, [questionId]: value };
    setAnswers(newAnswers);

    const nextScreenMap: Record<string, Screen> = {
      q1: 'q2', q2: 'q3', q3: 'q4', q4: 'q5', q5: 'result',
    };
    setScreen(nextScreenMap[questionId] || 'result');
  };

  const handleBack = () => {
    const prevScreenMap: Record<Screen, Screen> = {
      intro: 'intro', q1: 'intro', q2: 'q1', q3: 'q2', q4: 'q3', q5: 'q4', result: 'q5',
    };
    setScreen(prevScreenMap[screen]);
  };

  const handleReset = () => {
    setScreen('intro');
    setAnswers({});
  };

  const handleClose = () => {
    onClose();
    setTimeout(() => {
      setScreen('intro');
      setAnswers({});
    }, 300);
  };

  const recommendation = screen === 'result' ? computeRecommendation(answers as Answers) : null;
  const recDetails = recommendation ? packageDetails[recommendation] : null;
  const recTierData = recDetails ? tierProducts[recDetails.tierIndex] : null;
  const recProduct = recTierData?.product || null;
  const recFirstVariant = recProduct?.variants?.edges?.[0]?.node || null;

  const openGatedCart = async (tierKey: keyof typeof SHOPIFY_CART_URLS) => {
    const cartUrl = SHOPIFY_CART_URLS[tierKey];
    const variantId = cartUrl.match(/\/cart\/(\d+)/)?.[1];
    if (!variantId) return;

    setBuying(true);
    setBuyError('');
    const currentUrl = window.location.pathname + window.location.search;

    const result = await createGenieCart({
      user,
      currentUrl,
      lines: [
        {
          merchandiseId: `gid://shopify/ProductVariant/${variantId}`,
          attributes: [{ key: 'Case Type', value: 'Small Claims' }],
        },
      ],
      attributes: [{ key: 'Case Type', value: 'Small Claims' }],
    });
    setBuying(false);

    if (result.ok === true) {
      window.location.href = result.checkoutUrl;
      return;
    }
    if (result.reason === 'login') {
      handleClose();
      navigate('/client/signup', { replace: true });
      return;
    }
    if (result.reason === 'mfa-required') {
      handleClose();
      const mfaPath = result.gate === 'setup' ? 'setup' : 'verify';
      navigate(`/client/mfa/${mfaPath}?next=${encodeURIComponent(currentUrl)}`, { replace: true });
      return;
    }
    setBuyError(result.message || 'Something went wrong. Please try again.');
  };

  const handleBuyNow = async () => {
    if (recommendation === 'done_for_you') {
      handleClose();
      navigate('/small-claims/checkout');
      return;
    }
    if (recommendation) await openGatedCart(recommendation);
  };

  const handleStarterFallback = async () => {
    await openGatedCart('starter');
  };

  const progressPercent = currentQuestion ? (currentQuestion.step / TOTAL_STEPS) * 100 : screen === 'result' ? 100 : 0;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" onClick={handleClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>
      <div
        className="relative bg-white w-full max-w-lg rounded-2xl overflow-hidden flex flex-col"
        style={{ maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-black tracking-widest uppercase text-black/40">Quick Helper Tool</p>
            <p className="text-sm font-black text-black leading-tight">Find the Right Small Claims Option</p>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-black/5 hover:bg-black/10 transition-colors cursor-pointer flex-shrink-0"
          >
            <i className="ri-close-line text-black text-base"></i>
          </button>
        </div>

        {/* Progress bar (only during questions) */}
        {currentQuestion && (
          <div className="w-full h-1 bg-gray-100 flex-shrink-0">
            <div
              className="h-full bg-[#00cfff] transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        )}
        {screen === 'result' && (
          <div className="w-full h-1 bg-[#00cfff] flex-shrink-0"></div>
        )}

        {/* Scrollable content */}
        <div className="overflow-y-auto flex-1">

          {/* ── INTRO SCREEN ── */}
          {screen === 'intro' && (
            <div className="px-6 py-8 flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <h2 className="text-2xl font-black text-black leading-tight">
                  Find the Right Small Claims Option
                  <span className="block text-[#00cfff]">(Takes 30 Seconds)</span>
                </h2>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Answer a few quick questions and we'll recommend exactly what to file — no guesswork.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                {[
                  { icon: 'ri-timer-line', text: '5 quick questions' },
                  { icon: 'ri-user-line', text: 'No signup required' },
                  { icon: 'ri-flashlight-line', text: 'Instant recommendation' },
                ].map((b) => (
                  <div key={b.text} className="flex items-center gap-3 text-sm text-gray-600">
                    <div className="w-8 h-8 flex items-center justify-center rounded-full bg-black/5 flex-shrink-0">
                      <i className={`${b.icon} text-black text-base`}></i>
                    </div>
                    {b.text}
                  </div>
                ))}
              </div>
              <button
                onClick={() => setScreen('q1')}
                className="w-full bg-black text-white font-black py-4 text-sm whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors rounded-xl"
              >
                Start → Takes 30 Seconds
              </button>
              <p className="text-center text-xs text-gray-400">No signup required</p>
            </div>
          )}

          {/* ── QUESTION SCREENS ── */}
          {currentQuestion && (
            <div className="px-6 py-8 flex flex-col gap-6">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-black/40 tracking-widest uppercase">
                  Step {currentQuestion.step} of {TOTAL_STEPS}
                </span>
              </div>
              <h2 className="text-xl font-black text-black leading-tight">{currentQuestion.text}</h2>
              <div className="flex flex-col gap-3">
                {currentQuestion.options.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => handleAnswer(currentQuestion.id, opt.value)}
                    className="w-full text-left px-5 py-4 rounded-xl border-2 border-gray-200 hover:border-black hover:bg-black/5 transition-all cursor-pointer text-sm font-semibold text-gray-700 hover:text-black"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {screen !== 'q1' && (
                <button
                  onClick={handleBack}
                  className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-black transition-colors cursor-pointer w-fit"
                >
                  <i className="ri-arrow-left-line"></i> Back
                </button>
              )}
            </div>
          )}

          {/* ── RESULT SCREEN ── */}
          {screen === 'result' && recDetails && (
            <div className="flex flex-col">

              {/* Top headline block */}
              <div className="px-6 pt-8 pb-5 flex flex-col gap-2">
                <span className="text-xs font-black tracking-widest uppercase text-black/40">Your Recommendation</span>
                <h2 className="text-xl font-black text-black leading-tight">
                  Based on Your Answers — This Is the Safest Way to File Your Case
                </h2>
                <p className="text-sm text-gray-500 leading-relaxed mt-1">
                  Small mistakes can delay your case for weeks or even get it rejected. This option ensures everything is done correctly the first time.
                </p>
              </div>

              {/* Red warning box */}
              {recommendation === 'done_for_you' && (
                <div className="mx-6 mb-5 bg-red-50 border border-red-200 rounded-xl p-4 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2">
                    <i className="ri-error-warning-fill text-red-600 text-base flex-shrink-0"></i>
                    <p className="text-xs font-black text-red-700 uppercase tracking-wider">Without professional help:</p>
                  </div>
                  {[
                    'Your case could be delayed due to incorrect or incomplete forms',
                    'Your claim could be rejected over small technical errors',
                    'You could lose your chance to collect entirely if filed wrong',
                  ].map((b) => (
                    <div key={b} className="flex items-start gap-2 text-sm text-red-700">
                      <i className="ri-close-circle-fill text-red-500 flex-shrink-0 mt-0.5 text-base"></i>
                      <span>{b}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Main offer card */}
              <div className="mx-6 mb-5 bg-black rounded-2xl p-6 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-black tracking-widest uppercase text-white/50">Recommended for you</span>
                    <h3 className="text-lg font-black text-white leading-tight">
                      {recommendation === 'done_for_you' ? 'Small Claims — Genie Take This Off My Hands' : recDetails.name}
                    </h3>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className="text-2xl font-black text-white">
                      {recommendation === 'done_for_you' ? '$349' : recDetails.price}
                    </span>
                    <span className="text-xs text-white/60 whitespace-nowrap">flat fee</span>
                  </div>
                </div>

                <div className="bg-white/10 rounded-lg px-3 py-2">
                  <p className="text-xs text-white/80 font-semibold">
                    {recommendation === 'done_for_you'
                      ? 'Most people choose this to avoid delays and mistakes'
                      : recDetails.tagline}
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  {(recommendation === 'done_for_you'
                    ? [
                        'We prepare all required court documents',
                        'Reviewed by licensed California LDA professionals',
                        'Filed correctly to avoid delays or rejection',
                        '48-hour turnaround',
                      ]
                    : recDetails.bullets
                  ).map((b) => (
                    <div key={b} className="flex items-start gap-2.5 text-sm text-white/90">
                      <div className="w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <i className="ri-check-line text-white font-black text-sm"></i>
                      </div>
                      <span>{b}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-white/10 pt-3">
                  <p className="text-xs text-white/60 italic text-center">
                    "If anything is incorrect, we fix it at no cost."
                  </p>
                </div>

                <button
                  onClick={handleBuyNow}
                  disabled={buying || productsLoading}
                  className="w-full bg-white text-black font-black py-4 text-sm whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors rounded-xl disabled:opacity-60"
                >
                  {buying
                    ? 'Redirecting...'
                    : recommendation === 'done_for_you'
                      ? 'Start My Case — Done Right the First Time →'
                      : `${recDetails.ctaLabel} →`}
                </button>
                {buyError && (
                  <p className="text-xs text-red-500 text-center mt-2">{buyError}</p>
                )}
              </div>

              {/* Trust line */}
              <div className="mx-6 mb-4 flex items-center gap-2 justify-center">
                <i className="ri-shield-check-line text-black/40 text-base flex-shrink-0"></i>
                <p className="text-xs text-gray-500 text-center leading-relaxed">
                  Trusted by people across California to file their cases correctly the first time
                </p>
              </div>

              {/* Micro-urgency */}
              <div className="mx-6 mb-5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                <p className="text-xs text-amber-800 font-semibold text-center leading-relaxed">
                  Most cases aren't lost in court — they're lost in paperwork mistakes.
                </p>
              </div>

              {/* Secondary option — minimized, only for done_for_you */}
              {recommendation === 'done_for_you' && (
                <div className="mx-6 mb-6 flex flex-col gap-2">
                  <p className="text-xs text-center text-gray-400">Or, if you prefer:</p>
                  <button
                    onClick={handleStarterFallback}
                    className="w-full border border-gray-200 text-gray-400 font-semibold py-3 text-xs whitespace-nowrap cursor-pointer hover:border-gray-400 hover:text-gray-600 transition-colors rounded-xl"
                  >
                    I'll take the risk and handle some steps myself — Small Claims — Genie, Let's Get Started ($199)
                  </button>
                </div>
              )}

              {/* Retake */}
              <div className="pb-6 flex justify-center">
                <button
                  onClick={handleReset}
                  className="text-xs text-gray-400 hover:text-black transition-colors cursor-pointer underline"
                >
                  Retake the quiz
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SCQuizModal;
