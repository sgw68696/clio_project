import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import StickyServiceCTA from '@/components/feature/StickyServiceCTA';
import ROQuizModal from '@/pages/restraining-order-quiz/components/ROQuizModal';
import { useAuth } from '@/hooks/useAuth';
import { checkoutGenieIdGuard, createGenieCart, openShopifyProductWithGenie, handleCheckoutGuard } from '@/lib/genie-checkout';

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
  variants: { edges: { node: ShopifyVariant }[] };
}

const whoThisIsFor = [
  { icon: 'ri-alert-line', text: "You're dealing with harassment, threats, or abuse" },
  { icon: 'ri-time-line', text: 'You need to act quickly and can\'t afford delays' },
  { icon: 'ri-money-dollar-circle-line', text: 'You want to avoid expensive attorney fees' },
  { icon: 'ri-check-double-line', text: 'You want to make sure everything is done correctly the first time' },
];

const steps = [
  { num: '01', title: 'Choose Your Level of Protection', desc: 'Select the package that fits your urgency and situation. Not sure? We\'ll help you decide.' },
  { num: '02', title: 'Complete Your Purchase', desc: 'Secure flat-fee checkout. No hourly billing, no hidden costs. Pay once and we get to work.' },
  { num: '03', title: 'We Guide You Through Intake & Prepare Your Documents', desc: 'After purchase, we walk you through a short intake. Then our specialists prepare your restraining order documents correctly and quickly.' },
];

interface Tier {
  name: string;
  price: string;
  badge: string | null;
  highlight: boolean;
  cta: string;
  subtext: string | null;
  items: string[];
  productKeyword: string;
  borderClass: string;
  ctaClass: string;
  badgeBg: string;
  icon: string;
}

const tiers: Tier[] = [
  {
    name: 'Basic Protection',
    price: '$699',
    badge: null,
    highlight: false,
    cta: 'Start Basic Protection →',
    subtext: 'Get your restraining order documents prepared correctly and ready to file.',
    items: [
      'Court-ready restraining order documents',
      'Based on your situation',
      'Filing instructions included',
      'Standard processing time',
    ],
    productKeyword: 'basic-protection',
    borderClass: 'border-black/20',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    badgeBg: '',
    icon: 'ri-shield-line',
  },
  {
    name: 'Urgent Protection',
    price: '$1,299',
    badge: 'Most Chosen',
    highlight: true,
    cta: 'Start Urgent Protection →',
    subtext: 'Fast-track your protection — without mistakes',
    items: [
      'Everything in Basic',
      'Priority document preparation',
      'Reviewed for accuracy',
      '24–48 hour turnaround',
      'Step-by-step guidance support',
    ],
    productKeyword: 'fast-protection',
    borderClass: 'border-black',
    ctaClass: 'bg-black text-white hover:bg-gray-800',
    badgeBg: 'bg-black text-white',
    icon: 'ri-shield-check-line',
  },
  {
    name: 'Emergency Protection',
    price: '$1,999',
    badge: null,
    highlight: false,
    cta: 'Get Protected Now →',
    subtext: 'Immediate support when you need protection NOW',
    items: [
      'Everything in Urgent',
      'Same-day priority handling (when possible)',
      'Direct support access',
      'Fastest turnaround available',
      'Ongoing document support',
    ],
    productKeyword: 'urgent-protection',
    borderClass: 'border-black/20',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    badgeBg: '',
    icon: 'ri-shield-flash-line',
  },
];

const faqs = [
  {
    q: 'What is a restraining order?',
    a: 'A restraining order (also called a protective order) is a court order that legally requires a person to stay away from you, your home, your workplace, or your children. In California, domestic violence restraining orders are handled by the family court.',
  },
  {
    q: 'Do I need an attorney to get a restraining order?',
    a: 'No. Many people successfully obtain restraining orders without an attorney. However, the paperwork must be completed correctly. We prepare all required California court forms accurately so your filing is accepted the first time.',
  },
  {
    q: 'How quickly can I get my documents?',
    a: 'With our Urgent Protection package, documents are ready within 24–48 hours of your completed intake. With Emergency Protection, we offer same-day / rush preparation for immediate situations.',
  },
  {
    q: 'What forms do you prepare?',
    a: 'We prepare the California Judicial Council forms required for a domestic violence restraining order, including DV-100 (Request for Domestic Violence Restraining Order), DV-109, DV-110, and supporting documents based on your situation.',
  },
  {
    q: 'Are you attorneys?',
    a: 'No. We are a licensed Legal Document Assistant (LDA #2018007072), licensed and bonded in California. We prepare documents based on your information. We do not provide legal advice or represent you in court.',
  },
];

const RestrainingOrderPage = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [shopifyProducts, setShopifyProducts] = useState<ShopifyProduct[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [buyingNow, setBuyingNow] = useState<string | null>(null);
  const [buyNowError, setBuyNowError] = useState<string | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/shopify-store-products`);
        const data = await res.json();
        if (data.products) setShopifyProducts(data.products);
      } catch {
        // silently fail — fallback to direct URL
      } finally {
        setProductsLoaded(true);
      }
    };
    fetchProducts();
  }, []);

  const findVariant = (tier: Tier): { product: ShopifyProduct; variant: ShopifyVariant } | null => {
    const keyword = tier.productKeyword.toLowerCase();

    // 1. Exact handle match
    const handleMatch = shopifyProducts.find((p) =>
      p.handle.toLowerCase() === keyword
    );
    // 2. Handle contains keyword
    const handleContains = !handleMatch
      ? shopifyProducts.find((p) => p.handle.toLowerCase().includes(keyword))
      : null;
    // 3. Title contains keyword words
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

  const handleBuyNow = async (tier: Tier) => {
    setBuyNowError(null);
    const currentUrl = window.location.pathname + window.location.search;
    const productUrl = `https://puzzfn-jt.myshopify.com/products/${tier.productKeyword}`;

    const match = findVariant(tier);

    if (!match) {
      // Fallback: gate, then open the Shopify product URL with the genie id.
      const guard = await checkoutGenieIdGuard(user, currentUrl);
      if (guard.ok === false) {
        if (handleCheckoutGuard(guard, currentUrl, navigate)) {
          return;
        }
        setBuyNowError('Your account is not fully set up yet. Please contact us before completing checkout.');
        return;
      }
      openShopifyProductWithGenie(productUrl, guard.genieId);
      return;
    }

    const { variant } = match;
    setBuyingNow(tier.name);

    // Save to sessionStorage for confirmation page
    try {
      sessionStorage.setItem('ro_order', JSON.stringify({
        packageName: tier.name,
        packagePrice: tier.price,
        completedAt: new Date().toISOString(),
      }));
    } catch {
      // non-blocking
    }

    const result = await createGenieCart({
      user,
      currentUrl,
      lines: [
        {
          merchandiseId: variant.id,
          attributes: [
            { key: 'Case Type', value: 'Restraining Order' },
            { key: 'Selected Package', value: tier.name },
          ],
        },
      ],
      attributes: [
        { key: 'Case Type', value: 'Restraining Order' },
        { key: 'Selected Package', value: tier.name },
        { key: 'Order Date', value: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) },
      ],
    });
    setBuyingNow(null);

    if (result.ok === true) {
      window.open(result.checkoutUrl, '_blank');
      return;
    }
    if (result.reason === 'login') {
      navigate('/client/signup', { replace: true });
      return;
    }
    if (result.reason === 'mfa-required') {
      const mfaPath = result.gate === 'setup' ? 'setup' : 'verify';
      navigate(`/client/mfa/${mfaPath}?next=${encodeURIComponent(currentUrl)}`, { replace: true });
      return;
    }
    if (result.reason === 'no-genie-id') {
      setBuyNowError('Your account is not fully set up yet. Please contact us before completing checkout.');
      return;
    }
    if (result.genieId) {
      openShopifyProductWithGenie(productUrl, result.genieId);
      return;
    }
    setBuyNowError(result.message || 'Something went wrong. Please try again.');
  };

  const highlightTier = tiers.find((t) => t.highlight);

  return (
    <div className="min-h-screen flex flex-col bg-[#00cfff]">
      <Navbar />
      <StickyServiceCTA
        serviceName="Restraining Order Preparation"
        startingPrice="$699"
        packageAnchor="#packages"
      />

      {/* Quiz Modal */}
      <ROQuizModal isOpen={quizOpen} onClose={() => setQuizOpen(false)} />

      {/* ── HERO ── */}
      <div className="w-full pt-[80px]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-16 flex flex-col lg:flex-row items-center gap-8 sm:gap-12">
          <div className="flex-1 flex flex-col gap-4 sm:gap-6">
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-black/10 text-black px-3 py-1.5 rounded-full">
                <i className="ri-shield-check-line"></i> Licensed &amp; Bonded LDA
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-black/10 text-black px-3 py-1.5 rounded-full">
                <i className="ri-time-line"></i> Fast Turnaround
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-black/10 text-black px-3 py-1.5 rounded-full">
                <i className="ri-lock-line"></i> Flat-Fee Pricing
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-black leading-tight">
              Get a Restraining Order Prepared Quickly — Without the Cost of an Attorney
            </h1>

            <p className="text-black/70 text-sm sm:text-base leading-relaxed max-w-xl">
              We help you prepare your restraining order documents correctly and fast — so you can take action with confidence.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
              <button
                onClick={() => setQuizOpen(true)}
                className="bg-black text-white font-black px-6 sm:px-8 py-3.5 sm:py-4 whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-sm text-center"
                style={{ borderRadius: '0' }}
              >
                Find Out What You Need &rarr;
              </button>
              <a
                href="#packages"
                className="bg-white/80 text-black font-bold px-6 sm:px-8 py-3.5 sm:py-4 whitespace-nowrap cursor-pointer hover:bg-white transition-colors text-sm border-2 border-white/60 text-center"
                style={{ borderRadius: '0' }}
              >
                See Packages &darr;
              </a>
              <Link
                to="/contact-us"
                className="bg-black/10 text-black font-bold px-6 sm:px-8 py-3.5 sm:py-4 whitespace-nowrap cursor-pointer hover:bg-black/20 transition-colors text-sm border-2 border-black/20 text-center"
                style={{ borderRadius: '0' }}
              >
                Ask Us a Question
              </Link>
            </div>

            <p className="text-black/60 text-xs font-semibold">
              Takes less than 2 minutes to begin
            </p>
          </div>

          <div className="flex-shrink-0 w-full max-w-xs lg:max-w-sm hidden sm:block">
            <div className="w-full h-72 lg:h-80 rounded-2xl overflow-hidden border-4 border-white/60">
              <img
                src="https://readdy.ai/api/search-image?query=calm%20determined%20woman%20sitting%20at%20a%20clean%20modern%20desk%20looking%20at%20documents%20with%20a%20sense%20of%20resolve%20and%20quiet%20strength%2C%20soft%20natural%20light%20coming%20through%20a%20window%2C%20minimal%20professional%20setting%2C%20warm%20neutral%20tones%2C%20hopeful%20and%20empowered%20atmosphere%2C%20no%20clutter%2C%20high%20quality%20photography%2C%20peaceful%20indoor%20environment&width=600&height=500&seq=ro-hero-1&orientation=portrait"
                alt="Restraining Order Document Preparation"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── URGENCY STRIP ── */}
      <div className="w-full bg-black py-5 sm:py-6 px-4 sm:px-6 lg:px-10">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center rounded-full bg-red-500/20 flex-shrink-0">
              <i className="ri-alarm-warning-line text-red-400 text-xl"></i>
            </div>
            <div>
              <p className="text-white font-black text-sm sm:text-base">Your Safety Can't Wait.</p>
              <p className="text-white/50 text-xs">Documents ready in as little as 24 hours. Start now — every day matters.</p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0 flex-wrap">
            <button
              onClick={() => setQuizOpen(true)}
              className="bg-white/10 text-white font-bold px-4 sm:px-5 py-2.5 sm:py-3 whitespace-nowrap cursor-pointer hover:bg-white/20 transition-colors text-xs border border-white/20"
              style={{ borderRadius: '0' }}
            >
              Not sure? Find out what you need
            </button>
            <a
              href="#packages"
              className="bg-[#00cfff] text-black font-black px-6 sm:px-8 py-3 sm:py-3.5 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm"
              style={{ borderRadius: '0' }}
            >
              See Packages &darr;
            </a>
          </div>
        </div>
      </div>

      {/* ── WHO THIS IS FOR ── */}
      <div className="w-full px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto flex flex-col lg:flex-row gap-10 sm:gap-12 items-center">
          <div className="flex-1">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Who This Is For</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-black mt-2 mb-5 sm:mb-6">
              This Service Is For You If...
            </h2>
            <div className="flex flex-col gap-3 sm:gap-4">
              {whoThisIsFor.map((item) => (
                <div key={item.text} className="flex items-start gap-3 sm:gap-4 bg-white rounded-2xl p-4 sm:p-5 border border-white/60">
                  <div className="w-10 h-10 flex items-center justify-center rounded-full bg-black/10 flex-shrink-0">
                    <i className={`${item.icon} text-black text-lg`}></i>
                  </div>
                  <p className="text-sm text-gray-700 font-semibold leading-relaxed pt-1.5">{item.text}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => setQuizOpen(true)}
              className="mt-5 sm:mt-6 inline-flex items-center gap-2 text-sm font-bold text-black/70 hover:text-black transition-colors cursor-pointer underline underline-offset-4"
            >
              <i className="ri-question-line"></i>
              Not sure which package fits your situation? Find out in 2 minutes
            </button>
          </div>

          <div className="flex-shrink-0 w-full lg:max-w-sm">
            <div className="bg-black rounded-2xl p-6 sm:p-8 flex flex-col gap-4 sm:gap-5">
              <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#00cfff]/20">
                <i className="ri-heart-line text-[#00cfff] text-2xl"></i>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white leading-tight">
                You Don't Have to Handle This Alone
              </h3>
              <p className="text-white/70 text-sm leading-relaxed">
                This process can feel overwhelming, especially when time matters. We simplify everything so you can move forward quickly and confidently.
              </p>
              <p className="text-white/70 text-sm leading-relaxed">
                Our licensed specialists have helped hundreds of Californians prepare their protection documents correctly — the first time.
              </p>
              <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
                {['Licensed & Bonded in California', 'Flat-fee — no surprises', 'Fast, accurate document preparation'].map((b) => (
                  <div key={b} className="flex items-center gap-2 text-xs text-white/60">
                    <i className="ri-check-line text-[#00cfff] font-black"></i>
                    {b}
                  </div>
                ))}
              </div>
              <button
                onClick={() => setQuizOpen(true)}
                className="mt-2 w-full bg-[#00cfff] text-black font-black text-sm py-3.5 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors"
                style={{ borderRadius: '0' }}
              >
                Find Out What You Need &rarr;
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── HOW IT WORKS ── */}
      <div className="w-full px-4 sm:px-6 lg:px-10 pb-12 sm:pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-6 sm:mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">The Process</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-black">How It Works — 3 Simple Steps</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {steps.map((s, i) => (
              <div key={s.num} className="bg-white rounded-2xl border border-white/60 p-5 sm:p-7 flex flex-col gap-3 relative">
                <span className="text-4xl sm:text-5xl font-black text-black/10 leading-none">{s.num}</span>
                <h3 className="text-sm font-black text-black">{s.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{s.desc}</p>
                {i < steps.length - 1 && (
                  <div className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 items-center justify-center z-10">
                    <i className="ri-arrow-right-line text-black/30 text-lg"></i>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── TRUST STRIP ── */}
      <div className="w-full bg-white/30 py-4 sm:py-5 px-4 sm:px-6 lg:px-10">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-4 sm:gap-6 lg:gap-10">
          {[
            { icon: 'ri-shield-check-line', text: 'Licensed & Bonded in California' },
            { icon: 'ri-price-tag-3-line', text: 'Flat-Fee Pricing — No Surprises' },
            { icon: 'ri-time-line', text: 'Fast Turnaround' },
            { icon: 'ri-lock-line', text: 'Secure Checkout via Shopify' },
          ].map((item) => (
            <div key={item.text} className="flex items-center gap-2 text-xs sm:text-sm font-bold text-black/70">
              <i className={`${item.icon} text-black text-base`}></i>
              {item.text}
            </div>
          ))}
        </div>
      </div>

      {/* ── PACKAGES ── */}
      <div id="packages" className="w-full px-4 sm:px-6 lg:px-10 py-12 sm:py-16 scroll-mt-24">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8 sm:mb-10 text-center">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Choose Your Package</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-black">Three Levels of Protection</h2>
            <p className="text-black/60 text-sm max-w-2xl mx-auto leading-relaxed mt-1">
              All packages are prepared by licensed California LDA professionals. Choose the level that matches your urgency.
            </p>
            <div className="mt-3 inline-flex items-center justify-center gap-2 bg-black/5 rounded-full px-4 sm:px-5 py-2.5 mx-auto">
              <i className="ri-price-tag-3-line text-black text-sm"></i>
              <span className="text-xs sm:text-sm font-black text-black">Flat-rate pricing. No hourly fees. No surprises.</span>
            </div>
            <button
              onClick={() => setQuizOpen(true)}
              className="mt-2 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-black/60 hover:text-black transition-colors cursor-pointer underline underline-offset-4 mx-auto"
            >
              <i className="ri-question-line"></i>
              Not sure which package? Find out what you need in 2 minutes
            </button>
          </div>

          {/* Highlighted middle tier callout banner */}
          {highlightTier && (
            <div className="mb-6 sm:mb-8 bg-black rounded-2xl px-4 sm:px-6 py-4 sm:py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#00cfff]/20 flex-shrink-0">
                  <i className="ri-award-line text-[#00cfff] text-xl"></i>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#00cfff] uppercase tracking-widest mb-0.5">Most Chosen by Our Clients</p>
                  <p className="text-white font-black text-sm sm:text-base">{highlightTier.name} — {highlightTier.price}</p>
                  <p className="text-white/50 text-xs mt-0.5">{highlightTier.subtext}</p>
                </div>
              </div>
              <button
                onClick={() => handleBuyNow(highlightTier)}
                disabled={buyingNow === highlightTier.name || !productsLoaded}
                className="bg-[#00cfff] text-black font-black text-sm px-6 sm:px-7 py-3 sm:py-3.5 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors flex-shrink-0 disabled:opacity-70 flex items-center gap-2"
                style={{ borderRadius: '0' }}
              >
                {buyingNow === highlightTier.name ? (
                  <>
                    <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                    Opening Checkout...
                  </>
                ) : (
                  <>{highlightTier.cta}</>
                )}
              </button>
            </div>
          )}

          {buyNowError && (
            <p className="text-xs text-red-600 text-center mb-4 bg-red-50 rounded-xl py-2 px-4">{buyNowError}</p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-start">
            {tiers.map((tier) => (
              <div
                key={tier.name}
                className={`bg-white rounded-2xl overflow-hidden flex flex-col border-2 transition-all ${tier.borderClass} ${tier.highlight ? 'lg:scale-105' : ''}`}
              >
                {tier.badge && (
                  <div className={`text-xs font-black tracking-widest uppercase text-center py-2.5 ${tier.badgeBg}`}>
                    ⭐ {tier.badge}
                  </div>
                )}
                <div className="p-5 sm:p-7 flex flex-col gap-2">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-black/10 mb-1">
                    <i className={`${tier.icon} text-black text-xl sm:text-2xl`}></i>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-black">{tier.name}</div>
                  {tier.subtext && (
                    <div className="text-xs text-gray-400 italic">{tier.subtext}</div>
                  )}
                  <div className="text-4xl sm:text-5xl font-black text-black leading-none mt-2">{tier.price}</div>
                  <div className="text-xs text-gray-400 mt-1">One-time flat fee</div>
                </div>
                <div className="h-px bg-gray-100 mx-5 sm:mx-7"></div>
                <div className="p-5 sm:p-7 flex-1 flex flex-col gap-4">
                  <ul className="flex flex-col gap-2.5">
                    {tier.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-gray-600">
                        <i className="ri-check-line text-black font-black flex-shrink-0 mt-0.5"></i>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-5 sm:p-7 pt-0">
                  <button
                    onClick={() => handleBuyNow(tier)}
                    disabled={buyingNow === tier.name || !productsLoaded}
                    className={`w-full text-center py-3.5 sm:py-4 text-sm font-black whitespace-nowrap cursor-pointer transition-colors disabled:opacity-70 flex items-center justify-center gap-2 ${tier.ctaClass}`}
                    style={{ borderRadius: '0' }}
                  >
                    {buyingNow === tier.name ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        Opening Checkout...
                      </>
                    ) : (
                      <>{tier.cta}</>
                    )}
                  </button>
                  <p className="text-center text-xs text-gray-400 mt-2">Secure checkout via Shopify</p>
                </div>
              </div>
            ))}
          </div>

          {/* Compliance disclaimer */}
          <div className="mt-6 sm:mt-8 p-4 sm:p-5 bg-gray-50 rounded-xl border border-gray-100 flex items-start gap-3">
            <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
              <i className="ri-information-line text-lg text-gray-400"></i>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              <strong className="text-gray-700">Important:</strong> We prepare your documents based on the information you provide. We are not a law firm and do not provide legal advice or represent you in court. The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072) in California.
            </p>
          </div>

          {/* Satisfaction Guarantee */}
          <div className="mt-4 p-5 sm:p-6 bg-[#f0fdf4] rounded-2xl border-2 border-dashed border-emerald-200">
            <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
              <div className="flex-shrink-0 flex flex-col items-center gap-1">
                <div className="w-20 h-20 flex items-center justify-center rounded-full border-4 border-emerald-500 bg-white">
                  <div className="flex flex-col items-center">
                    <i className="ri-medal-line text-emerald-500 text-2xl"></i>
                    <span className="text-12px font-black text-emerald-600 leading-tight text-center">100%<br/>SATISFIED</span>
                  </div>
                </div>
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h4 className="text-base font-black text-gray-900 mb-1">Our Satisfaction Guarantee</h4>
                <p className="text-sm text-gray-600 leading-relaxed">
                  If we make an error in preparing your documents, we'll correct it at <strong>no additional charge</strong> — guaranteed. We stand behind every filing package we prepare.
                </p>
              </div>
              <div className="flex flex-col gap-2 flex-shrink-0 w-full sm:w-auto">
                {['Error-Free Guarantee', 'Dedicated Support', 'Secure Checkout'].map((item) => (
                  <div key={item} className="flex items-center gap-2 bg-white rounded-lg px-4 py-2 border border-emerald-100">
                    <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                      <i className="ri-shield-check-line text-emerald-500 text-sm"></i>
                    </div>
                    <span className="text-xs font-bold text-gray-700 whitespace-nowrap">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Post-purchase info strip */}
          <div className="mt-4 sm:mt-5 bg-black rounded-2xl p-5 sm:p-7 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-black text-white flex items-center gap-2">
                <i className="ri-bank-card-line text-[#00cfff]"></i> Secure Payment
              </p>
              <p className="text-xs text-white/60 leading-relaxed">Flat-fee checkout via Shopify. No hidden fees, no hourly billing.</p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-black text-white flex items-center gap-2">
                <i className="ri-file-list-3-line text-[#00cfff]"></i> What Happens After?
              </p>
              <p className="text-xs text-white/60 leading-relaxed">After purchase, we guide you through a short intake. Documents are prepared and delivered based on your selected package.</p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-black text-white flex items-center gap-2">
                <i className="ri-question-line text-[#00cfff]"></i> Not Sure Which Package?
              </p>
              <p className="text-xs text-white/60 leading-relaxed">
                <button
                  onClick={() => setQuizOpen(true)}
                  className="text-[#00cfff] underline cursor-pointer hover:text-[#00b8e0] transition-colors"
                >
                  Take our 2-minute quiz
                </button>
                {' '}and we'll recommend the right level of protection for your situation.
              </p>
            </div>
          </div>

          {/* Court Acceptance Guarantee */}
          <div className="mt-5 sm:mt-6 bg-white rounded-2xl border-2 border-black/10 p-5 sm:p-7 flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
            <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center rounded-full bg-black flex-shrink-0">
              <i className="ri-award-line text-[#00cfff] text-2xl sm:text-3xl"></i>
            </div>
            <div className="flex flex-col gap-1 text-center sm:text-left">
              <p className="text-base font-black text-black">Court Acceptance Guarantee</p>
              <p className="text-sm text-gray-500 leading-relaxed">
                If your documents are rejected due to our preparation, we will fix them at no additional cost.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── FAQ ── */}
      <div className="w-full px-4 sm:px-6 lg:px-10 pb-12 sm:pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-6 sm:mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Common Questions</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-black">Restraining Order FAQs</h2>
          </div>
          <div className="flex flex-col gap-3">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={i}
                  className={`bg-white rounded-2xl border-2 overflow-hidden transition-all ${isOpen ? 'border-black' : 'border-white/60'}`}
                >
                  <button
                    className="w-full flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 text-left cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                  >
                    <h4 className="text-sm font-black text-black pr-4">{faq.q}</h4>
                    <div className={`w-8 h-8 flex items-center justify-center flex-shrink-0 rounded-full transition-colors ${isOpen ? 'bg-black text-white' : 'bg-black/10 text-black'}`}>
                      <i className={`${isOpen ? 'ri-subtract-line' : 'ri-add-line'} text-base`}></i>
                    </div>
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-6 pb-5 sm:pb-6 text-sm text-gray-500 leading-relaxed border-t border-gray-100 pt-4">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── FINAL CTA ── */}
      <div className="w-full px-4 sm:px-6 lg:px-10 pb-12 sm:pb-16">
        <div className="max-w-5xl mx-auto rounded-2xl bg-black px-6 sm:px-8 py-10 sm:py-14 flex flex-col items-center text-center gap-4 sm:gap-5">
          <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-full bg-[#00cfff]/20 mb-2">
            <i className="ri-shield-check-line text-[#00cfff] text-2xl sm:text-3xl"></i>
          </div>
          <p className="text-white/50 text-xs font-black tracking-widest uppercase">Take Action Today</p>
          <p className="text-white font-black text-2xl sm:text-3xl lg:text-4xl max-w-2xl leading-tight">
            Your safety matters. Don't wait to take the first step.
          </p>
          <p className="text-gray-400 text-sm max-w-md leading-relaxed">
            We prepare your restraining order documents correctly and quickly — so you can move forward with confidence.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-2">
            <button
              onClick={() => setQuizOpen(true)}
              className="bg-[#00cfff] text-black font-black px-8 sm:px-10 py-3.5 sm:py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm"
              style={{ borderRadius: '0' }}
            >
              Find Out What You Need &rarr;
            </button>
            <a
              href="#packages"
              className="bg-white/10 text-white font-bold px-6 sm:px-8 py-3.5 sm:py-4 whitespace-nowrap cursor-pointer hover:bg-white/20 transition-colors text-sm border border-white/20"
              style={{ borderRadius: '0' }}
            >
              See Packages &darr;
            </a>
            <Link
              to="/contact-us"
              className="bg-white/10 text-white font-bold px-6 sm:px-8 py-3.5 sm:py-4 whitespace-nowrap cursor-pointer hover:bg-white/20 transition-colors text-sm border border-white/20"
              style={{ borderRadius: '0' }}
            >
              Talk to Us First
            </Link>
          </div>
          <p className="text-xs text-white/30 mt-2">Licensed &amp; Bonded · LDA #2018007072 · All of California</p>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default RestrainingOrderPage;
