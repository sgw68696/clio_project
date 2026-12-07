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
  featuredImage?: { url: string };
  variants: { edges: { node: ShopifyVariant }[] };
}

interface CartAttribute {
  key: string;
  value: string;
}

interface EvictionResultPricingProps {
  plans: PricingPlan[];
  role: 'landlord' | 'tenant';
  answers: QuizAnswer[];
  documents: DocumentItem[];
}

// ─── Build a clean plain-text Case Summary (line item property) ───────────────
const buildCaseSummary = (
  role: 'landlord' | 'tenant',
  answers: QuizAnswer[],
  documents: DocumentItem[]
): string => {
  const lines: string[] = [
    'Case Type: Eviction',
    `Client Role: ${role === 'landlord' ? 'Landlord' : 'Tenant'}`,
  ];

  answers.forEach((a) => {
    const label = a.questionId
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    const value = a.value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    lines.push(`${label}: ${value}`);
  });

  const selectedForms = documents
    .filter((d) => d.selected)
    .map((d) => d.code)
    .join(', ');

  if (selectedForms) {
    lines.push(`Selected Forms: ${selectedForms}`);
  }

  return lines.join('\n');
};

// ─── Build Shopify cart attributes from quiz data ─────────────────────────────
// These travel through Shopify → Clio as order notes/attributes
const buildCartAttributes = (
  role: 'landlord' | 'tenant',
  answers: QuizAnswer[],
  documents: DocumentItem[],
  planName: string
): CartAttribute[] => {
  const attrs: CartAttribute[] = [];

  attrs.push({ key: 'Case Type', value: 'Eviction' });
  attrs.push({ key: 'Client Role', value: role === 'landlord' ? 'Landlord' : 'Tenant' });
  attrs.push({ key: 'Selected Package', value: planName });
  attrs.push({ key: 'Quiz Completed', value: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) });

  // Each quiz answer as its own attribute
  answers.forEach((a) => {
    const label = a.questionId
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    attrs.push({ key: `Quiz - ${label}`, value: a.value.replace(/_/g, ' ') });
  });

  // Selected documents as a comma-separated list
  const selectedDocs = documents
    .filter((d) => d.selected)
    .map((d) => `${d.code} - ${d.name}`)
    .join('; ');

  if (selectedDocs) {
    attrs.push({ key: 'Documents Requested', value: selectedDocs });
  }

  // Count for quick reference
  attrs.push({
    key: 'Document Count',
    value: String(documents.filter((d) => d.selected).length),
  });

  return attrs;
};

const EvictionResultPricing = ({ plans, role, answers, documents }: EvictionResultPricingProps) => {
  const popularPlan = plans.find((p) => p.popular);
  const navigate = useNavigate();
  const { user } = useAuth();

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
    const keyword = (plan.productKeyword || plan.name).toLowerCase();

    // 1. Exact phrase match in title (most precise)
    const exactMatch = shopifyProducts.find((p) =>
      p.title.toLowerCase().includes(keyword)
    );

    // 2. Exact phrase match in handle
    const handleMatch = !exactMatch
      ? shopifyProducts.find((p) =>
          p.handle.toLowerCase().includes(keyword.replace(/\s+/g, '-'))
        )
      : null;

    // 3. All words present in title (word-by-word fallback)
    const words = keyword.split(/\s+/).filter(Boolean);
    const wordMatch = !exactMatch && !handleMatch
      ? shopifyProducts.find((p) => {
          const t = p.title.toLowerCase();
          return words.every((w) => t.includes(w));
        })
      : null;

    const product = exactMatch || handleMatch || wordMatch || null;
    if (!product) return null;
    const variant = product.variants.edges[0]?.node;
    if (!variant) return null;
    return { product, variant };
  };

  const handleBuyNow = async (plan: PricingPlan) => {
    setBuyNowError(null);
    setBuyingNow(plan.name);

    // Path 2 gate: checkout requires a fully verified (aal2) Genie account so the
    // order carries a unique genie_id. Anonymous buyers go to signup and aal1
    // buyers get routed to the MFA gate first. This runs BEFORE any fallback so
    // even a direct product link is gated.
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
      if (plan.buyNowPath || plan.checkoutPath) {
        openShopifyProductWithGenie(plan.buyNowPath || plan.checkoutPath, genieId);
      }
      setBuyingNow(null);
      return;
    }

    const { variant } = match;

    // Build the clean Case Summary text (line item property)
    const caseSummary = buildCaseSummary(role, answers, documents);

    // Build cart-level attributes to carry into Clio via Shopify order
    const attributes = buildCartAttributes(role, answers, documents, plan.name);

    // Genie ID rides both at cart level and on the line item so Make/Clio
    // can always tie the order to the correct Genie account.
    attributes.unshift({ key: 'genie_id', value: genieId });

    // Save quiz summary to sessionStorage so the confirmation page can display it
    try {
      const orderSummary = {
        role,
        packageName: plan.name,
        packagePrice: plan.price,
        documents: documents
          .filter((d) => d.selected)
          .map((d) => ({ code: d.code, name: d.name })),
        answers,
        completedAt: new Date().toISOString(),
      };
      sessionStorage.setItem('eviction_quiz_order', JSON.stringify(orderSummary));
    } catch {
      // sessionStorage unavailable — non-blocking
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
                // Line item properties — appear directly on the order line in Shopify/Clio
                attributes: [
                  { key: 'Case Summary', value: caseSummary },
                  { key: 'Case Type', value: 'Eviction' },
                  { key: 'Client Role', value: role === 'landlord' ? 'Landlord' : 'Tenant' },
                  { key: 'Selected Forms', value: documents.filter((d) => d.selected).map((d) => d.code).join(', ') },
                  { key: 'genie_id', value: genieId },
                ],
              },
            ],
            // Cart-level attributes — appear in order notes section
            attributes,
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
        if (plan.buyNowPath || plan.checkoutPath) {
          openShopifyProductWithGenie(plan.buyNowPath || plan.checkoutPath, genieId);
        }
        return;
      }

      window.open(checkoutUrl, '_blank');
    } catch {
      if (plan.buyNowPath || plan.checkoutPath) {
        openShopifyProductWithGenie(plan.buyNowPath || plan.checkoutPath, genieId);
      }
    } finally {
      setBuyingNow(null);
    }
  };

  return (
    <div className="mt-14">
      {/* ── Restraining Order Cross-Sell Banner ── */}
      <div className="mb-10 rounded-2xl bg-red-50 border border-red-200 px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 flex items-center justify-center rounded-full bg-red-100 flex-shrink-0">
            <i className="ri-shield-check-line text-red-500 text-xl"></i>
          </div>
          <div>
            <p className="text-sm font-black text-gray-900 mb-0.5">Need Immediate Protection?</p>
            <p className="text-xs text-gray-500 leading-relaxed max-w-md">
              If your situation involves threats, harassment, or safety concerns, we can help you prepare a restraining order quickly.
            </p>
          </div>
        </div>
        <a
          href="/restraining-order"
          className="flex-shrink-0 bg-red-500 text-white font-black text-sm px-6 py-3 rounded-xl whitespace-nowrap cursor-pointer hover:bg-red-600 transition-colors"
        >
          Start Protection &rarr;
        </a>
      </div>

      {/* Section header */}
      <div className="text-center mb-10">
        <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">
          You Know What You Need — Now Take Action
        </p>
        <h3 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight mb-3">
          Choose Your Package &amp; Get Started Today
        </h3>
        <p className="text-sm text-gray-500 max-w-lg mx-auto leading-relaxed">
          {role === 'landlord'
            ? 'Flat-rate pricing. We prepare your eviction documents quickly and correctly — so you can take action without delays.'
            : 'Flat-rate pricing. We prepare your response documents based on your situation — so you can protect your rights without confusion.'}
        </p>
      </div>

      {/* Recommended callout banner */}
      {popularPlan && (
        <div className="mb-8 rounded-2xl bg-gray-900 border-2 border-[#00cfff] px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#00cfff]/20 flex-shrink-0">
              <i className="ri-award-line text-[#00cfff] text-xl"></i>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#00cfff] uppercase tracking-widest mb-0.5">
                {role === 'landlord' ? 'Recommended for Most Landlords' : 'Recommended for Most Tenants'}
              </p>
              <p className="text-white font-black text-base">
                {popularPlan.name} — {popularPlan.price}
              </p>
              <p className="text-white/50 text-xs mt-0.5">{popularPlan.tagline}</p>
            </div>
          </div>
          <button
            onClick={() => handleBuyNow(popularPlan)}
            disabled={buyingNow === popularPlan.name || !productsLoaded}
            className="bg-[#00cfff] text-gray-900 font-black text-sm px-7 py-3.5 rounded-xl whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors flex-shrink-0 disabled:opacity-70 flex items-center gap-2"
          >
            {buyingNow === popularPlan.name ? (
              <>
                <div className="w-4 h-4 border-2 border-gray-900 border-t-transparent rounded-full animate-spin"></div>
                Opening Checkout...
              </>
            ) : (
              <>Buy Now — {popularPlan.price} &rarr;</>
            )}
          </button>
        </div>
      )}

      {buyNowError && (
        <p className="text-xs text-red-500 text-center mb-4">{buyNowError}</p>
      )}

      {/* Pricing cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`relative rounded-2xl flex flex-col md:min-h-[27rem] ${
              plan.popular
                ? 'bg-gray-900 text-white border-2 border-[#00cfff] md:scale-105'
                : 'bg-white text-gray-900 border border-gray-100'
            }`}
          >
            {plan.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#00cfff] text-gray-900 text-xs font-black px-5 py-1.5 rounded-full whitespace-nowrap">
                {role === 'landlord' ? 'Most Popular' : 'Most Chosen'}
              </div>
            )}

            <div className="p-7 flex flex-col flex-1">
              <h4 className={`text-base font-black mb-1 ${plan.popular ? 'text-white' : 'text-gray-900'}`}>
                {plan.name}
              </h4>
              <p className={`text-xs mb-5 ${plan.popular ? 'text-white/60' : 'text-gray-400'}`}>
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

              {/* Buy Now — only CTA */}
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
                  <>Buy Now — {plan.price}</>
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

      {/* Compliance note */}
      <div className="mt-10 p-5 bg-gray-50 rounded-xl border border-gray-100 flex items-start gap-3">
        <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
          <i className="ri-information-line text-lg text-gray-400"></i>
        </div>
        <p className="text-xs text-gray-500 leading-relaxed">
          <strong className="text-gray-700">Important:</strong> We prepare your documents based on the information you provide. We are not a law firm and do not provide legal advice or represent you in court. The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072) in California. Most customers use this service to complete their filings quickly and correctly.
        </p>
      </div>

      {/* Satisfaction Guarantee Badge */}
      <div className="mt-5 rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/60 px-6 py-7 flex flex-col sm:flex-row items-center gap-6">
        {/* Badge circle */}
        <div className="flex-shrink-0 w-20 h-20 rounded-full bg-white border-4 border-emerald-400 flex flex-col items-center justify-center">
          <i className="ri-medal-2-line text-emerald-500 text-2xl leading-none"></i>
          <span className="text-emerald-600 font-black text-12px uppercase tracking-wider mt-0.5 leading-tight text-center">100%<br/>Satisfied</span>
        </div>
        {/* Text */}
        <div className="flex-1 text-center sm:text-left">
          <p className="text-base font-black text-gray-900 mb-1">Our Satisfaction Guarantee</p>
          <p className="text-sm text-gray-600 leading-relaxed max-w-xl">
            If we make an error in preparing your documents, we&apos;ll correct it at <strong>no additional charge</strong> — guaranteed. We stand behind every filing package we prepare. Your confidence in us matters more than anything.
          </p>
        </div>
        {/* Badges row */}
        <div className="flex flex-col gap-2 flex-shrink-0">
          {[
            { icon: 'ri-shield-check-line', text: 'Error-Free Guarantee' },
            { icon: 'ri-customer-service-2-line', text: 'Dedicated Support' },
            { icon: 'ri-secure-payment-line', text: 'Secure Checkout' },
          ].map((b) => (
            <div key={b.text} className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 border border-emerald-100">
              <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                <i className={`${b.icon} text-emerald-500 text-sm`}></i>
              </div>
              <span className="text-xs font-semibold text-gray-700 whitespace-nowrap">{b.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Trust strip */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: 'ri-shield-check-line', label: 'Licensed & Bonded LDA', sub: 'LDA #2018007072 · California' },
          { icon: 'ri-time-line', label: '24–48 Hour Turnaround', sub: 'Documents ready fast' },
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
        All plans include preparation of your selected documents based on California Courts standard forms.{' '}
        We do not provide legal advice.
      </p>
    </div>
  );
};

export default EvictionResultPricing;
