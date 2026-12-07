import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import StickyServiceCTA from '@/components/feature/StickyServiceCTA';
import Footer from '@/components/feature/Footer';
import SCQuizModal from '@/pages/small-claims/components/SCQuizModal';
import { useAuth } from '@/hooks/useAuth';
import { createGenieCart } from '@/lib/genie-checkout';

const stats = [
  { value: '$199', label: 'Starting price' },
  { value: '$12,500', label: 'Max you can claim' },
  { value: '48 hrs', label: 'Document turnaround' },
  { value: '100%', label: 'Flat fee — no surprises' },
];

const painPoints = [
  { icon: 'ri-money-dollar-circle-line', title: 'You\'re owed money and nobody\'s paying', desc: 'Whether it\'s a security deposit, unpaid loan, bad contractor, or damaged property — small claims court is your legal right to collect. We get your paperwork filed fast.' },
  { icon: 'ri-file-unknow-line', title: 'One wrong form can sink your case', desc: 'California small claims rules are strict. Wrong court, wrong defendant name, wrong amount — any error can get your case dismissed before you even walk in.' },
  { icon: 'ri-time-line', title: 'Attorneys cost more than what you\'re claiming', desc: 'Hiring a lawyer for a $3,000 dispute doesn\'t make financial sense. You don\'t need one — you need the right documents, done right, at a flat fee.' },
  { icon: 'ri-question-line', title: 'You don\'t know where to start', desc: 'Which court? Which forms? How do you serve the defendant? We handle all of it — from the initial claim to the proof of service — so you walk in prepared.' },
];

const steps = [
  { num: '01', title: 'Choose Your Package', desc: 'Pick the tier that matches your situation — basic filing, full prep, or judgment enforcement. Not sure? We\'ll help you decide.' },
  { num: '02', title: 'Complete Your Intake Form', desc: 'After checkout, you\'ll receive a secure intake form. Fill it out at your own pace — usually takes 10–15 minutes.' },
  { num: '03', title: 'We Prepare Your Documents', desc: 'We ask a few questions, then prepare everything correctly based on your situation. Our licensed California LDA specialists review every form within 48 hours.' },
  { num: '04', title: 'File, Serve & Show Up Ready', desc: 'We provide step-by-step filing and service instructions. Small Claims — Genie Take This Off My Hands includes filing service and a hearing prep guide.' },
];

const testimonials = [
  { initials: 'C.H.', city: 'San Francisco, CA', quote: 'My landlord kept $2,400 of my deposit. I filed in small claims, showed up with my documents perfectly organized, and won. Small Claims — Genie Take This Off My Hands was worth every penny.', service: 'Small Claims — Genie Take This Off My Hands' },
  { initials: 'B.N.', city: 'Anaheim, CA', quote: 'Contractor took my money and disappeared. I had no idea how to file. Small Claims — Genie, Let\'s Get Started walked me through everything. Case accepted first try.', service: 'Small Claims — Genie, Let\'s Get Started' },
  { initials: 'P.O.', city: 'Stockton, CA', quote: 'I won my case but the defendant refused to pay. Small Claims — Genie VIP had the wage garnishment forms ready in 24 hours. Money was in my account within 30 days.', service: 'Small Claims — Genie VIP' },
];

const comparisonRows = [
  { item: 'Plaintiff\'s Claim & Order (SC-100)', us: true, attorney: true },
  { item: 'Proof of Service (POS-020)', us: true, attorney: true },
  { item: 'Demand Letter (pre-filing)', us: true, attorney: true },
  { item: 'Evidence Organization Checklist', us: true, attorney: true },
  { item: 'Hearing Preparation Guide', us: true, attorney: true },
  { item: 'Judgment Enforcement Docs', us: true, attorney: true },
  { item: 'Flat Fee Pricing', us: true, attorney: false },
  { item: '48-Hour Turnaround', us: true, attorney: false },
  { item: 'No Hourly Billing', us: true, attorney: false },
];

const tiers = [
  {
    name: "Small Claims — Genie, Let's Get Started",
    tagline: '"I just need to file my case."',
    price: '$199',
    bnpl: '~$17/mo with Klarna',
    bestFor: 'Plaintiffs filing a new small claims case in California',
    guidance: 'Best if you want to file yourself but need the correct forms prepared',
    items: ['Plaintiff\'s Claim & Order (SC-100)', 'Defendant information worksheet', 'Court selection guide (correct venue)', 'Proof of Service form (POS-020)', 'Service instructions', '48-hr turnaround'],
    retail: '$320',
    savings: 'You save $121 — 38% off',
    ctaLabel: 'Start Your Case',
    highlight: false,
    badge: null,
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/collections/small-claims',
    borderClass: 'border-black/20',
    badgeBg: '',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    icon: '📋',
    middleNote: null,
    clarityNote: null,
    ctaNote: null,
  },
  {
    name: 'Small Claims — Genie Take This Off My Hands',
    tagline: '"I want everything prepared and filed."',
    price: '$349',
    bnpl: '~$29/mo with Klarna',
    bestFor: 'Plaintiffs who want complete document prep and court filing handled',
    guidance: 'Best if you want everything handled correctly with no guesswork',
    items: ["Everything in Small Claims — Genie, Let's Get Started", 'Evidence organization checklist', 'Demand letter (pre-filing)', 'Court filing service (we file for you)', 'Hearing preparation guide', 'Continuance request form (if needed)'],
    retail: '$575',
    savings: 'You save $226 — 39% off',
    ctaLabel: 'Handle Everything For Me',
    highlight: true,
    badge: 'Most Popular',
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/collections/small-claims',
    borderClass: 'border-black',
    badgeBg: 'bg-black text-white',
    ctaClass: 'bg-black text-white hover:bg-gray-800',
    icon: '⚖️',
    middleNote: 'Most people choose this to avoid delays and mistakes',
    clarityNote: null,
    ctaNote: null,
  },
  {
    name: 'Small Claims — Genie VIP',
    tagline: '"I won — now I need to collect."',
    price: '$449',
    bnpl: '~$38/mo with Klarna',
    bestFor: 'Judgment creditors who need enforcement documents to collect',
    guidance: 'Best if you\'ve already won and need help collecting your money',
    items: ['Abstract of Judgment (EJ-001)', 'Writ of Execution (EJ-130)', 'Earnings Withholding Order (WG-002)', 'Bank levy instructions', 'Wage garnishment instructions', 'Priority 24-hr turnaround'],
    retail: '$750',
    savings: 'You save $301 — 40% off',
    ctaLabel: 'Help Me Collect My Money',
    highlight: false,
    badge: null,
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/collections/small-claims',
    borderClass: 'border-black/20',
    badgeBg: '',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    icon: '🔒',
    middleNote: null,
    clarityNote: 'Only needed after you win your case and need help collecting your money',
    ctaNote: 'You only need this if the court awards you money',
  },
];

const faqs = [
  { q: 'How much can I sue for in California Small Claims Court?', a: 'Individuals can sue for up to $12,500. Businesses can sue for up to $6,250. If your claim exceeds these limits, you\'ll need to either reduce your claim or file in a higher court. We can help you determine the right court for your situation.' },
  { q: 'Do I need an attorney for small claims?', a: 'No — in fact, attorneys are generally not allowed to represent parties in California Small Claims Court. That\'s exactly why our document preparation service is perfect: we prepare all your forms correctly so you walk in confident and ready.' },
  { q: 'What kinds of cases can I file in Small Claims Court?', a: 'Common cases include: unpaid loans, security deposit disputes, property damage, bad contractor work, bounced checks, minor car accidents, and unpaid wages. If you\'re unsure whether your case qualifies, reach out — we\'ll let you know.' },
  { q: 'How do I serve the defendant?', a: 'California law requires the defendant to be properly served before your hearing. We include a Proof of Service form and step-by-step service instructions with every package. Small Claims — Genie Take This Off My Hands includes guidance on certified mail and process server options.' },
  { q: 'What if I win but the defendant doesn\'t pay?', a: 'Winning a judgment is step one — collecting is step two. Small Claims — Genie VIP prepares the enforcement documents you need: wage garnishment, bank levy, and abstract of judgment to put a lien on their property.' },
  { q: 'Are court filing fees included?', a: 'Court filing fees are paid directly to the court and are not included in our packages. Fees typically range from $30–$75 depending on the claim amount. We\'ll tell you exactly what to expect before you file.' },
];

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL;

const SHOPIFY_CART_URLS: Record<string, string> = {
  starter: 'https://puzzfn-jt.myshopify.com/cart/52711105659199:1',
  done_for_you: 'https://puzzfn-jt.myshopify.com/cart/52711107625279:1',
  get_paid: 'https://puzzfn-jt.myshopify.com/cart/52711110836543:1',
};

const TierCTA = ({ tier, tierKey }: { tier: typeof tiers[0]; tierKey: string }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [buying, setBuying] = useState(false);
  const [buyError, setBuyError] = useState('');

  const cartUrl = SHOPIFY_CART_URLS[tierKey];
  const variantId = cartUrl.match(/\/cart\/(\d+)/)?.[1];

  const handleBuy = async () => {
    if (!variantId) {
      setBuyError('This package is temporarily unavailable. Please contact us.');
      return;
    }
    setBuying(true);
    setBuyError('');
    const currentUrl = window.location.pathname + window.location.search;

    const result = await createGenieCart({
      user,
      currentUrl,
      lines: [
        {
          merchandiseId: `gid://shopify/ProductVariant/${variantId}`,
          attributes: [
            { key: 'Case Type', value: 'Small Claims' },
            { key: 'Selected Package', value: tier.name },
          ],
        },
      ],
      attributes: [
        { key: 'Case Type', value: 'Small Claims' },
        { key: 'Selected Package', value: tier.name },
      ],
    });
    setBuying(false);

    if (result.ok === true) {
      window.location.href = result.checkoutUrl;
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
      setBuyError('Your account is not fully set up yet. Please contact us before completing checkout.');
      return;
    }
    setBuyError(result.message || 'Something went wrong. Please try again.');
  };

  return (
    <>
      <button
        type="button"
        onClick={handleBuy}
        disabled={buying}
        className={`block w-full text-center py-4 text-sm font-black whitespace-nowrap cursor-pointer transition-colors disabled:opacity-60 ${tier.ctaClass}`}
        style={{ borderRadius: '0' }}
      >
        {buying ? (
          <span className="inline-flex items-center justify-center gap-2">
            <i className="ri-loader-4-line animate-spin"></i>
            Opening Checkout...
          </span>
        ) : (
          <>{tier.ctaLabel} &rarr;</>
        )}
      </button>
      {buyError && (
        <p className="text-center text-xs text-red-500 mt-2">{buyError}</p>
      )}
    </>
  );
};

const TIER_KEYS = ['starter', 'done_for_you', 'get_paid'];

const SmallClaimsPage = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);

  const quizTierProducts = tiers.map((tier) => ({
    product: null,
    tier: {
      name: tier.name,
      price: tier.price,
      ctaLabel: tier.ctaLabel,
      shopifyUrl: tier.shopifyUrl,
    },
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#00cfff]">
      <SCQuizModal
        isOpen={quizOpen}
        onClose={() => setQuizOpen(false)}
        tierProducts={quizTierProducts}
        productsLoading={false}
        supabaseUrl={SUPABASE_URL}
      />
      <Navbar />
      <StickyServiceCTA
        serviceName="Small Claims Document Preparation"
        startingPrice="$199"
        packageAnchor="#packages"
      />

      {/* ── HERO ── */}
      <div className="w-full pt-[80px]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-16 flex flex-col lg:flex-row items-center gap-8 sm:gap-12">
          <div className="flex-1 flex flex-col gap-4 sm:gap-6">
            <p className="text-black/60 text-xs sm:text-sm font-semibold tracking-widest uppercase">Small Claims Document Preparation</p>
            <h1 className="text-3xl sm:text-4xl lg:text-6xl font-black text-black leading-tight">
              Get What You're Owed. We Handle the Paperwork.
            </h1>
            <p className="text-black/70 text-sm sm:text-base leading-relaxed max-w-xl">
              We prepare your case correctly — so you don't get delayed, rejected, or lose your chance to collect.
            </p>
            <p className="text-black/60 text-xs sm:text-sm leading-relaxed max-w-xl font-semibold">
              One mistake can delay your case for weeks. We make sure it's done right the first time.
            </p>
            <div className="flex flex-wrap gap-3">
              <button onClick={() => setQuizOpen(true)} className="bg-black text-white font-bold px-6 sm:px-8 py-3.5 sm:py-4 whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-sm" style={{ borderRadius: '0' }}>
                Start Your Case →
              </button>
              <a href="/contact-us" className="bg-white text-black font-bold px-6 sm:px-8 py-3.5 sm:py-4 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors text-sm border-2 border-white" style={{ borderRadius: '0' }}>
                Ask Us a Question
              </a>
            </div>
            <p className="text-black/60 text-xs leading-relaxed max-w-lg font-semibold">
              Answer a few simple questions — we'll handle the paperwork correctly.
            </p>
            <p className="text-black/50 text-xs leading-relaxed max-w-lg italic">
              This isn't just paperwork — it's about getting your money back and being heard.
            </p>
            <div className="flex flex-wrap gap-3 sm:gap-4 mt-1 sm:mt-2">
              {['Licensed & Bonded LDA', 'Flat Fee — No Surprises', '48-Hr Turnaround', 'All of California'].map((b) => (
                <span key={b} className="flex items-center gap-1.5 text-xs font-bold text-black/70">
                  <i className="ri-check-line text-black font-black"></i> {b}
                </span>
              ))}
            </div>
          </div>
          <div className="flex-shrink-0 w-full max-w-xs lg:max-w-sm hidden sm:block">
            <div className="w-full h-72 lg:h-80 rounded-2xl overflow-hidden border-4 border-white/60">
              <img
                src="https://readdy.ai/api/search-image?query=confident%20person%20sitting%20at%20a%20clean%20modern%20desk%20reviewing%20small%20claims%20court%20documents%20with%20a%20determined%20expression%2C%20natural%20light%2C%20minimal%20professional%20office%20setting%2C%20California%20legal%20forms%20and%20a%20pen%20visible%2C%20hopeful%20resolved%20atmosphere%2C%20bright%20clean%20background%2C%20high%20quality%20photography&width=600&height=500&seq=small-claims-hero-1&orientation=portrait"
                alt="Small Claims Document Preparation"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── STATS BAR ── */}
      <div className="w-full bg-black py-6 sm:py-8 px-4 sm:px-6 lg:px-10">
        <div className="max-w-5xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col items-center text-center gap-1">
              <span className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#00cfff]">{s.value}</span>
              <span className="text-xs text-white/50 font-semibold uppercase tracking-wider">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── PAIN POINTS ── */}
      <div className="w-full px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-6 sm:mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">The Problem</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-black">Why People Struggle with Small Claims</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {painPoints.map((p) => (
              <div key={p.title} className="bg-white rounded-2xl border border-white/60 p-5 sm:p-6 flex gap-4">
                <div className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-full bg-black/10 flex-shrink-0">
                  <i className={`${p.icon} text-black text-lg sm:text-xl`}></i>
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
      <div className="w-full px-4 sm:px-6 lg:px-10 pb-12 sm:pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-6 sm:mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">The Obvious Choice</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-black">Us vs. Hiring an Attorney</h2>
            <p className="text-black/60 text-sm max-w-xl leading-relaxed">Attorneys can't even represent you in small claims court. So why pay them?</p>
          </div>
          <div className="bg-white rounded-2xl overflow-hidden border-2 border-black/10 overflow-x-auto">
            <div className="min-w-[400px]">
              <div className="grid grid-cols-3 bg-black text-white text-xs font-black uppercase tracking-widest">
                <div className="p-3 sm:p-4">What You Get</div>
                <div className="p-3 sm:p-4 text-center text-[#00cfff]">Small Claims — Genie Take This Off My Hands</div>
                <div className="p-3 sm:p-4 text-center text-white/40">Attorney</div>
              </div>
              {comparisonRows.map((row, i) => (
                <div key={row.item} className={`grid grid-cols-3 border-t border-gray-100 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                  <div className="p-3 sm:p-4 text-xs sm:text-sm text-gray-700 font-medium">{row.item}</div>
                  <div className="p-3 sm:p-4 flex justify-center items-center">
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
                  <div className="p-3 sm:p-4 flex justify-center items-center">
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
                <div className="p-4 sm:p-5 text-sm font-black text-black">Total Cost</div>
                <div className="p-4 sm:p-5 text-center">
                  <span className="text-xl sm:text-2xl font-black text-black">$349</span>
                  <div className="text-xs text-gray-400 mt-0.5">flat fee</div>
                </div>
                <div className="p-4 sm:p-5 text-center">
                  <span className="text-xl sm:text-2xl font-black text-red-400 line-through">$1,500+</span>
                  <div className="text-xs text-gray-400 mt-0.5">for prep only</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── HOW IT WORKS ── */}
      <div className="w-full px-4 sm:px-6 lg:px-10 pb-12 sm:pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-6 sm:mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">The Process</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-black">How It Works — Start to Finish</h2>
            <p className="text-black/60 text-sm max-w-xl leading-relaxed">We ask a few questions, then prepare everything correctly based on your situation.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map((s, i) => (
              <div key={s.num} className="bg-white rounded-2xl border border-white/60 p-5 sm:p-6 flex flex-col gap-3 relative">
                <span className="text-4xl sm:text-5xl font-black text-black/10 leading-none">{s.num}</span>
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
      <div className="w-full px-4 sm:px-6 lg:px-10 pb-12 sm:pb-16">
        <div className="max-w-5xl mx-auto bg-black rounded-2xl p-6 sm:p-8 lg:p-12 flex flex-col lg:flex-row gap-8 sm:gap-10 items-center">
          <div className="flex-1 flex flex-col gap-4 sm:gap-5">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-white/40">What We Do</span>
            <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">We're Not Attorneys — and That's the Point.</h2>
            <p className="text-white/70 text-sm leading-relaxed">
              As a licensed Legal Document Assistant (LDA #2018007072), we prepare the exact same California court forms that attorneys use — at a fraction of the cost.
            </p>
            <p className="text-[#00cfff] text-sm font-bold leading-relaxed">
              We don't argue your case — we make sure it's filed correctly so you actually get your chance to win.
            </p>
            <div className="flex flex-col gap-2 mt-1 sm:mt-2">
              {['Same forms used in court — SC-100, POS-020, EJ-001, EJ-130 & more', 'Reviewed for accuracy before delivery', 'Step-by-step filing & service instructions included', 'We file for you with Small Claims — Genie Take This Off My Hands'].map((item) => (
                <div key={item} className="flex items-start gap-2 text-sm text-white/80">
                  <i className="ri-check-line text-[#00cfff] font-black flex-shrink-0 mt-0.5"></i>
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div className="flex-shrink-0 w-full max-w-xs hidden sm:block">
            <div className="w-full h-56 sm:h-64 rounded-2xl overflow-hidden">
              <img
                src="https://readdy.ai/api/search-image?query=neatly%20organized%20California%20small%20claims%20court%20legal%20documents%20and%20forms%20on%20a%20clean%20white%20desk%2C%20professional%20document%20preparation%2C%20pen%20and%20clipboard%2C%20bright%20clean%20minimal%20setting%2C%20SC-100%20form%20visible%2C%20high%20quality%20photography&width=500&height=400&seq=small-claims-docs-1&orientation=landscape"
                alt="Small Claims Document Preparation"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── TESTIMONIALS ── */}
      <div className="w-full px-4 sm:px-6 lg:px-10 pb-12 sm:pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-6 sm:mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Real Clients</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-black">What People Are Saying</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {testimonials.map((t) => (
              <div key={t.initials} className="bg-white rounded-2xl p-5 sm:p-6 flex flex-col gap-4 border border-white/60">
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
      <div className="w-full bg-black py-6 sm:py-8 px-4 sm:px-6 lg:px-10">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6">
          <div className="flex flex-col gap-1">
            <p className="text-white font-black text-base sm:text-xl">California Small Claims Has a 2-Year Statute of Limitations.</p>
            <p className="text-white/50 text-xs sm:text-sm">Wait too long and you lose your right to sue. File today — documents ready in 48 hours.</p>
          </div>
          <button onClick={() => setQuizOpen(true)} className="bg-[#00cfff] text-black font-black px-6 sm:px-8 py-3.5 sm:py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm flex-shrink-0" style={{ borderRadius: '0' }}>
            Start Now →
          </button>
        </div>
      </div>

      {/* ── PACKAGES ── */}
      <div id="packages" className="w-full px-4 sm:px-6 lg:px-10 py-12 sm:py-16 scroll-mt-24">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-3 text-center">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Choose Your Package</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-black">Three Tiers. One Goal: Getting You Paid.</h2>
            <p className="text-black/60 text-sm max-w-2xl mx-auto leading-relaxed mt-1">
              All packages are prepared by licensed California LDA professionals and delivered within 48 hours of your completed intake form.
            </p>
            <p className="text-black font-black text-sm sm:text-base max-w-xl mx-auto mt-2">
              Most cases aren't lost in court — they're lost in paperwork mistakes.
            </p>
            <p className="text-black/70 text-sm font-bold max-w-xl mx-auto mt-1">
              Not sure what you need?{' '}
              <button onClick={() => setQuizOpen(true)} className="underline cursor-pointer hover:text-black transition-colors">
                Take the 30-second quiz →
              </button>
            </p>
          </div>

          <div className="flex flex-col items-center gap-2 mb-6 sm:mb-8 mt-4">
            <div className="flex items-center gap-2 flex-wrap justify-center text-xs font-black text-black/70">
              <span className="flex items-center gap-1.5 bg-black/10 px-3 py-1.5 rounded-full">
                <span className="w-4 h-4 flex items-center justify-center rounded-full bg-black text-white text-13px font-black">1</span>
                File your case
              </span>
              <i className="ri-arrow-right-line text-black/30"></i>
              <span className="flex items-center gap-1.5 bg-black/10 px-3 py-1.5 rounded-full">
                <span className="w-4 h-4 flex items-center justify-center rounded-full bg-black text-white text-13px font-black">2</span>
                Win your case
              </span>
              <i className="ri-arrow-right-line text-black/30"></i>
              <span className="flex items-center gap-1.5 bg-black/10 px-3 py-1.5 rounded-full">
                <span className="w-4 h-4 flex items-center justify-center rounded-full bg-black text-white text-13px font-black">3</span>
                Collect your money
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
            {tiers.map((tier, idx) => (
              <div key={tier.name} className={`h-full bg-white rounded-2xl overflow-hidden flex flex-col border-2 transition-all ${tier.borderClass} ${tier.highlight ? 'lg:scale-105' : ''}`}>
                {tier.badge && (
                  <div className={`text-xs font-black tracking-widest uppercase text-center py-2.5 ${tier.badgeBg}`}>
                    ⭐ {tier.badge}
                  </div>
                )}
                <div className="p-5 sm:p-7 flex flex-col gap-2">
                  <div className="text-2xl sm:text-3xl mb-1">{tier.icon}</div>
                  <div className="text-xl sm:text-2xl font-black text-black">{tier.name}</div>
                  {tier.clarityNote && (
                    <p className="text-xs text-black/50 font-semibold leading-snug -mt-1">{tier.clarityNote}</p>
                  )}
                  <div className="text-xs text-gray-400 italic">{tier.tagline}</div>
                  {tier.guidance && (
                    <p className="text-xs text-black/60 font-semibold leading-snug mb-1 bg-black/5 px-3 py-1.5 rounded-lg">{tier.guidance}</p>
                  )}
                  <div className="text-4xl sm:text-5xl font-black text-black leading-none">{tier.price}</div>
                  <div className="text-xs text-gray-400 mt-1">One-time flat fee</div>
                  <div className="inline-block text-xs font-bold text-black bg-black/10 px-3 py-1 rounded-full mt-1 w-fit">{tier.bnpl}</div>
                </div>
                <div className="h-px bg-gray-100 mx-5 sm:mx-7"></div>
                <div className="p-5 sm:p-7 flex-1 flex flex-col gap-4">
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
                <div className="bg-gray-50 px-5 sm:px-7 py-3 border-t border-gray-100">
                  <div className="text-xs text-gray-400">Retail value: <s className="text-red-400">{tier.retail}</s></div>
                  <div className="text-xs font-bold text-green-600">{tier.savings}</div>
                </div>
                <div className="p-5 sm:p-7">
                  {tier.middleNote && (
                    <p className="text-center text-xs font-bold text-black/60 mb-3 italic">{tier.middleNote}</p>
                  )}
                  <TierCTA tier={tier} tierKey={TIER_KEYS[idx]} />
                  {tier.ctaNote && (
                    <p className="text-center text-xs text-black/40 font-semibold mt-2 italic">{tier.ctaNote}</p>
                  )}
                  <p className="text-center text-xs text-gray-400 mt-2">Secure checkout via Shopify</p>
                </div>
              </div>
            ))}
          </div>

          {/* Compliance note */}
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

          <div className="mt-4 sm:mt-5 bg-black rounded-2xl p-5 sm:p-7 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-black text-white flex items-center gap-2"><i className="ri-bank-card-line text-[#00cfff]"></i> Pay Over Time</p>
              <p className="text-xs text-white/60 leading-relaxed">Starting as low as $17/month via Klarna, Shop Pay, and Affirm. No hidden fees.</p>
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

      {/* ── FAQ ── */}
      <div className="w-full px-4 sm:px-6 lg:px-10 pb-12 sm:pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-6 sm:mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Common Questions</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-black">Small Claims FAQs</h2>
          </div>
          <div className="flex flex-col gap-3">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div key={i} className={`bg-white rounded-2xl border-2 overflow-hidden transition-all ${isOpen ? 'border-black' : 'border-white/60'}`}>
                  <button className="w-full flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 text-left cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => setOpenFaq(isOpen ? null : i)}>
                    <h4 className="text-sm font-black text-black pr-4">{faq.q}</h4>
                    <div className={`w-8 h-8 flex items-center justify-center flex-shrink-0 rounded-full transition-colors ${isOpen ? 'bg-black text-white' : 'bg-black/10 text-black'}`}>
                      <i className={`${isOpen ? 'ri-subtract-line' : 'ri-add-line'} text-base`}></i>
                    </div>
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-6 pb-5 sm:pb-6 text-sm text-gray-500 leading-relaxed border-t border-gray-100 pt-4">{faq.a}</div>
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
          <p className="text-white/50 text-xs font-black tracking-widest uppercase">You Have Two Options.</p>
          <p className="text-white font-black text-2xl sm:text-3xl lg:text-4xl max-w-2xl leading-tight">Let them keep your money. Or file a claim for $349 and get it back.</p>
          <p className="text-gray-400 text-sm max-w-md leading-relaxed">The paperwork is the only thing standing between you and what you're owed. We handle it in 48 hours.</p>
          <div className="flex flex-col sm:flex-row gap-3 mt-2">
            <button onClick={() => setQuizOpen(true)} className="bg-[#00cfff] text-black font-bold px-8 sm:px-10 py-3.5 sm:py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm" style={{ borderRadius: '0' }}>
              Start My Case →
            </button>
            <a href="/contact-us" className="bg-white/10 text-white font-bold px-6 sm:px-8 py-3.5 sm:py-4 whitespace-nowrap cursor-pointer hover:bg-white/20 transition-colors text-sm border border-white/20" style={{ borderRadius: '0' }}>
              Talk to Us First
            </a>
          </div>
          <p className="text-xs text-white/30 mt-2">Licensed &amp; Bonded · LDA #2018007072 · All of California</p>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default SmallClaimsPage;
