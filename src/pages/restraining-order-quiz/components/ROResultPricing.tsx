import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { checkoutGenieIdGuard, handleCheckoutGuard, shopifyAuthHeaders } from '@/lib/genie-checkout';
import type { PricingPlan, QuizAnswer, DocumentItem } from '../types';

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL;

const openShopifyProductWithGenie = (productUrl: string, genieId: string): void => {
  const url = new URL(productUrl);
  url.searchParams.set('genie_id', genieId);
  window.open(url.toString(), '_blank');
};

interface ShopifyVariant {
  id: string;
  title: string;
  price: { amount: string; currencyCode: string };
  availableForSale: boolean;
}

interface ShopifyProduct {
  id: string;
  title: string;
  handle: string;
  variants: { edges: { node: ShopifyVariant }[] };
}

interface ROResultPricingProps {
  plans: PricingPlan[];
  answers: QuizAnswer[];
  documents: DocumentItem[];
  recommendedPlanName?: string;
}

const buildCartAttributes = (
  answers: QuizAnswer[],
  documents: DocumentItem[],
  planName: string
) => {
  const attrs = [
    { key: 'Case Type', value: 'Restraining Order' },
    { key: 'Selected Package', value: planName },
    { key: 'Quiz Completed', value: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) },
  ];

  answers.forEach((a) => {
    const label = a.questionId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    attrs.push({ key: `Quiz - ${label}`, value: a.value.replace(/_/g, ' ') });
  });

  const selectedDocs = documents
    .filter((d) => d.selected)
    .map((d) => `${d.code} - ${d.name}`)
    .join('; ');

  if (selectedDocs) attrs.push({ key: 'Documents Requested', value: selectedDocs });
  attrs.push({ key: 'Document Count', value: String(documents.filter((d) => d.selected).length) });

  return attrs;
};

const ROResultPricing = ({ plans, answers, documents, recommendedPlanName }: ROResultPricingProps) => {
  const popularPlan = recommendedPlanName
    ? (plans.find((p) => p.name === recommendedPlanName) ?? plans.find((p) => p.popular)!)
    : plans.find((p) => p.popular)!;
  const { user } = useAuth();
  const navigate = useNavigate();
  const basicPlan = plans.find((p) => p.name === "Genie, Let's Get Started")!;

  const [shopifyProducts, setShopifyProducts] = useState<ShopifyProduct[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [buyingNow, setBuyingNow] = useState<string | null>(null);
  const [buyNowError, setBuyNowError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/shopify-store-products`);
        const data = await res.json();
        if (data.products) setShopifyProducts(data.products);
      } catch {
        // silently fail
      } finally {
        setProductsLoaded(true);
      }
    };
    fetchProducts();
  }, []);

  const findVariant = (plan: PricingPlan): { product: ShopifyProduct; variant: ShopifyVariant } | null => {
    const keyword = plan.productKeyword.toLowerCase();
    const handleMatch = shopifyProducts.find((p) => p.handle.toLowerCase() === keyword);
    const handleContains = !handleMatch
      ? shopifyProducts.find((p) => p.handle.toLowerCase().includes(keyword))
      : null;
    const words = keyword.split('-').filter(Boolean);
    const wordMatch = !handleMatch && !handleContains
      ? shopifyProducts.find((p) => {
          const t = p.title.toLowerCase();
          const h = p.handle.toLowerCase();
          return words.every((w) => t.includes(w) || h.includes(w));
        })
      : null;
    const product = handleMatch || handleContains || wordMatch || null;
    if (!product) return null;
    const variant = product.variants.edges[0]?.node;
    if (!variant) return null;
    return { product, variant };
  };

  const handleBuyNow = async (plan: PricingPlan) => {
    setBuyNowError(null);
    setBuyingNow(plan.name);

    // Path 2 gate: checkout requires a logged-in Genie account so the
    // order carries a unique genie_id. Anonymous buyers go to signup first.
    // This runs BEFORE any fallback so even a direct product link is gated.
    const currentUrl = window.location.pathname + window.location.search;
    const guard = await checkoutGenieIdGuard(user, currentUrl);
    if (guard.ok === false) {
      if (handleCheckoutGuard(guard, currentUrl, navigate)) {
        return;
      }
      setBuyNowError('Your account is not fully set up yet. Please contact us before checkout.');
      setBuyingNow(null);
      return;
    }
    const genieId = guard.genieId;

    const match = findVariant(plan);

    if (!match) {
      openShopifyProductWithGenie(plan.fallbackUrl, genieId);
      setBuyingNow(null);
      return;
    }

    const { variant } = match;

    try {
      sessionStorage.setItem('ro_quiz_order', JSON.stringify({
        packageName: plan.name,
        packagePrice: plan.price,
        documents: documents.filter((d) => d.selected).map((d) => ({ code: d.code, name: d.name })),
        answers,
        completedAt: new Date().toISOString(),
      }));
    } catch {
      // non-blocking
    }

    try {
      const res = await fetch(
        `${SUPABASE_URL}/functions/v1/shopify-store-products?action=createCart`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...await shopifyAuthHeaders() },
          body: JSON.stringify({
            lines: [
              {
                merchandiseId: variant.id,
                quantity: 1,
                attributes: [
                  { key: 'Case Type', value: 'Restraining Order' },
                  { key: 'Selected Package', value: plan.name },
                  { key: 'Selected Forms', value: documents.filter((d) => d.selected).map((d) => d.code).join(', ') },
                  { key: 'genie_id', value: genieId },
                ],
              },
            ],
            attributes: [...buildCartAttributes(answers, documents, plan.name), { key: 'genie_id', value: genieId }],
          }),
        }
      );

      const data = await res.json();

      if (data.userErrors && data.userErrors.length > 0) {
        setBuyNowError(data.userErrors[0].message);
        return;
      }

      const checkoutUrl = data.cart?.checkoutUrl;
      if (!checkoutUrl) {
        openShopifyProductWithGenie(plan.fallbackUrl, genieId);
        return;
      }

      window.open(checkoutUrl, '_blank');
    } catch {
      openShopifyProductWithGenie(plan.fallbackUrl, genieId);
    } finally {
      setBuyingNow(null);
    }
  };

  return (
    <div className="mt-14">

      {/* ── RECOMMENDATION SECTION ── */}
      <div className="mb-10 rounded-2xl bg-gray-900 border-2 border-[#00cfff] px-6 py-7 flex flex-col gap-5">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 flex items-center justify-center rounded-full bg-[#00cfff]/20 flex-shrink-0">
            <i className="ri-award-line text-[#00cfff] text-xl"></i>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#00cfff] uppercase tracking-widest mb-1">
              Recommended for Your Situation
            </p>
            <h3 className="text-white font-black text-lg leading-tight">
              For most situations like yours, we recommend <span className="text-[#00cfff]">Genie Take This Off My Hands</span> to ensure everything is prepared quickly and correctly.
            </h3>
            <p className="text-white/50 text-xs mt-2 leading-relaxed">
              {popularPlan.tagline}
            </p>
          </div>
        </div>

        <button
          onClick={() => handleBuyNow(popularPlan)}
          disabled={buyingNow === popularPlan.name || !productsLoaded}
          className="w-full bg-[#00cfff] text-gray-900 font-black text-sm py-4 rounded-xl whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
        >
          {buyingNow === popularPlan.name ? (
            <>
              <div className="w-4 h-4 border-2 border-gray-900 border-t-transparent rounded-full animate-spin"></div>
              Opening Checkout...
            </>
          ) : (
            <>{popularPlan.cta}</>
          )}
        </button>

        {/* Secondary option */}
        <p className="text-center text-xs text-white/40">
          On a budget?{' '}
          <button
            onClick={() => handleBuyNow(basicPlan)}
            disabled={buyingNow === basicPlan.name || !productsLoaded}
            className="text-white/70 underline cursor-pointer hover:text-white transition-colors disabled:opacity-50"
          >
            Start with Genie, Let's Get Started ({basicPlan.price})
          </button>
        </p>
      </div>

      {/* Section header */}
      <div className="text-center mb-8">
        <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">
          Choose Your Package
        </p>
        <h3 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight mb-3">
          Three Levels of Protection
        </h3>
        <p className="text-sm text-gray-500 max-w-lg mx-auto leading-relaxed">
          Flat-rate pricing. No hourly fees. No surprises. All packages prepared by licensed California LDA professionals.
        </p>
      </div>

      {buyNowError && (
        <p className="text-xs text-red-500 text-center mb-4 bg-red-50 rounded-xl py-2 px-4">{buyNowError}</p>
      )}

      {/* Pricing cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`relative rounded-2xl flex flex-col ${
              plan.popular
                ? 'bg-gray-900 text-white border-2 border-[#00cfff] md:scale-105'
                : 'bg-white text-gray-900 border border-gray-100'
            }`}
          >
            {plan.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#00cfff] text-gray-900 text-xs font-black px-5 py-1.5 rounded-full whitespace-nowrap">
                ⭐ Most Chosen
              </div>
            )}

            <div className="p-7 flex flex-col flex-1">
              <h4 className={`text-base font-black mb-1 ${plan.popular ? 'text-white' : 'text-gray-900'}`}>
                {plan.name}
              </h4>
              <p className={`text-xs mb-5 leading-relaxed ${plan.popular ? 'text-white/60' : 'text-gray-400'}`}>
                {plan.tagline}
              </p>
              <div className="mb-6">
                <span className={`text-3xl font-black ${plan.popular ? 'text-[#00cfff]' : 'text-gray-900'}`}>
                  {plan.price}
                </span>
                <span className={`text-xs ml-1 ${plan.popular ? 'text-white/50' : 'text-gray-400'}`}>flat rate</span>
              </div>

              <ul className="flex flex-col gap-2.5 mb-7 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs">
                    <div className="w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="ri-check-line text-[#00cfff] font-black"></i>
                    </div>
                    <span className={plan.popular ? 'text-white/80' : 'text-gray-600'}>{f}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleBuyNow(plan)}
                disabled={buyingNow === plan.name || !productsLoaded}
                className={`w-full text-center font-black text-sm py-3.5 rounded-xl whitespace-nowrap cursor-pointer transition-colors disabled:opacity-70 flex items-center justify-center gap-2 ${
                  plan.popular
                    ? 'bg-[#00cfff] text-gray-900 hover:bg-[#00b8e6]'
                    : 'bg-gray-900 text-white hover:bg-gray-800'
                }`}
              >
                {buyingNow === plan.name ? (
                  <>
                    <div className={`w-4 h-4 border-2 border-t-transparent rounded-full animate-spin ${plan.popular ? 'border-gray-900' : 'border-white'}`}></div>
                    Opening...
                  </>
                ) : (
                  <>{plan.cta}</>
                )}
              </button>

              {plan.popular && (
                <p className="text-center text-xs mt-2.5 text-white/30">
                  Secure checkout via Shopify
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Guarantee */}
      <div className="mt-8 rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 px-6 py-6 flex flex-col sm:flex-row items-center gap-5">
        <div className="w-14 h-14 rounded-full bg-white border-4 border-gray-300 flex items-center justify-center flex-shrink-0">
          <i className="ri-award-line text-gray-600 text-2xl"></i>
        </div>
        <div className="text-center sm:text-left">
          <p className="text-sm font-black text-gray-900 mb-1">Court Acceptance Guarantee</p>
          <p className="text-xs text-gray-500 leading-relaxed max-w-xl">
            If your documents are rejected due to our preparation, we will fix them at no additional cost. We stand behind every package we prepare.
          </p>
        </div>
      </div>

      {/* Trust strip */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: 'ri-shield-check-line', label: 'Licensed & Bonded LDA', sub: 'LDA #2018007072 · California' },
          { icon: 'ri-time-line', label: '24–48 Hour Turnaround', sub: 'Genie Take This Off My Hands package' },
          { icon: 'ri-lock-2-line', label: 'Flat Fee — No Surprises', sub: 'One price, everything included' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl px-4 py-3.5">
            <div className="w-9 h-9 flex items-center justify-center rounded-full bg-[#00cfff]/10 flex-shrink-0">
              <i className={`${item.icon} text-[#00cfff] text-base`}></i>
            </div>
            <div>
              <p className="text-xs font-black text-gray-900">{item.label}</p>
              <p className="text-xs text-gray-400">{item.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-5 text-center text-xs text-gray-400">
        All plans include preparation of your selected documents based on California Courts standard forms. We do not provide legal advice.
      </p>
    </div>
  );
};

export default ROResultPricing;
