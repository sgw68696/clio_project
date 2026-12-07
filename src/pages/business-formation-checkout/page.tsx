import { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import TalkToHuman from '@/pages/checkout/components/TalkToHuman';
import CheckoutFaq from '@/pages/checkout/components/CheckoutFaq';
import { useAuth } from '@/hooks/useAuth';
import { checkoutGenieIdGuard, handleCheckoutGuard, shopifyAuthHeaders } from '@/lib/genie-checkout';

interface QuizAnswer { question: string; answer: string; }
interface QuizResult { entity: string; title: string; }

// Keywords used to match each plan to its Shopify product title/handle
const BF_PLAN_KEYWORDS: Record<string, string> = {
  foundation: 'foundation',
  fullbuild: 'full build',
  empire: 'empire',
};

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL as string;

type SubmitState = 'idle' | 'submitting' | 'error';

interface BFPlan {
  id: string;
  name: string;
  price: number;
  priceDisplay: string;
  tagline: string;
  bnpl: string;
  keyword: string;
  benefits: { icon: string; label: string; detail: string }[];
}

const BF_PLANS: BFPlan[] = [
  {
    id: 'foundation',
    name: "Business Formation — Genie, Let's Get Started",
    price: 399,
    priceDisplay: '$399',
    tagline: 'For simple, solo setups',
    bnpl: 'as low as $34/mo',
    keyword: 'foundation',
    benefits: [
      { icon: 'ri-file-text-line', label: 'Core formation documents prepared', detail: 'All required state forms completed accurately for your entity type' },
      { icon: 'ri-file-list-3-line', label: 'Operating Agreement or Bylaws', detail: 'Customized to your business structure and state requirements' },
      { icon: 'ri-map-pin-2-line', label: 'Registered Agent designation', detail: 'Proper designation paperwork included and ready to file' },
      { icon: 'ri-id-card-line', label: 'EIN application guidance', detail: 'Step-by-step instructions to obtain your federal tax ID' },
      { icon: 'ri-timer-line', label: '48-hour turnaround', detail: 'Documents ready within 48 hours of your completed intake' },
    ],
  },
  {
    id: 'fullbuild',
    name: 'Business Formation — Genie Take This Off My Hands',
    price: 649,
    priceDisplay: '$649',
    tagline: 'Most Popular — We file everything for you',
    bnpl: 'as low as $55/mo',
    keyword: 'full build',
    benefits: [
      { icon: 'ri-file-text-line', label: "Everything in Business Formation — Genie, Let's Get Started", detail: 'All document preparation and filing instructions included' },
      { icon: 'ri-building-2-line', label: 'State filing service — we file for you', detail: 'We submit your formation documents directly to the state' },
      { icon: 'ri-file-list-line', label: 'Statement of Information', detail: 'Required annual filing prepared and submitted on your behalf' },
      { icon: 'ri-bank-line', label: 'Banking & Initial Resolutions', detail: 'Corporate resolutions needed to open your business bank account' },
      { icon: 'ri-award-line', label: 'Priority support', detail: 'Dedicated support throughout your entire formation process' },
    ],
  },
  {
    id: 'empire',
    name: 'Business Formation — Genie VIP',
    price: 999,
    priceDisplay: '$999',
    tagline: 'For advanced or multi-member businesses',
    bnpl: 'as low as $84/mo',
    keyword: 'empire',
    benefits: [
      { icon: 'ri-file-text-line', label: 'Everything in Business Formation — Genie Take This Off My Hands', detail: 'All documents, filing, and priority support included' },
      { icon: 'ri-government-line', label: 'S-Corp Election (Form 2553)', detail: 'Tax election filed correctly to maximize your savings' },
      { icon: 'ri-team-line', label: 'Multi-member Operating Agreement', detail: 'Comprehensive agreement covering all members and ownership' },
      { icon: 'ri-shake-hands-line', label: 'Buy-Sell Agreement template', detail: 'Protects all members if someone exits the business' },
      { icon: 'ri-flashlight-line', label: 'Priority 24-hr turnaround', detail: 'Fastest possible preparation for urgent formations' },
    ],
  },
];

const BFPlanSelector = ({
  plans,
  selectedId,
  onSelect,
  suggestedTier,
}: {
  plans: BFPlan[];
  selectedId: string;
  onSelect: (id: string) => void;
  suggestedTier?: string;
}) => (
  <div className="flex flex-col gap-2">
    {plans.map((plan) => {
      const isSelected = plan.id === selectedId;
      const isSuggested = suggestedTier === plan.id;
      return (
        <button
          key={plan.id}
          onClick={() => onSelect(plan.id)}
          className={`flex items-center justify-between gap-4 px-4 py-3.5 rounded-xl border-2 cursor-pointer transition-all text-left ${
            isSelected && isSuggested
              ? 'border-[#00cfff] bg-[#00cfff]/5'
              : isSelected
              ? 'border-gray-900 bg-gray-900/5'
              : isSuggested
              ? 'border-[#00cfff]/40 bg-[#00cfff]/[0.02] hover:border-[#00cfff]'
              : 'border-gray-100 bg-white hover:border-gray-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                isSelected ? 'border-gray-900 bg-gray-900' : 'border-gray-300 bg-white'
              }`}
            >
              {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
            </div>
            <div>
              <span className={`text-sm font-black ${isSelected ? 'text-gray-900' : 'text-gray-700'}`}>
                {plan.name}
              </span>
              {isSuggested && (
                <span className="ml-2 text-xs bg-[#00cfff] text-black font-black px-2 py-0.5 rounded-full whitespace-nowrap">
                  Quiz Result
                </span>
              )}
              {!isSuggested && plan.id === 'fullbuild' && (
                <span className="ml-2 text-xs bg-gray-900 text-white font-black px-2 py-0.5 rounded-full whitespace-nowrap">
                  Popular
                </span>
              )}
              <p className="text-xs text-gray-400 mt-0.5">{plan.tagline}</p>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <p className={`text-base font-black ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
              {plan.priceDisplay}
            </p>
            <p className="text-xs text-gray-400">{plan.bnpl}</p>
          </div>
        </button>
      );
    })}
  </div>
);

const BFOrderSummary = ({
  plan,
  quizAnswers,
  quizResult,
  selectedEntity,
}: {
  plan: BFPlan;
  quizAnswers: QuizAnswer[];
  quizResult: QuizResult | null;
  selectedEntity: string;
}) => (
  <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden sticky top-[108px]">
    <div className="bg-gray-900 px-6 py-5">
      <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-1">Order Summary</p>
      <h3 className="text-xl font-black text-white">{plan.name} Package</h3>
      <p className="text-sm text-white/60 mt-0.5">{plan.tagline}</p>
      {selectedEntity && (
        <div className="mt-3 flex items-center gap-2 bg-white/10 rounded-lg px-3 py-2">
          <i className="ri-building-line text-[#00cfff] text-sm flex-shrink-0"></i>
          <p className="text-xs text-white/80 font-semibold">
            Entity: {{ llc: 'LLC', scorp: 'S-Corp', soleprop: 'Sole Prop / DBA', ccorp: 'C-Corp' }[selectedEntity as 'llc'|'scorp'|'soleprop'|'ccorp'] ?? selectedEntity}
          </p>
        </div>
      )}
    </div>

    {/* Quiz Summary Panel */}
    {quizAnswers.length > 0 && (
      <div className="px-6 pt-5 pb-1 border-b border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
            <i className="ri-questionnaire-line text-[#00cfff] text-sm"></i>
          </div>
          <p className="text-xs font-black text-gray-700 uppercase tracking-wide">Your Quiz Responses</p>
        </div>
        {quizResult && (
          <div className="mb-3 bg-[#00cfff]/10 border border-[#00cfff]/30 rounded-lg px-3 py-2.5 flex items-start gap-2">
            <div className="w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5">
              <i className="ri-information-line text-black text-xs"></i>
            </div>
            <p className="text-xs text-black leading-snug">
              <strong>Commonly considered:</strong> {quizResult.title}
              <span className="block mt-0.5 text-black/50 font-normal">Based on common scenarios — not a recommendation.</span>
            </p>
          </div>
        )}
        <ul className="flex flex-col gap-2 mb-4">
          {quizAnswers.map((qa, i) => (
            <li key={i} className="flex flex-col gap-0.5">
              <span className="text-13px font-semibold text-gray-400 uppercase tracking-wide leading-tight">{qa.question}</span>
              <span className="text-xs text-gray-700 font-semibold">{qa.answer}</span>
            </li>
          ))}
        </ul>
        <p className="text-13px text-gray-400 leading-relaxed pb-3 border-b border-gray-100">
          These responses are for reference only. The Legal Document Genie (LDA #2018007072) does not provide legal or tax advice. All decisions are your responsibility.
        </p>
      </div>
    )}

    <div className="px-6 py-5 border-b border-gray-100">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs text-gray-400 mb-1">Total (one-time, flat rate)</p>
          <p className="text-3xl font-black text-gray-900">{plan.priceDisplay}</p>
        </div>
        <div className="text-right">
          <div className="bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">
            <p className="text-xs font-black text-emerald-700">BNPL Available</p>
            <p className="text-sm font-black text-emerald-600">{plan.bnpl}</p>
          </div>
        </div>
      </div>
      <p className="text-xs text-gray-400 mt-3 leading-relaxed">
        No hidden fees. No hourly billing. One flat rate covers everything in your package.
      </p>
    </div>

    <div className="px-6 py-5">
      <p className="text-xs font-black text-gray-500 uppercase tracking-wide mb-4">What&apos;s included</p>
      <ul className="flex flex-col gap-4">
        {plan.benefits.map((b) => (
          <li key={b.label} className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#00cfff]/10 flex items-center justify-center flex-shrink-0">
              <i className={`${b.icon} text-sm text-[#00cfff]`}></i>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800 leading-snug">{b.label}</p>
              <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{b.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>

    <div className="px-6 pb-6">
      <div className="bg-gray-50 rounded-xl p-4 flex flex-col gap-2.5">
        {[
          { icon: 'ri-shield-check-line', text: 'Licensed & Bonded LDA #2018007072' },
          { icon: 'ri-lock-2-line', text: 'Secure checkout via Shopify' },
          { icon: 'ri-government-line', text: 'California state filings only' },
          { icon: 'ri-tools-line', text: 'If incorrect, we fix it at no cost', highlight: true },
        ].map((badge) => (
          <div key={badge.text} className="flex items-center gap-2.5">
            <div className={`w-5 h-5 flex items-center justify-center flex-shrink-0 ${badge.highlight ? 'bg-emerald-100 rounded-full' : ''}`}>
              <i className={`${badge.icon} text-sm ${badge.highlight ? 'text-emerald-600' : 'text-[#00cfff]'}`}></i>
            </div>
            <p className={`text-xs leading-snug ${badge.highlight ? 'text-emerald-700 font-semibold' : 'text-gray-500'}`}>{badge.text}</p>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const BusinessFormationCheckoutPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const planParam = searchParams.get('plan') ?? '';
  const entityParam = searchParams.get('entity') ?? '';

  // Read quiz session data
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswer[]>([]);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);

  // Determine initial plan: URL param > quiz suggested tier > fallback
  const getInitialPlan = () => {
    if (planParam && BF_PLANS.find((p) => p.id === planParam)) return planParam;
    const suggested = sessionStorage.getItem('bf_suggested_tier');
    if (suggested && BF_PLANS.find((p) => p.id === suggested)) return suggested;
    return 'fullbuild';
  };

  const [selectedPlanId, setSelectedPlanId] = useState(getInitialPlan);

  // Determine initial entity: URL param > sessionStorage quiz result > fallback 'llc'
  const getInitialEntity = () => {
    const validEntities = ['llc', 'scorp', 'soleprop', 'ccorp'];
    if (entityParam && validEntities.includes(entityParam)) return entityParam;
    try {
      const res = sessionStorage.getItem('bf_quiz_result');
      if (res) {
        const parsed = JSON.parse(res) as { entity: string };
        if (validEntities.includes(parsed.entity)) return parsed.entity;
      }
    } catch { /* ignore */ }
    return 'llc';
  };

  const [selectedEntity, setSelectedEntity] = useState<string>(getInitialEntity);
  const [agreed, setAgreed] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [shopifyProducts, setShopifyProducts] = useState<{ id: string; title: string; handle: string; variants: { edges: { node: { id: string } }[] } }[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const businessNameRef = useRef<HTMLInputElement>(null);

  const selectedPlan = BF_PLANS.find((p) => p.id === selectedPlanId) ?? BF_PLANS[1];

  // Sync plan + entity from URL params whenever they change
  useEffect(() => {
    const validEntities = ['llc', 'scorp', 'soleprop', 'ccorp'];
    if (planParam && BF_PLANS.find((p) => p.id === planParam)) {
      setSelectedPlanId(planParam);
    }
    if (entityParam && validEntities.includes(entityParam)) {
      setSelectedEntity(entityParam);
    }
  }, [planParam, entityParam]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // Load quiz data from session
    try {
      const ans = sessionStorage.getItem('bf_quiz_answers');
      const res = sessionStorage.getItem('bf_quiz_result');
      if (ans) setQuizAnswers(JSON.parse(ans));
      if (res) setQuizResult(JSON.parse(res));
    } catch { /* ignore */ }

    // Fetch all Shopify products (same pattern as divorce page)
    const fetchProducts = async () => {
      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/shopify-store-products`);
        const data = await res.json();
        if (data.products) setShopifyProducts(data.products);
      } catch {
        // silently fail — caught at submit time
      } finally {
        setProductsLoaded(true);
      }
    };
    fetchProducts();
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!agreed) return;

    const customerName = nameRef.current?.value?.trim() ?? '';
    const customerEmail = emailRef.current?.value?.trim() ?? '';
    const customerPhone = phoneRef.current?.value?.trim() ?? '';
    const businessName = businessNameRef.current?.value?.trim() ?? '';

    if (!customerName || !customerEmail) {
      setErrorMsg('Please fill in your name and email.');
      return;
    }

    setSubmitState('submitting');
    setErrorMsg('');

    try {
      // Path 2 gate: the purchase must be tied to a Genie account so the
      // order carries a unique genie_id. Anonymous buyers go to signup/log in
      // first and are returned here afterwards.
      const currentUrl = window.location.pathname + window.location.search;
      const guard = await checkoutGenieIdGuard(user, currentUrl);
      if (guard.ok === false) {
        if (handleCheckoutGuard(guard, currentUrl, navigate)) {
          return;
        }
        setSubmitState('idle');
        setErrorMsg(
          'Your account is not fully set up yet. Please contact us before completing checkout.'
        );
        return;
      }

      // Find the matching Shopify product by keyword — same pattern as divorce page
      const keyword = BF_PLAN_KEYWORDS[selectedPlanId] ?? selectedPlanId;
      const matchedProduct =
        shopifyProducts.find((p) => p.title.toLowerCase() === keyword) ||
        shopifyProducts.find((p) => {
          const t = p.title.toLowerCase();
          const h = p.handle.toLowerCase();
          return t.includes(keyword) || h.includes(keyword);
        }) ||
        shopifyProducts.find((p) => {
          const t = p.title.toLowerCase();
          const h = p.handle.toLowerCase();
          const words = keyword.split(/\s+/).filter((w) => w.length > 2);
          return words.every((w) => t.includes(w) || h.includes(w));
        });

      const variantId = matchedProduct?.variants?.edges?.[0]?.node?.id ?? null;
      if (!variantId) throw new Error('Could not load product details. Please refresh and try again.');

      const entityLabels: Record<string, string> = { llc: 'LLC', scorp: 'S-Corp', soleprop: 'Sole Proprietorship', ccorp: 'C-Corporation' };
      const entityLabel = entityLabels[selectedEntity] ?? selectedEntity;

      // Build cart-level attributes (show on Shopify order)
      const cartAttributes: { key: string; value: string }[] = [
        { key: 'genie_id', value: guard.genieId },
        { key: 'Customer Name', value: customerName },
        { key: 'Email', value: customerEmail },
        { key: 'Package', value: selectedPlan.name },
        { key: 'Entity Type', value: entityLabel },
      ];
      if (businessName) cartAttributes.push({ key: 'Business Name', value: businessName });
      if (customerPhone) cartAttributes.push({ key: 'Phone', value: customerPhone });
      if (quizResult) cartAttributes.push({ key: 'Quiz Recommendation', value: quizResult.title });
      quizAnswers.forEach((qa, i) => {
        cartAttributes.push({ key: `Quiz Q${i + 1}: ${qa.question}`, value: qa.answer });
      });

      // Build order note
      const noteLines = [
        `Customer Name: ${customerName}`,
        `Email: ${customerEmail}`,
        customerPhone ? `Phone: ${customerPhone}` : '',
        businessName ? `Business Name: ${businessName}` : '',
        `Package: ${selectedPlan.name}`,
        `Entity Type: ${entityLabel}`,
        quizResult ? `Quiz Recommendation: ${quizResult.title}` : '',
        quizAnswers.length > 0 ? '--- Quiz Answers ---' : '',
        ...quizAnswers.map((qa) => `${qa.question}: ${qa.answer}`),
      ].filter(Boolean);

      // Also pass as line item attributes so they appear under the product on checkout
      const lineAttributes = cartAttributes.map((a) => ({ key: a.key, value: a.value }));

      const res = await fetch(
        `${SUPABASE_URL}/functions/v1/shopify-store-products?action=createCart`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...await shopifyAuthHeaders() },
          body: JSON.stringify({
            lines: [{ merchandiseId: variantId, quantity: 1, attributes: lineAttributes }],
            attributes: [
              ...cartAttributes,
              { key: 'Order Note', value: noteLines.join('\n') },
            ],
          }),
        }
      );

      const data = await res.json();
      const checkoutUrl = data?.cart?.checkoutUrl;

      if (!checkoutUrl) throw new Error('Could not create Shopify checkout. Please try again.');

      window.location.href = checkoutUrl;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setErrorMsg(msg);
      setSubmitState('error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafcff]">
      <Navbar />

      <main className="flex-1 pt-[88px]">
        {/* Top trust bar */}
        <div className="w-full bg-[#00cfff]/10 border-b border-[#00cfff]/20 px-6 py-3 flex items-center justify-center gap-6 flex-wrap">
          {[
            { icon: 'ri-lock-2-line', text: 'Secure checkout' },
            { icon: 'ri-shield-check-line', text: 'Licensed LDA #2018007072' },
            { icon: 'ri-customer-service-2-line', text: 'Support included' },
          ].map((b) => (
            <span key={b.text} className="flex items-center gap-1.5 text-xs text-gray-600 font-medium whitespace-nowrap">
              <i className={`${b.icon} text-[#00cfff]`}></i>
              {b.text}
            </span>
          ))}
        </div>

        <div className="max-w-5xl mx-auto px-6 py-10 md:py-14">
          {/* Page header */}
          <div className="mb-10">
            <Link
              to="/business-formation"
              className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 cursor-pointer transition-colors mb-6 whitespace-nowrap w-fit"
            >
              <i className="ri-arrow-left-line"></i>
              Back to Business Formation
            </Link>
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-2">Complete Your Order</h1>
            <p className="text-sm text-gray-500 leading-relaxed">
              You&apos;re one step away from getting your business legally formed. Fill in your details below — you&apos;ll complete payment securely via Shopify.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-10 items-start">
            {/* LEFT — Form */}
            <div>
              <form onSubmit={handleSubmit} className="flex flex-col gap-8">

                {/* Quiz summary callout */}
                {quizAnswers.length > 0 && quizResult && (
                  <div className="bg-[#00cfff]/5 border border-[#00cfff]/30 rounded-2xl p-5 flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
                        <i className="ri-questionnaire-line text-black text-sm"></i>
                      </div>
                      <p className="text-sm font-black text-black">Based on your quiz responses</p>
                    </div>
                    <p className="text-xs text-black/60 leading-relaxed -mt-1">
                      Many people in similar situations consider the <strong className="text-black">{quizResult.title}</strong> package.
                      This is general information only — the final choice is always yours.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {quizAnswers.map((qa, i) => (
                        <div key={i} className="bg-white rounded-lg px-3 py-2 border border-[#00cfff]/20">
                          <p className="text-13px text-gray-400 font-semibold uppercase tracking-wide leading-tight">{qa.question}</p>
                          <p className="text-xs text-gray-800 font-semibold mt-0.5">{qa.answer}</p>
                        </div>
                      ))}
                    </div>
                    <p className="text-13px text-gray-400 leading-relaxed">
                      The Legal Document Genie (LDA #2018007072) does not provide legal, tax, or financial advice. All decisions are your responsibility.
                    </p>
                  </div>
                )}

                {/* Package selection */}
                <div>
                  <h2 className="text-base font-black text-gray-900 mb-1">Choose your package</h2>
                  <p className="text-xs text-gray-400 mb-4">You can change this at any time before we begin.</p>
                  <BFPlanSelector
                    plans={BF_PLANS}
                    selectedId={selectedPlanId}
                    onSelect={setSelectedPlanId}
                    suggestedTier={quizResult?.entity ? (() => {
                      const m: Record<string, string> = { llc: 'fullbuild', scorp: 'empire', soleprop: 'foundation', foundation: 'foundation', fullbuild: 'fullbuild', empire: 'empire' };
                      return m[quizResult.entity] ?? undefined;
                    })() : undefined}
                  />
                </div>

                <div className="border-t border-gray-100" />

                {/* Entity type selection */}
                <div>
                  <h2 className="text-base font-black text-gray-900 mb-1">Select your entity type</h2>
                  <p className="text-xs text-gray-400 mb-4">
                    Choose the business structure you want us to prepare documents for.
                    {quizResult && (
                      <span className="ml-1 text-[#00cfff] font-semibold">
                        Your quiz responses commonly align with {quizResult.title}.
                      </span>
                    )}
                  </p>
                  <div className="flex flex-col gap-2">
                    {[
                      { value: 'llc', label: 'LLC', desc: 'Limited Liability Company — most common structure' },
                      { value: 'scorp', label: 'S-Corp', desc: 'S-Corporation — often chosen for tax efficiency at higher income' },
                      { value: 'soleprop', label: 'Sole Prop / DBA', desc: 'Sole Proprietorship or DBA — simplest setup' },
                      { value: 'ccorp', label: 'C-Corp', desc: 'C-Corporation — investor-ready, unlimited shareholders' },
                    ].map((opt) => {
                      const isChosen = selectedEntity === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setSelectedEntity(opt.value)}
                          className={`flex items-center gap-4 px-4 py-3.5 rounded-xl border-2 cursor-pointer transition-all text-left ${
                            isChosen ? 'border-gray-900 bg-gray-900/5' : 'border-gray-100 bg-white hover:border-gray-300'
                          }`}
                        >
                          <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                            isChosen ? 'border-gray-900 bg-gray-900' : 'border-gray-300 bg-white'
                          }`}>
                            {isChosen && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                          <div className="flex-1">
                            <span className={`text-sm font-black ${isChosen ? 'text-gray-900' : 'text-gray-700'}`}>
                              {opt.label}
                            </span>
                            <p className="text-xs text-gray-400 mt-0.5">{opt.desc}</p>
                          </div>
                          {quizResult && (
                            (opt.value === quizResult.entity ||
                              (quizResult.entity === 'fullbuild' && opt.value === 'llc') ||
                              (quizResult.entity === 'empire' && opt.value === 'scorp') ||
                              (quizResult.entity === 'foundation' && opt.value === 'soleprop') ||
                              (quizResult.entity === 'ccorp' && opt.value === 'ccorp'))
                          ) && (
                            <span className="text-xs bg-[#00cfff] text-black font-black px-2 py-0.5 rounded-full whitespace-nowrap">
                              Quiz Result
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-gray-400 mt-3 leading-relaxed">
                    We prepare documents based on the entity type you select above. We do not determine or recommend what you should choose — all decisions are your responsibility.
                  </p>
                </div>

                <div className="border-t border-gray-100" />

                {/* Personal info */}
                <div>
                  <h2 className="text-base font-black text-gray-900 mb-1">Your information</h2>
                  <p className="text-xs text-gray-400 mb-4">Where should we send your order details?</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Full Name</label>
                      <input
                        ref={nameRef}
                        type="text"
                        name="name"
                        required
                        placeholder="Jane Smith"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                        Business Name <span className="text-gray-300 font-normal">(optional — if you have one in mind)</span>
                      </label>
                      <input
                        ref={businessNameRef}
                        type="text"
                        name="businessName"
                        placeholder="e.g. Acme Holdings LLC"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Email Address</label>
                      <input
                        ref={emailRef}
                        type="email"
                        name="email"
                        required
                        placeholder="jane@email.com"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Phone Number <span className="text-gray-300 font-normal">(optional)</span></label>
                      <input
                        ref={phoneRef}
                        type="tel"
                        name="phone"
                        placeholder="(555) 000-0000"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-100" />

                {/* Shopify payment note */}
                <div className="bg-gray-50 border border-gray-100 rounded-xl px-5 py-4 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center flex-shrink-0">
                    <i className="ri-secure-payment-line text-gray-700 text-lg"></i>
                  </div>
                  <div>
                    <p className="text-sm font-black text-gray-800 mb-1">Secure payment via Shopify</p>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      After clicking the button below, you&apos;ll be taken to our secure Shopify checkout to complete payment. Accepts all major cards, Shop Pay, Apple Pay, and BNPL options.
                    </p>
                  </div>
                </div>

                {/* BNPL note */}
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 flex items-start gap-3">
                  <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <i className="ri-calendar-check-line text-emerald-600 text-sm"></i>
                  </div>
                  <div>
                    <p className="text-xs font-black text-emerald-700">Buy Now, Pay Later available</p>
                    <p className="text-xs text-emerald-600 mt-0.5">
                      Split your payment into manageable monthly installments — {selectedPlan.bnpl} with Shop Pay, Klarna, or Affirm.
                    </p>
                  </div>
                </div>

                <div className="border-t border-gray-100" />

                {/* Guarantee badge */}
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <i className="ri-shield-star-line text-emerald-600 text-base"></i>
                  </div>
                  <div>
                    <p className="text-sm font-black text-emerald-800">If anything is incorrect, we fix it at no cost.</p>
                    <p className="text-xs text-emerald-600 mt-0.5 leading-relaxed">
                      We stand behind every document we prepare. If there&apos;s an error on our end, we correct it — no questions asked.
                    </p>
                  </div>
                </div>

                {/* Clickwrap disclaimer + checkbox */}
                <div className="flex flex-col gap-4">
                  {/* Display text */}
                  <div className="p-5 bg-gray-50 rounded-xl border border-gray-100">
                    <p className="text-xs text-gray-500 leading-relaxed">
                      By placing your order, you agree to our{' '}
                      <a href="/terms-and-conditions" className="underline font-semibold text-gray-700 hover:text-gray-900 cursor-pointer">Terms of Service</a>{' '}
                      and acknowledge that The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072), not a law firm, and does not provide legal advice.
                    </p>
                  </div>

                  {/* Required checkbox */}
                  <div>
                    <label className="flex items-start gap-3 cursor-pointer group">
                      <button
                        type="button"
                        onClick={() => setAgreed(!agreed)}
                        className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors cursor-pointer ${
                          agreed ? 'bg-[#00cfff] border-[#00cfff]' : 'bg-white border-gray-300 group-hover:border-gray-400'
                        }`}
                      >
                        {agreed && <i className="ri-check-line text-white text-xs font-black"></i>}
                      </button>
                      <span className="text-sm text-gray-600 leading-relaxed">
                        I understand The Legal Document Genie prepares legal documents only. I am representing myself and have selected my own documents. No attorney-client relationship is created by this purchase.
                      </span>
                    </label>
                  </div>
                </div>

                {/* Error message */}
                {errorMsg && (
                  <p className="text-sm text-red-500 text-center -mt-4">{errorMsg}</p>
                )}

                {/* Submit — launches Shopify */}
                <button
                  type="submit"
                  disabled={!agreed || submitState === 'submitting' || !productsLoaded}
                  className={`w-full py-4 rounded-xl font-black text-base whitespace-nowrap cursor-pointer transition-all ${
                    agreed && productsLoaded
                      ? 'bg-gray-900 text-white hover:bg-gray-800'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {submitState === 'submitting' ? (
                    <span className="flex items-center justify-center gap-2">
                      <i className="ri-loader-4-line animate-spin"></i>
                      Preparing your checkout...
                    </span>
                  ) : (
                    <>
                      Proceed to Checkout &mdash;{' '}
                      {{ llc: 'LLC', scorp: 'S-Corp', soleprop: 'Sole Prop', ccorp: 'C-Corp' }[selectedEntity as 'llc' | 'scorp' | 'soleprop' | 'ccorp'] ?? selectedEntity}
                      {' \u00B7 '}{selectedPlan.name}{' \u00B7 '}{selectedPlan.priceDisplay}
                    </>
                  )}
                </button>

                <p className="text-xs text-gray-400 text-center leading-relaxed -mt-4">
                  You&apos;ll be redirected to Shopify to complete payment securely. By proceeding, you agree to our{' '}
                  <a href="/terms-and-conditions" className="underline hover:text-gray-600 cursor-pointer">Terms &amp; Conditions</a>{' '}
                  and{' '}
                  <a href="/privacy-policy" className="underline hover:text-gray-600 cursor-pointer">Privacy Policy</a>.
                </p>
              </form>
            </div>

            {/* RIGHT — Order summary */}
            <div>
              <BFOrderSummary plan={selectedPlan} quizAnswers={quizAnswers} quizResult={quizResult} selectedEntity={selectedEntity} />
            </div>
          </div>
        </div>

        {/* FAQ section */}
        <div className="border-t border-gray-100 mt-10">
          <CheckoutFaq />
        </div>
      </main>

      <Footer />
      <TalkToHuman />
    </div>
  );
};

export default BusinessFormationCheckoutPage;
