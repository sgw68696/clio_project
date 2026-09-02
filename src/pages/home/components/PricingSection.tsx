import { useState, useEffect } from 'react';
import { useCart } from '@/hooks/useCart';

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL;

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
  featuredImage: { url: string } | null;
  priceRange: {
    minVariantPrice: { amount: string; currencyCode: string };
  };
  variants: { edges: { node: ShopifyVariant }[] };
  availableForSale: boolean;
}

interface PlanConfig {
  id: string;
  name: string;
  price: string;
  tagline: string;
  popular: boolean;
  features: string[];
  cta: string;
  financing: string | null;
  filingNote?: string;
  handleKeywords: string[];
}

const PLAN_CONFIGS: PlanConfig[] = [
  {
    id: 'starter',
    name: 'Starter Divorce',
    price: '$1,299',
    tagline: 'Get your documents prepared and ready to file',
    popular: false,
    features: [
      'Document preparation',
      'California court-compliant forms',
      'Filing instructions',
      'Standard turnaround',
    ],
    cta: 'Get Started',
    financing: null,
    handleKeywords: ['starter', 'basic', 'starter-divorce'],
  },
  {
    id: 'confident',
    name: 'Confident Divorce',
    price: '$1,799',
    tagline: 'Most Popular — We handle the filing for you',
    popular: true,
    features: [
      'Everything in Starter',
      'Reviewed for accuracy',
      'Filing INCLUDED — we handle it for you',
      '48-hour turnaround',
      'Court acceptance guarantee',
    ],
    cta: 'Start With Confident',
    financing: 'Most people choose this to avoid mistakes and delays',
    filingNote: 'No courthouse confusion. No paperwork stress. We handle the entire filing process for you.',
    handleKeywords: ['confident', 'genie', 'confident-divorce'],
  },
  {
    id: 'vip',
    name: 'VIP Divorce Support',
    price: '$2,499',
    tagline: 'White-glove service from start to finish',
    popular: false,
    features: [
      'Everything in Confident',
      'Priority handling',
      'VIP support',
      'Fastest turnaround',
    ],
    cta: 'Go VIP',
    financing: null,
    handleKeywords: ['vip', 'full-wish', 'vip-divorce', 'full wish', 'vip-divorce-support'],
  },
];

const matchProductToPlan = (product: ShopifyProduct, plan: PlanConfig): boolean => {
  const handle = product.handle.toLowerCase();
  const title = product.title.toLowerCase();
  return plan.handleKeywords.some(kw => handle.includes(kw) || title.includes(kw));
};

const PricingSection = () => {
  const [shopifyProducts, setShopifyProducts] = useState<ShopifyProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const { addItem, openCart } = useCart();
  const [addedPlan, setAddedPlan] = useState<string | null>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/shopify-store-products`);
        if (!res.ok) return;
        const data = await res.json();
        const products: ShopifyProduct[] = data.products || [];
        const divorceProducts = products.filter(p => {
          const t = p.title.toLowerCase();
          const h = p.handle.toLowerCase();
          return t.includes('divorce') || h.includes('divorce') || t.includes('starter') || t.includes('confident') || t.includes('vip') || t.includes('genie') || t.includes('wish');
        });
        setShopifyProducts(divorceProducts);
      } catch {
        // silently fail
      } finally {
        setLoadingProducts(false);
      }
    };
    fetchProducts();
  }, []);

  const getProductForPlan = (plan: PlanConfig): ShopifyProduct | null => {
    if (shopifyProducts.length === 0) return null;
    return shopifyProducts.find(p => matchProductToPlan(p, plan)) || null;
  };

  const handleAddToCart = (plan: PlanConfig) => {
    const product = getProductForPlan(plan);
    if (!product) {
      window.location.href = `/checkout?plan=${plan.id}`;
      return;
    }
    const firstVariant = product.variants?.edges?.[0]?.node;
    if (!firstVariant) return;

    addItem({
      variantId: firstVariant.id,
      productId: product.id,
      title: product.title,
      variantTitle: firstVariant.title,
      price: firstVariant.price.amount,
      currencyCode: firstVariant.price.currencyCode,
      imageUrl: product.featuredImage?.url || '',
    });
    setAddedPlan(plan.id);
    setTimeout(() => setAddedPlan(null), 2500);
    openCart();
  };

  const getCtaHref = (plan: PlanConfig): string => {
    const product = getProductForPlan(plan);
    if (product) return `/store/product/${product.id.split('/').pop()}`;
    return `/checkout?plan=${plan.id}`;
  };

  return (
    <section id="pricing-section" className="w-full bg-[#f9fafb] py-16 sm:py-24 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10 sm:mb-16">
          <p className="text-xs font-bold tracking-widest text-[#00cfff] uppercase mb-4">Transparent Pricing</p>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
            Choose the Level of Support You Need
          </h2>
          <p className="text-sm sm:text-base text-gray-500 max-w-xl mx-auto leading-relaxed">
            No hidden fees. No hourly billing surprises. Flat-rate pricing so you can plan with confidence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 items-end">
          {PLAN_CONFIGS.map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-2xl flex flex-col transition-transform ${
                plan.popular
                  ? 'bg-gray-900 text-white border-2 border-[#00cfff] md:-translate-y-4 md:scale-[1.03]'
                  : 'bg-white text-gray-900 border border-gray-100'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#00cfff] text-gray-900 text-xs font-black px-5 py-1.5 rounded-full whitespace-nowrap">
                  Most Popular
                </div>
              )}

              <div className="p-6 sm:p-8 flex flex-col flex-1">
                <h3 className={`text-base sm:text-lg font-black mb-1 ${plan.popular ? 'text-white' : 'text-gray-900'}`}>
                  {plan.name}
                </h3>
                <p className={`text-xs mb-5 sm:mb-6 leading-snug ${plan.popular ? 'text-[#00cfff] font-semibold' : 'text-gray-400'}`}>
                  {plan.tagline}
                </p>

                {plan.popular && (
                  <div className="mb-4 bg-[#00cfff]/20 border border-[#00cfff]/40 rounded-lg px-4 py-3 flex items-center gap-2">
                    <span className="text-base">✅</span>
                    <span className="text-sm font-black text-[#00cfff] tracking-tight">We File Everything for You</span>
                  </div>
                )}

                <div className="mb-2">
                  <span className={`text-3xl sm:text-4xl font-black ${plan.popular ? 'text-white' : 'text-gray-900'}`}>
                    {plan.price}
                  </span>
                  <span className={`text-sm ml-1 ${plan.popular ? 'text-white/50' : 'text-gray-400'}`}>flat rate</span>
                </div>

                {plan.popular && (
                  <p className="text-xs text-white/50 mb-3 leading-snug">
                    Most people spend $5,000–$15,000 on attorneys
                  </p>
                )}

                {plan.financing && (
                  <div className="mb-5">
                    <p className={`text-xs font-semibold ${plan.popular ? 'text-[#00cfff]' : 'text-gray-500'}`}>
                      {plan.financing}
                    </p>
                    {plan.popular && (
                      <p className="text-xs text-white/55 mt-1.5 leading-snug">
                        Most people choose this to avoid mistakes and delays
                      </p>
                    )}
                  </div>
                )}

                {!plan.financing && <div className="mb-5" />}

                {plan.filingNote && (
                  <div className="mb-5 bg-white/10 rounded-lg px-4 py-3 border border-white/20">
                    <p className="text-xs text-white/80 leading-relaxed italic">
                      {plan.filingNote}
                    </p>
                  </div>
                )}

                <ul className="flex flex-col gap-3 mb-6 sm:mb-8 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <i className={`ri-check-line text-base font-black ${plan.popular ? 'text-[#00cfff]' : 'text-emerald-500'}`}></i>
                      </div>
                      <span className={plan.popular ? 'text-white/80' : 'text-gray-600'}>{f}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleAddToCart(plan)}
                  disabled={loadingProducts && shopifyProducts.length === 0}
                  className={`block w-full text-center font-black text-sm py-3.5 rounded-md whitespace-nowrap cursor-pointer transition-all mb-2 ${
                    addedPlan === plan.id
                      ? 'bg-emerald-500 text-white'
                      : plan.popular
                        ? 'bg-[#00cfff] text-gray-900 hover:bg-[#00b8e6]'
                        : 'bg-gray-900 text-white hover:bg-gray-800'
                  }`}
                >
                  {addedPlan === plan.id ? (
                    <span className="flex items-center justify-center gap-2">
                      <i className="ri-check-line"></i> Added to Cart
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <i className="ri-shopping-cart-2-line"></i> {plan.cta}
                    </span>
                  )}
                </button>

                {!loadingProducts && (
                  <a
                    href={getCtaHref(plan)}
                    className={`block text-center text-xs font-semibold py-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      plan.popular ? 'text-white/50 hover:text-white/80' : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    View details &rarr;
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-8 sm:mt-12 text-center text-xs text-gray-400 max-w-xl mx-auto leading-relaxed">
          All plans include document preparation based on California Courts standard forms. We do not provide legal advice. The Legal Document Genie is a registered LDA #2018007072.
        </p>
      </div>
    </section>
  );
};

export default PricingSection;
