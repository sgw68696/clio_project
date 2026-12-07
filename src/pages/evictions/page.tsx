import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import StickyServiceCTA from '@/components/feature/StickyServiceCTA';
import Footer from '@/components/feature/Footer';
import EvictionBulkSection from './components/EvictionBulkSection';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import { checkoutGenieIdGuard, handleCheckoutGuard } from '@/lib/genie-checkout';
import { SUPABASE_FUNCTIONS_URL } from '@/lib/supabase-functions';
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

const landlordStats = [
  { value: '$499', label: 'Starting price' },
  { value: '$5,000+', label: 'Avg. attorney cost' },
  { value: '24–48 hrs', label: 'Document turnaround' },
  { value: '100%', label: 'Flat fee — no surprises' },
];

const tenantStats = [
  { value: '$399', label: 'Starting price' },
  { value: '5 days', label: 'To respond to a UD' },
  { value: '48 hrs', label: 'Document turnaround' },
  { value: '100%', label: 'Flat fee — no surprises' },
];

const landlordPainPoints = [
  { icon: 'ri-money-dollar-circle-line', title: 'Non-payment is costing you every month', desc: 'Every day without action is lost rent. We get your paperwork filed fast so you can start the clock.' },
  { icon: 'ri-file-unknow-line', title: 'One wrong form voids the whole case', desc: 'California eviction law is strict. A single error can get your case thrown out and force you to start over.' },
  { icon: 'ri-time-line', title: 'Attorneys charge $2,000–$5,000+', desc: 'For an uncontested eviction, you don\'t need a courtroom lawyer. You need the right documents, done right.' },
  { icon: 'ri-building-line', title: 'You have a property to protect', desc: 'Your investment deserves a fast, professional response. We handle the paperwork so you can focus on your property.' },
];

const tenantPainPoints = [
  { icon: 'ri-home-heart-line', title: 'You have rights — know them', desc: 'California tenants have strong legal protections. Understanding the process is your first line of defense.' },
  { icon: 'ri-file-list-3-line', title: 'Responding correctly is critical', desc: 'Filing the wrong response — or missing the deadline — can result in a default judgment against you.' },
  { icon: 'ri-question-answer-line', title: 'The paperwork is confusing on purpose', desc: 'Legal forms are dense and intimidating. We translate them into plain English and prepare your response correctly.' },
  { icon: 'ri-shield-check-line', title: 'You deserve a fair process', desc: 'Whether you\'re negotiating more time or contesting the eviction, having proper documentation protects you.' },
];

const steps = [
  { num: '01', title: 'Choose Your Role & Package', desc: 'Select whether you\'re a landlord or tenant, then pick the package that fits your situation.' },
  { num: '02', title: 'Complete Your Intake Form', desc: 'After checkout, you\'ll receive a secure intake form. Takes about 15 minutes to complete.' },
  { num: '03', title: 'We Prepare Your Documents', desc: 'Our licensed California LDA specialists prepare every form within 48 hours of your completed intake.' },
  { num: '04', title: 'Serve, File &amp; Move Forward', desc: 'We provide step-by-step filing and service instructions. Eviction — Genie Take This Off My Hands and Eviction — Genie VIP include filing service.', },
];

const landlordTestimonials = [
  { initials: 'M.R.', city: 'Los Angeles, CA', quote: 'Tenant stopped paying in January. I had the UD filed by February 3rd. Eviction — Genie Take This Off My Hands had everything — I didn\'t need to touch a single form myself.', service: 'Eviction — Genie Take This Off My Hands' },
  { initials: 'J.P.', city: 'Oakland, CA', quote: 'I was quoted $3,200 by an attorney. Paid $549 here and got the same result. The instructions were so clear even I could follow them.', service: 'Eviction — Genie, Let\'s Get Started' },
  { initials: 'S.W.', city: 'San Jose, CA', quote: 'Commercial tenant, complex situation. Eviction — Genie VIP had every document I needed including the Writ of Possession. Couldn\'t be happier.', service: 'Eviction — Genie VIP' },
];

const tenantTestimonials = [
  { initials: 'A.G.', city: 'Riverside, CA', quote: 'I got served on a Friday. By Sunday I had my response ready. Eviction — Genie Take This Off My Hands gave me everything I needed to fight back properly.', service: 'Eviction — Genie Take This Off My Hands' },
  { initials: 'L.T.', city: 'Long Beach, CA', quote: 'My landlord was retaliating after I complained about mold. Eviction — Genie Take This Off My Hands included the exact forms I needed to raise that defense.', service: 'Eviction — Genie Take This Off My Hands' },
  { initials: 'K.B.', city: 'Bakersfield, CA', quote: 'I needed more time to find a new place. Eviction — Genie VIP helped me negotiate a cash-for-keys deal. Saved me from a judgment on my record.', service: 'Eviction — Genie VIP' },
];

const landlordComparisonRows = [
  { item: '3-Day Notice to Pay or Quit', us: true, attorney: true },
  { item: 'Unlawful Detainer Complaint (UD-100)', us: true, attorney: true },
  { item: 'Summons (SUM-130)', us: true, attorney: true },
  { item: 'Writ of Possession (EJ-130)', us: true, attorney: true },
  { item: 'Court Filing Service', us: true, attorney: true },
  { item: 'Flat Fee Pricing', us: true, attorney: false },
  { item: '48-Hour Turnaround', us: true, attorney: false },
  { item: 'No Hourly Billing', us: true, attorney: false },
];

const tenantComparisonRows = [
  { item: 'Unlawful Detainer Answer (UD-105)', us: true, attorney: true },
  { item: 'Affirmative Defenses Documentation', us: true, attorney: true },
  { item: 'Habitability Defense Forms', us: true, attorney: true },
  { item: 'Court Filing Service', us: true, attorney: true },
  { item: 'Flat Fee Pricing', us: true, attorney: false },
  { item: '48-Hour Turnaround', us: true, attorney: false },
  { item: 'No Hourly Billing', us: true, attorney: false },
];

const faqs = [
  { q: 'How long does an eviction take in California?', a: 'An uncontested eviction typically takes 3–6 weeks from the time the notice is served. If the tenant contests, it can take longer. We help you start the process correctly so there are no delays due to paperwork errors.' },
  { q: 'Can I evict a tenant without an attorney?', a: 'Yes — for straightforward evictions, a licensed Legal Document Assistant (LDA) like us can prepare all the necessary forms. You don\'t need an attorney unless the case is contested in court.' },
  { q: 'What is an Unlawful Detainer?', a: 'An Unlawful Detainer (UD) is the formal legal process for eviction in California. It begins after a notice period expires and the tenant hasn\'t complied. We prepare all UD forms correctly and on time.' },
  { q: 'As a tenant, what are my rights?', a: 'California tenants have strong protections. You have the right to respond to an eviction, raise defenses (like habitability issues or retaliation), and request a court hearing. Acting quickly is critical — you typically have only 5 business days to respond.' },
  { q: 'Are court filing fees included?', a: 'Court filing fees are paid directly to the court and are not included in our packages. However, we\'ll let you know exactly what to expect before you file.' },
  { q: 'What if I\'m not sure which package I need?', a: 'Reach out to us before ordering — we\'re available 24/7. We\'ll ask a few quick questions and point you to the right package. We never push you into something you don\'t need.' },
];

const landlordTiers = [
  {
    name: "Eviction — Genie, Let's Get Started",
    tagline: '"I need to get started quickly."',
    price: '$499',
    bnpl: '~$42/mo with Klarna',
    bestFor: 'Landlords who need documents prepared and ready to file',
    items: ['Document preparation', 'Notice to Quit', 'Unlawful Detainer forms', 'Filing instructions'],
    retail: '$750',
    savings: 'You save $251 — 33% off',
    ctaLabel: 'Start Eviction Assistant',
    highlight: false,
    badge: null,
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/products/eviction-landlord-basic',
    productKeyword: 'eviction landlord basic',
    borderClass: 'border-black/20',
    badgeBg: '',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    icon: '📋',
  },
  {
    name: 'Eviction — Genie Take This Off My Hands',
    tagline: '"Most property managers choose this to avoid delays."',
    price: '$899',
    bnpl: '~$75/mo with Klarna',
    bestFor: 'Landlords who need accuracy, speed, and step-by-step guidance',
    items: ["Everything in Eviction — Genie, Let's Get Started", 'Reviewed for accuracy', 'Priority preparation', '24–48 hour turnaround', 'Step-by-step guidance'],
    retail: '$1,400',
    savings: 'You save $501 — 36% off',
    ctaLabel: 'Start Eviction Assistant',
    highlight: true,
    badge: 'Most Popular — Best Value',
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/products/eviction-landlord-fast-track',
    productKeyword: 'eviction landlord fast track',
    borderClass: 'border-black',
    badgeBg: 'bg-black text-white',
    ctaClass: 'bg-black text-white hover:bg-gray-800',
    icon: '⚡',
  },
  {
    name: 'Eviction — Genie VIP',
    tagline: '"I need everything handled start to finish."',
    price: '$1,499',
    bnpl: '~$125/mo with Klarna',
    bestFor: 'Complex evictions, commercial properties, or contested cases',
    items: ['Everything in Eviction — Genie Take This Off My Hands', 'Priority handling', 'Direct support', 'Faster turnaround'],
    retail: '$2,200',
    savings: 'You save $701 — 32% off',
    ctaLabel: 'Start Eviction Assistant',
    highlight: false,
    badge: null,
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/products/eviction-landlord-priority',
    productKeyword: 'eviction landlord priority',
    borderClass: 'border-black/20',
    badgeBg: '',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    icon: '⚖️',
  },
];

const tenantTiers = [
  {
    name: "Eviction — Genie, Let's Get Started",
    tagline: '"I need to respond to the eviction."',
    price: '$399',
    bnpl: '~$34/mo with Klarna',
    bestFor: 'Tenants who received a UD summons and need to respond',
    items: ['UD-105 Answer preparation', 'Filing instructions', 'Deadline guidance'],
    retail: '$600',
    savings: 'You save $201 — 34% off',
    ctaLabel: 'Respond to Eviction Now',
    highlight: false,
    badge: null,
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/products/eviction-response',
    productKeyword: 'eviction response',
    borderClass: 'border-black/20',
    badgeBg: '',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    icon: '✍️',
  },
  {
    name: 'Eviction — Genie Take This Off My Hands',
    tagline: '"I want to respond with confidence."',
    price: '$699',
    bnpl: '~$59/mo with Klarna',
    bestFor: 'Tenants who need written response support and step-by-step guidance',
    items: ["Everything in Eviction — Genie, Let's Get Started", 'Written response support', 'Step-by-step guidance', 'Priority preparation'],
    retail: '$1,050',
    savings: 'You save $351 — 33% off',
    ctaLabel: 'Respond to Eviction Now',
    highlight: true,
    badge: 'Most Popular for Tenants',
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/products/eviction-defense',
    productKeyword: 'eviction defense',
    borderClass: 'border-black',
    badgeBg: 'bg-black text-white',
    ctaClass: 'bg-black text-white hover:bg-gray-800',
    icon: '🛡️',
  },
  {
    name: 'Eviction — Genie VIP',
    tagline: '"I need maximum support."',
    price: '$999',
    bnpl: '~$84/mo with Klarna',
    bestFor: 'Tenants facing complex evictions or needing post-filing assistance',
    items: ['Everything in Eviction — Genie Take This Off My Hands', 'Additional applicable forms', 'Direct support', 'Post-filing assistance'],
    retail: '$1,500',
    savings: 'You save $501 — 33% off',
    ctaLabel: 'Respond to Eviction Now',
    highlight: false,
    badge: null,
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/products/eviction-full-shield',
    productKeyword: 'eviction full shield',
    borderClass: 'border-black/20',
    badgeBg: '',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    icon: '🔒',
  },
];

const EvictionsPage = () => {
  const [role, setRole] = useState<'landlord' | 'tenant'>('landlord');
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [shopifyProducts, setShopifyProducts] = useState<ShopifyProduct[]>([]);
  const [addingToCart, setAddingToCart] = useState<string | null>(null);
  const { addItem } = useCart();
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`${SUPABASE_FUNCTIONS_URL}/shopify-store-products`);
        const data = await res.json();
        if (data.products) {
          setShopifyProducts(data.products);
        }
      } catch {
        // silently fail — fallback to collection URLs
      }
    };
    fetchProducts();
  }, []);

  const findVariantForTier = (tier: { name: string; productKeyword: string; price: string }, isLandlord: boolean) => {
    const keyword = tier.productKeyword.toLowerCase();
    const roleKeyword = isLandlord ? 'landlord' : 'tenant';

    // Try to find a matching product by title/handle
    const product = shopifyProducts.find(p => {
      const titleLower = p.title.toLowerCase();
      const handleLower = p.handle.toLowerCase();
      return (
        (titleLower.includes(keyword) || handleLower.includes(keyword)) &&
        (titleLower.includes(roleKeyword) || handleLower.includes(roleKeyword) ||
         titleLower.includes('eviction') || handleLower.includes('eviction'))
      );
    }) || shopifyProducts.find(p => {
      const titleLower = p.title.toLowerCase();
      const handleLower = p.handle.toLowerCase();
      return titleLower.includes(keyword) || handleLower.includes(keyword);
    });

    if (!product) return null;
    const variant = product.variants.edges[0]?.node;
    if (!variant) return null;
    return { product, variant };
  };

  const handleAddToCart = async (tier: { name: string; productKeyword: string; price: string; shopifyUrl: string }, isLandlord: boolean) => {
    const match = findVariantForTier(tier, isLandlord);
    if (!match) {
      // Fallback: direct Shopify link — still requires a logged-in Genie
      // account so the order can be linked by genie_id later.
      const currentUrl = window.location.pathname + window.location.search;
      const guard = await checkoutGenieIdGuard(user, currentUrl);
      if (guard.ok === false) {
        handleCheckoutGuard(guard, currentUrl, navigate);
        return;
      }
      const url = new URL(tier.shopifyUrl);
      url.searchParams.set('genie_id', guard.genieId);
      window.open(url.toString(), '_blank');
      return;
    }
    const { product, variant } = match;
    setAddingToCart(tier.name);
    addItem({
      variantId: variant.id,
      productId: product.id,
      title: product.title,
      variantTitle: variant.title,
      price: variant.price.amount,
      currencyCode: variant.price.currencyCode,
      imageUrl: product.featuredImage?.url || '',
    });
    setTimeout(() => setAddingToCart(null), 1200);
  };

  const painPoints = role === 'landlord' ? landlordPainPoints : tenantPainPoints;
  const tiers = role === 'landlord' ? landlordTiers : tenantTiers;
  const testimonials = role === 'landlord' ? landlordTestimonials : tenantTestimonials;
  const comparisonRows = role === 'landlord' ? landlordComparisonRows : tenantComparisonRows;
  const stats = role === 'landlord' ? landlordStats : tenantStats;

  return (
    <div className="min-h-screen flex flex-col bg-[#00cfff]">
      <Navbar />
      <StickyServiceCTA
        serviceName="Eviction Document Preparation"
        startingPrice="$499"
        packageAnchor="#packages"
      />

      {/* ── HERO ── */}
      <div className="w-full pt-[88px]">
        <div className="max-w-5xl mx-auto px-6 lg:px-10 py-16 flex flex-col lg:flex-row items-center gap-12">
          <div className="flex-1 flex flex-col gap-6">
            <p className="text-black/60 text-sm font-semibold tracking-widest uppercase">Eviction Document Preparation</p>
            <h1 className="text-4xl lg:text-6xl font-black text-black leading-tight">
              Eviction Paperwork Done Right. Fast.
            </h1>
            <p className="text-black/70 text-base leading-relaxed max-w-xl">
              Whether you're a landlord reclaiming your property or a tenant protecting your home — we prepare every California eviction form correctly, within 48 hours. Licensed LDA professionals. Flat fee.
            </p>
            <div className="flex gap-3 flex-wrap">
              <button onClick={() => setRole('landlord')} className={`px-8 py-4 font-bold text-sm whitespace-nowrap cursor-pointer transition-colors border-2 ${role === 'landlord' ? 'bg-black text-white border-black' : 'bg-white text-black border-white hover:bg-gray-100'}`} style={{ borderRadius: '0' }}>
                I am a Landlord
              </button>
              <button onClick={() => setRole('tenant')} className={`px-8 py-4 font-bold text-sm whitespace-nowrap cursor-pointer transition-colors border-2 ${role === 'tenant' ? 'bg-black text-white border-black' : 'bg-white text-black border-white hover:bg-gray-100'}`} style={{ borderRadius: '0' }}>
                I am a Tenant
              </button>
            </div>
            <div className="flex flex-wrap gap-4">
              {['Licensed & Bonded LDA', 'Flat Fee — No Surprises', '48-Hr Turnaround', 'All of California'].map((b) => (
                <span key={b} className="flex items-center gap-1.5 text-xs font-bold text-black/70">
                  <i className="ri-check-line text-black font-black"></i> {b}
                </span>
              ))}
            </div>
          </div>
          <div className="flex-shrink-0 w-full max-w-xs lg:max-w-sm">
            <div className="w-full h-72 lg:h-80 rounded-2xl overflow-hidden border-4 border-white/60">
              <img
                src="https://readdy.ai/api/search-image?query=professional%20person%20reviewing%20eviction%20legal%20documents%20at%20a%20clean%20modern%20desk%2C%20calm%20and%20focused%20expression%2C%20natural%20light%2C%20minimal%20office%20setting%2C%20California%20legal%20forms%20visible%2C%20hopeful%20and%20resolved%20atmosphere%2C%20high%20quality%20photography&width=600&height=500&seq=eviction-hero-1&orientation=portrait"
                alt="Eviction Document Preparation"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── QUIZ ENTRY BANNER ── */}
      <div className="w-full bg-white border-y border-gray-100 py-5 px-6 lg:px-10">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#00cfff]/15 flex-shrink-0">
              <i className="ri-magic-line text-[#00cfff] text-lg"></i>
            </div>
            <div>
              <p className="text-sm font-black text-gray-900">Not sure where to start?</p>
              <p className="text-xs text-gray-500">Answer 5 quick questions — we'll show you exactly which documents you need.</p>
            </div>
          </div>
          <a
            href="/eviction-quiz"
            className="bg-gray-900 text-white font-black text-sm px-7 py-3 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors flex-shrink-0 inline-block"
          >
            Use the Eviction Assistant &rarr;
          </a>
        </div>
      </div>

      {/* ── STATS BAR ── */}
      <div className="w-full bg-black py-8 px-6 lg:px-10">
        <div className="max-w-5xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col items-center text-center gap-1">
              <span className="text-3xl lg:text-4xl font-black text-[#00cfff]">{s.value}</span>
              <span className="text-xs text-white/50 font-semibold uppercase tracking-wider">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── ROLE-SPECIFIC PAIN POINTS ── */}
      <div className="w-full px-6 lg:px-10 py-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-6">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">The Problem</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">
              {role === 'landlord' ? 'Why Landlords Get Stuck' : 'Why Tenants Need Help'}
            </h2>
            <div className="flex gap-2 mt-2">
              <button onClick={() => setRole('landlord')} className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors border ${role === 'landlord' ? 'bg-black text-white border-black' : 'bg-white/60 text-black border-black/20 hover:bg-white'}`}>Landlord</button>
              <button onClick={() => setRole('tenant')} className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors border ${role === 'tenant' ? 'bg-black text-white border-black' : 'bg-white/60 text-black border-black/20 hover:bg-white'}`}>Tenant</button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {painPoints.map((p) => (
              <div key={p.title} className="bg-white rounded-2xl border border-white/60 p-6 flex gap-4">
                <div className="w-11 h-11 flex items-center justify-center rounded-full bg-black/10 flex-shrink-0">
                  <i className={`${p.icon} text-black text-xl`}></i>
                </div>
                <div>
                  <h3 className="text-sm font-black text-black mb-1">{p.title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── US vs ATTORNEY COMPARISON ── */}
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">The Obvious Choice</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">Us vs. an Eviction Attorney</h2>
            <p className="text-black/60 text-sm max-w-xl leading-relaxed">Same forms. Same outcome. Completely different price tag.</p>
          </div>
          <div className="bg-white rounded-2xl overflow-hidden border-2 border-black/10">
            <div className="grid grid-cols-3 bg-black text-white text-xs font-black uppercase tracking-widest">
              <div className="p-4">What You Get</div>
              <div className="p-4 text-center text-[#00cfff]">Eviction — Genie Take This Off My Hands</div>
              <div className="p-4 text-center text-white/40">Attorney</div>
            </div>
            {comparisonRows.map((row, i) => (
              <div key={row.item} className={`grid grid-cols-3 border-t border-gray-100 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                <div className="p-4 text-sm text-gray-700 font-medium">{row.item}</div>
                <div className="p-4 flex justify-center items-center">
                  {row.us ? (
                    <div className="w-6 h-6 flex items-center justify-center rounded-full bg-black">
                      <i className="ri-check-line text-[#00cfff] text-sm font-black"></i>
                    </div>
                  ) : (
                    <div className="w-6 h-6 flex items-center justify-center rounded-full bg-red-100">
                      <i className="ri-close-line text-red-400 text-sm"></i>
                    </div>
                  )}
                </div>
                <div className="p-4 flex justify-center items-center">
                  {row.attorney ? (
                    <div className="w-6 h-6 flex items-center justify-center rounded-full bg-gray-200">
                      <i className="ri-check-line text-gray-500 text-sm"></i>
                    </div>
                  ) : (
                    <div className="w-6 h-6 flex items-center justify-center rounded-full bg-red-100">
                      <i className="ri-close-line text-red-400 text-sm"></i>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div className="grid grid-cols-3 border-t-2 border-black bg-black/5">
              <div className="p-5 text-sm font-black text-black">Total Cost</div>
              <div className="p-5 text-center">
                <span className="text-2xl font-black text-black">{role === 'landlord' ? '$899' : '$699'}</span>
                <div className="text-xs text-gray-400 mt-0.5">flat fee</div>
              </div>
              <div className="p-5 text-center">
                <span className="text-2xl font-black text-red-400 line-through">{role === 'landlord' ? '$5,000+' : '$2,500+'}</span>
                <div className="text-xs text-gray-400 mt-0.5">avg. attorney cost</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── HOW IT WORKS ── */}
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">The Process</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">How It Works — Start to Finish</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map((s, i) => (
              <div key={s.num} className="bg-white rounded-2xl border border-white/60 p-6 flex flex-col gap-3 relative">
                <span className="text-5xl font-black text-black/10 leading-none">{s.num}</span>
                <h3 className="text-sm font-black text-black">{s.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{s.desc}</p>
                {i < steps.length - 1 && (
                  <div className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 items-center justify-center z-10">
                    <i className="ri-arrow-right-line text-black/30 text-lg"></i>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── EDUCATION STRIP ── */}
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto bg-black rounded-2xl p-8 lg:p-12 flex flex-col lg:flex-row gap-10 items-center">
          <div className="flex-1 flex flex-col gap-5">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-white/40">What We Do</span>
            <h2 className="text-3xl font-black text-white leading-tight">We're Not Attorneys — and That's the Point.</h2>
            <p className="text-white/70 text-sm leading-relaxed">
              As a licensed Legal Document Assistant (LDA #2018007072), we prepare the exact same California court forms that attorneys use — at a fraction of the cost. For straightforward evictions, you don't need a $3,000 lawyer. You need the right paperwork, done right.
            </p>
            <div className="flex flex-col gap-2 mt-2">
              {['Same forms attorneys use — UD-100, SUM-130, EJ-130 & more', 'Reviewed for accuracy before delivery', 'Step-by-step filing & service instructions included', 'We file for you with Eviction — Genie Take This Off My Hands and Eviction — Genie VIP'].map((item) => (
                <div key={item} className="flex items-start gap-2 text-sm text-white/80">
                  <i className="ri-check-line text-[#00cfff] font-black flex-shrink-0 mt-0.5"></i>
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div className="flex-shrink-0 w-full max-w-xs">
            <div className="w-full h-64 rounded-2xl overflow-hidden">
              <img
                src="https://readdy.ai/api/search-image?query=neatly%20organized%20California%20eviction%20legal%20documents%20and%20court%20forms%20on%20a%20clean%20white%20desk%2C%20professional%20document%20preparation%2C%20pen%20and%20clipboard%2C%20bright%20clean%20minimal%20setting%2C%20high%20quality%20photography&width=500&height=400&seq=eviction-docs-1&orientation=landscape"
                alt="Eviction Document Preparation"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── TESTIMONIALS ── */}
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Real Clients</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">What {role === 'landlord' ? 'Landlords' : 'Tenants'} Are Saying</h2>
            <p className="text-black/60 text-sm">We let our work speak for itself.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {testimonials.map((t) => (
              <div key={t.initials} className="bg-white rounded-2xl p-6 flex flex-col gap-4 border border-white/60">
                <div className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <i key={i} className="ri-star-fill text-yellow-400 text-sm"></i>
                  ))}
                </div>
                <p className="text-sm text-gray-600 leading-relaxed italic">"{t.quote}"</p>
                <div className="flex items-center justify-between mt-auto pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 flex items-center justify-center rounded-full bg-black text-white text-xs font-black">{t.initials}</div>
                    <span className="text-xs text-gray-400">{t.city}</span>
                  </div>
                  <span className="text-xs font-bold text-black bg-black/5 px-2 py-1 rounded-full">{t.service}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── URGENCY STRIP ── */}
      <div className="w-full bg-black py-8 px-6 lg:px-10">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <p className="text-white font-black text-xl">
              {role === 'landlord' ? 'Every Day Without Action Is Lost Rent.' : 'You Have 5 Business Days to Respond.'}
            </p>
            <p className="text-white/50 text-sm">
              {role === 'landlord' ? 'Start the eviction process in 24–48 hours — take action quickly before more rent is lost.' : 'Missing the deadline means a default judgment. Get your response ready now.'}
            </p>
          </div>
          <a href="#packages" className="bg-[#00cfff] text-black font-black px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm flex-shrink-0" style={{ borderRadius: '0' }}>
            Start Now &darr;
          </a>
        </div>
      </div>

      {/* ── PACKAGES ── */}
      <div id="packages" className="w-full px-6 lg:px-10 py-16 scroll-mt-24">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-3 text-center">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Choose Your Package</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">
              {role === 'landlord' ? 'For Landlords — Eviction Document Packages' : 'For Tenants Responding to Eviction'}
            </h2>
            <p className="text-black/60 text-sm max-w-2xl mx-auto leading-relaxed mt-1">
              {role === 'landlord'
                ? 'All packages prepared by licensed California LDA professionals, delivered within 48 hours.'
                : 'Protect your rights with properly prepared response documents — delivered within 48 hours.'}
            </p>
          </div>

          <div className="flex justify-center gap-3 mt-4 mb-8">
            <button onClick={() => setRole('landlord')} className={`px-6 py-2.5 font-bold text-sm whitespace-nowrap cursor-pointer transition-colors border-2 ${role === 'landlord' ? 'bg-black text-white border-black' : 'bg-white text-black border-black/20 hover:border-black'}`} style={{ borderRadius: '0' }}>For Landlords</button>
            <button onClick={() => setRole('tenant')} className={`px-6 py-2.5 font-bold text-sm whitespace-nowrap cursor-pointer transition-colors border-2 ${role === 'tenant' ? 'bg-black text-white border-black' : 'bg-white text-black border-black/20 hover:border-black'}`} style={{ borderRadius: '0' }}>For Tenants</button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {tiers.map((tier) => (
              <div key={tier.name} className={`bg-white rounded-2xl overflow-hidden flex flex-col border-2 transition-all ${tier.borderClass} ${tier.highlight ? 'lg:scale-105' : ''}`}>
                {tier.badge && (
                  <div className={`text-xs font-black tracking-widest uppercase text-center py-2.5 ${tier.badgeBg}`}>
                    ⭐ {tier.badge}
                  </div>
                )}
                <div className="p-7 flex flex-col gap-2">
                  <div className="text-3xl mb-1">{tier.icon}</div>
                  <div className="text-2xl font-black text-black">{tier.name}</div>
                  <div className="text-xs text-gray-400 italic mb-2">{tier.tagline}</div>
                  <div className="text-5xl font-black text-black leading-none">{tier.price}</div>
                  <div className="text-xs text-gray-400 mt-1">One-time flat fee</div>
                  <div className="inline-block text-xs font-bold text-black bg-black/10 px-3 py-1 rounded-full mt-1 w-fit">{tier.bnpl}</div>
                </div>
                <div className="h-px bg-gray-100 mx-7"></div>
                <div className="p-7 flex-1 flex flex-col gap-4">
                  <div className="text-xs font-black tracking-wide uppercase text-gray-400">Best for: <span className="normal-case font-semibold text-gray-500">{tier.bestFor}</span></div>
                  <ul className="flex flex-col gap-2">
                    {tier.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-gray-600">
                        <i className="ri-check-line text-black font-black flex-shrink-0 mt-0.5"></i>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-gray-50 px-7 py-3 border-t border-gray-100">
                  <div className="text-xs text-gray-400">Retail value: <s className="text-red-400">{tier.retail}</s></div>
                  <div className="text-xs font-bold text-green-600">{tier.savings}</div>
                </div>
                <div className="p-7">
                  <button
                    onClick={() => handleAddToCart(tier, role === 'landlord')}
                    className={`block w-full text-center py-4 text-sm font-black whitespace-nowrap cursor-pointer transition-colors ${tier.ctaClass} ${addingToCart === tier.name ? 'opacity-80' : ''}`}
                    style={{ borderRadius: '0' }}
                  >
                    {addingToCart === tier.name ? (
                      <span className="flex items-center justify-center gap-2">
                        <i className="ri-check-line"></i> Added!
                      </span>
                    ) : (
                      <>{tier.ctaLabel} &rarr;</>
                    )}
                  </button>
                  <p className="text-center text-xs text-gray-400 mt-2">Secure checkout via Shopify</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 bg-black rounded-2xl p-7 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-black text-white flex items-center gap-2"><i className="ri-bank-card-line text-[#00cfff]"></i> Pay Over Time</p>
              <p className="text-xs text-white/60 leading-relaxed">Starting as low as $34/month via Klarna, Shop Pay, and Affirm. No hidden fees.</p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-black text-white flex items-center gap-2"><i className="ri-lock-line text-[#00cfff]"></i> What Happens After You Order?</p>
              <p className="text-xs text-white/60 leading-relaxed">You'll receive a secure intake form within 24 hours. Documents ready within 48 hours of completed intake.</p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-black text-white flex items-center gap-2"><i className="ri-question-line text-[#00cfff]"></i> Not Sure Which Package?</p>
              <p className="text-xs text-white/60 leading-relaxed">Chat with us before you order. We're available 24/7 and we'll never push you into a package you don't need.</p>
            </div>
          </div>
        </div>
      </div>

      <EvictionBulkSection />

      {/* ── FAQ ── */}
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Common Questions</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">Eviction FAQs</h2>
          </div>
          <div className="flex flex-col gap-3">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div key={i} className={`bg-white rounded-2xl border-2 overflow-hidden transition-all ${isOpen ? 'border-black' : 'border-white/60'}`}>
                  <button className="w-full flex items-center justify-between px-6 py-5 text-left cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => setOpenFaq(isOpen ? null : i)}>
                    <h4 className="text-sm font-black text-black pr-4">{faq.q}</h4>
                    <div className={`w-8 h-8 flex items-center justify-center flex-shrink-0 rounded-full transition-colors ${isOpen ? 'bg-black text-white' : 'bg-black/10 text-black'}`}>
                      <i className={`${isOpen ? 'ri-subtract-line' : 'ri-add-line'} text-base`}></i>
                    </div>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-6 text-sm text-gray-500 leading-relaxed border-t border-gray-100 pt-4">{faq.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── FINAL CTA ── */}
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto rounded-2xl bg-black px-8 py-14 flex flex-col items-center text-center gap-5">
          <p className="text-white/50 text-xs font-black tracking-widest uppercase">You Have Two Options.</p>
          <p className="text-white font-black text-3xl lg:text-4xl max-w-2xl leading-tight">
            {role === 'landlord'
              ? 'Pay $5,000 to an attorney. Or pay $899 to us. Either way, the tenant needs to go.'
              : 'Pay $2,500 to an attorney. Or pay $699 to us. Either way, you need to respond.'}
          </p>
          <p className="text-gray-400 text-sm max-w-md leading-relaxed">Same forms. Same outcome. The only difference is how much money you keep.</p>
          <div className="flex flex-col sm:flex-row gap-3 mt-2">
            <a href="#packages" className="bg-[#00cfff] text-black font-bold px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm" style={{ borderRadius: '0' }}>
              Choose a Package &uarr;
            </a>
            <a href="/contact-us" className="bg-white/10 text-white font-bold px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-white/20 transition-colors text-sm border border-white/20" style={{ borderRadius: '0' }}>
              Talk to Us First
            </a>
          </div>
          <p className="text-xs text-white/30 mt-2">Licensed & Bonded · LDA #2018007072 · All of California</p>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default EvictionsPage;
