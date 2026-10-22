import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import StickyServiceCTA from '@/components/feature/StickyServiceCTA';
import { useAuth } from '@/hooks/useAuth';
import { checkoutGenieIdGuard, createGenieCart, findShopifyVariantByHandle, openShopifyProductWithGenie, handleCheckoutGuard } from '@/lib/genie-checkout';

const stats = [
  { value: '$1,299', label: 'Starting price' },
  { value: '$15,000', label: 'Avg. attorney cost' },
  { value: '48 hrs', label: 'Document turnaround' },
  { value: '100%', label: 'Flat fee — no surprises' },
];

const painPoints = [
  { icon: 'ri-money-dollar-circle-line', title: 'Attorneys cost $3,000–$15,000+', desc: 'Most people don\'t need a courtroom battle. They need the right paperwork — done right.' },
  { icon: 'ri-time-line', title: 'The process feels overwhelming', desc: 'Dozens of forms, strict deadlines, confusing legal language. We handle all of it for you.' },
  { icon: 'ri-question-line', title: 'You don\'t know what you don\'t know', desc: 'Missing one form can delay your case by months. Our specialists know exactly what\'s needed.' },
  { icon: 'ri-emotion-sad-line', title: 'It\'s already emotionally draining', desc: 'You shouldn\'t have to become a legal expert on top of everything else you\'re going through.' },
];

const steps = [
  { num: '01', title: 'Choose Your Package', desc: 'Pick the tier that matches your situation — no kids, with kids, or complex assets. Not sure? We\'ll help you decide.' },
  { num: '02', title: 'Complete Your Intake Form', desc: 'After checkout, you\'ll receive a secure intake form. Fill it out at your own pace — usually takes 15–20 minutes.' },
  { num: '03', title: 'We Prepare Your Documents', desc: 'Our licensed California LDA specialists prepare every form correctly, within 48 hours of your completed intake.' },
  { num: '04', title: 'File &amp; Move Forward', desc: 'We provide court filing instructions — or file for you (Confident &amp; VIP tiers). Then you\'re on your way.', },
];

const testimonials = [
  { initials: 'R.M.', city: 'Sacramento, CA', quote: 'I was quoted $8,500 by an attorney for an uncontested divorce. The Confident package did it for $1,799. Same forms, same result. I\'m still shocked.', service: 'Confident Package' },
  { initials: 'T.K.', city: 'San Diego, CA', quote: 'Documents were ready in 36 hours. The filing instructions were crystal clear. I filed myself and the court accepted everything first try.', service: 'Starter Package' },
  { initials: 'D.L.', city: 'Fresno, CA', quote: 'We have two kids and a house. I was terrified of the paperwork. The VIP package covered everything — parenting plan, MSA, all of it. Worth every penny.', service: 'VIP Package' },
];

const comparisonRows = [
  { item: 'Divorce Petition (FL-100)', us: true, attorney: true },
  { item: 'Summons (FL-110)', us: true, attorney: true },
  { item: 'Financial Disclosures (FL-140, FL-142, FL-150)', us: true, attorney: true },
  { item: 'Marital Settlement Agreement', us: true, attorney: true },
  { item: 'Parenting Plan & Custody Agreement', us: true, attorney: true },
  { item: 'Court Filing Service', us: true, attorney: true },
  { item: 'Flat Fee Pricing', us: true, attorney: false },
  { item: '48-Hour Turnaround', us: true, attorney: false },
  { item: 'No Hourly Billing', us: true, attorney: false },
  { item: 'Available 24/7', us: true, attorney: false },
];

const faqs = [
  { q: 'Do I need an attorney?', a: 'Not for an uncontested divorce. If both parties agree on the major issues (assets, custody, support), a document preparation service like ours is all you need. We prepare the exact same forms an attorney would — at a fraction of the cost.' },
  { q: 'What makes a divorce "uncontested"?', a: 'An uncontested divorce means both spouses agree on how to divide assets, debts, and (if applicable) custody and support. If you\'re still negotiating, we recommend our mediation service first.' },
  { q: 'How long does the process take?', a: 'California has a mandatory 6-month waiting period from the date of service. However, your documents can be ready within 48 hours of your completed intake form — so you can start the clock immediately.' },
  { q: 'Are court filing fees included?', a: 'Court filing fees are paid directly to the court and are not included in our packages. However, if you qualify for a fee waiver, we\'ll include those forms at no extra charge.' },
  { q: 'What if my situation changes after I order?', a: 'Life happens. Reach out to us and we\'ll do our best to accommodate changes before your documents are finalized.' },
];

const tiers = [
  {
    name: 'Starter Divorce',
    tagline: '"I just need the paperwork done."',
    price: '$1,299',
    bnpl: '~$103/mo with Klarna',
    bestFor: 'Uncontested divorce, no kids, simple assets',
    items: [
      'Document preparation',
      'California court-compliant forms',
      'Filing instructions',
      'Standard turnaround',
    ],
    retail: '$1,899',
    savings: 'You save $600 — 32% off',
    ctaLabel: 'Get Started',
    highlight: false,
    badge: null,
    shopifyUrl: 'https://thelegaldocumentgenie.myshopify.com/products/the-genie',
    borderClass: 'border-black/20',
    badgeBg: '',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    icon: '📄',
  },
  {
    name: 'Confident Divorce',
    tagline: '"We handle the filing for you."',
    price: '$1,799',
    bnpl: '~$143/mo with Klarna',
    bestFor: 'Most people choose this to avoid mistakes and delays',
    items: [
      'Everything in Starter',
      'Reviewed for accuracy',
      'Filing INCLUDED — we handle it for you',
      '48-hour turnaround',
      'Court acceptance guarantee',
    ],
    retail: '$2,599',
    savings: 'You save $800 — 31% off',
    ctaLabel: 'Start With Confident',
    highlight: true,
    badge: 'Most Popular — Best Value',
    shopifyUrl: 'https://thelegaldocumentgenie.myshopify.com/products/the-escape',
    borderClass: 'border-black',
    badgeBg: 'bg-black text-white',
    ctaClass: 'bg-black text-white hover:bg-gray-800',
    icon: '🧞',
  },
  {
    name: 'VIP Divorce Support',
    tagline: '"I want white-glove service, start to finish."',
    price: '$2,499',
    bnpl: '~$199/mo with Klarna',
    bestFor: 'Complex divorces, children, or high-asset situations',
    items: [
      'Everything in Confident',
      'Priority handling',
      'VIP support',
      'Fastest turnaround',
    ],
    retail: '$3,299',
    savings: 'You save $800 — 24% off',
    ctaLabel: 'Go VIP',
    highlight: false,
    badge: null,
    shopifyUrl: 'https://thelegaldocumentgenie.myshopify.com/products/the-full-wish',
    borderClass: 'border-black/20',
    badgeBg: '',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    icon: '👑',
  },
];

const DivorcessPage = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const [buyingTier, setBuyingTier] = useState<string | null>(null);
  const [buyError, setBuyError] = useState('');

  const handleBuy = async (tier: (typeof tiers)[number]) => {
    setBuyingTier(tier.name);
    setBuyError('');
    const currentUrl = window.location.pathname + window.location.search;
    const handle = tier.shopifyUrl.split('/products/')[1];

    const variantId = handle ? await findShopifyVariantByHandle(handle) : null;

    if (!variantId) {
      const guard = await checkoutGenieIdGuard(user, currentUrl);
      setBuyingTier(null);
      if (guard.ok === false) {
        if (handleCheckoutGuard(guard, currentUrl, navigate)) {
          return;
        }
        setBuyError('Your account is not fully set up yet. Please contact us before completing checkout.');
        return;
      }
      openShopifyProductWithGenie(tier.shopifyUrl, guard.genieId);
      return;
    }

    const result = await createGenieCart({
      user,
      currentUrl,
      lines: [
        {
          merchandiseId: variantId,
          attributes: [
            { key: 'Case Type', value: 'Divorce' },
            { key: 'Selected Package', value: tier.name },
          ],
        },
      ],
      attributes: [
        { key: 'Case Type', value: 'Divorce' },
        { key: 'Selected Package', value: tier.name },
      ],
    });
    setBuyingTier(null);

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
    if (result.genieId) {
      openShopifyProductWithGenie(tier.shopifyUrl, result.genieId);
      return;
    }
    setBuyError(result.message || 'Something went wrong. Please try again.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#00cfff]">
      <Navbar />
      <StickyServiceCTA
        serviceName="Divorce Document Preparation"
        startingPrice="$1,299"
        packageAnchor="#packages"
      />

      {/* ── HERO ── */}
      <div className="w-full pt-[80px]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-16 flex flex-col lg:flex-row items-center gap-8 sm:gap-12">
          <div className="flex-1 flex flex-col gap-6">
            <p className="text-black/60 text-sm font-semibold tracking-widest uppercase">Divorce Document Preparation</p>
            <h1 className="text-3xl sm:text-4xl lg:text-6xl font-black text-black leading-tight">
              Divorce Doesn't Have to Cost a Fortune.
            </h1>
            <p className="text-black/70 text-sm sm:text-base leading-relaxed max-w-xl">
              We prepare every California divorce form you need — correctly, quickly, and at a fraction of attorney prices. Licensed LDA professionals. Flat fee. 48-hour turnaround.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="#packages" className="bg-black text-white font-bold px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-sm" style={{ borderRadius: '0' }}>
                See Our Packages &darr;
              </a>
              <a href="/contact-us" className="bg-white text-black font-bold px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors text-sm border-2 border-white" style={{ borderRadius: '0' }}>
                Ask Us a Question
              </a>
            </div>
            <div className="flex flex-wrap gap-4 mt-2">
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
                src="https://readdy.ai/api/search-image?query=calm%20professional%20woman%20sitting%20at%20a%20clean%20white%20desk%20reviewing%20legal%20documents%20with%20a%20peaceful%20expression%2C%20natural%20light%2C%20minimal%20modern%20office%20setting%2C%20soft%20warm%20tones%2C%20no%20clutter%2C%20hopeful%20and%20resolved%20atmosphere%2C%20high%20quality%20photography&width=600&height=500&seq=divorce-hero-1&orientation=portrait"
                alt="Divorce Document Preparation"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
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

      {/* ── NOT A LAW FIRM BAR ── */}
      <div className="w-full bg-white/30 py-4 px-6 lg:px-10">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-6 lg:gap-10">
          {['Not a law firm', 'No hourly billing', 'No hidden fees', 'No court appearances needed'].map((item) => (
            <div key={item} className="flex items-center gap-2 text-sm font-black text-black">
              <i className="ri-close-circle-line text-red-500 text-base"></i>
              <s className="text-black/40 font-normal">{item}</s>
              <span className="text-black ml-1">
                {item === 'Not a law firm' ? '— Just the docs you need' :
                  item === 'No hourly billing' ? '— Flat fee only' :
                    item === 'No hidden fees' ? '— Price is the price' :
                      '— We handle the paperwork'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ── WHY PEOPLE STRUGGLE ── */}
      <div className="w-full px-6 lg:px-10 py-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">The Problem</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">Why Divorce Paperwork Trips People Up</h2>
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
            <h2 className="text-3xl lg:text-4xl font-black text-black">Us vs. a Divorce Attorney</h2>
            <p className="text-black/60 text-sm max-w-xl leading-relaxed">Same forms. Same outcome. Completely different price tag.</p>
          </div>
          <div className="bg-white rounded-2xl overflow-hidden border-2 border-black/10">
            <div className="grid grid-cols-3 bg-black text-white text-xs font-black uppercase tracking-widest">
              <div className="p-4">What You Get</div>
              <div className="p-4 text-center text-[#00cfff]">Confident</div>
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
                <span className="text-2xl font-black text-black">$1,799</span>
                <div className="text-xs text-gray-400 mt-0.5">flat fee</div>
              </div>
              <div className="p-5 text-center">
                <span className="text-2xl font-black text-red-400 line-through">$8,500+</span>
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
              As a licensed Legal Document Assistant (LDA #2018007072), we prepare the exact same California court forms that attorneys use — but we charge a flat fee instead of $300/hour.
            </p>
            <p className="text-white/70 text-sm leading-relaxed">
              For an uncontested divorce where both parties agree, you don't need a lawyer in a courtroom. You need the right paperwork, filed correctly, on time. That's exactly what we do.
            </p>
            <div className="flex flex-col gap-2 mt-2">
              {[
                'Same forms attorneys use — FL-100, FL-110, FL-140, FL-150 & more',
                'Reviewed for accuracy before delivery',
                'Court filing instructions included in every package',
                'We file for you in Confident & VIP tiers',
              ].map((item) => (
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
                src="https://readdy.ai/api/search-image?query=close%20up%20of%20neatly%20organized%20legal%20documents%20and%20forms%20on%20a%20clean%20white%20desk%2C%20professional%20document%20preparation%2C%20California%20court%20forms%2C%20pen%20and%20clipboard%2C%20bright%20clean%20minimal%20setting%2C%20high%20quality%20photography&width=500&height=400&seq=divorce-docs-1&orientation=landscape"
                alt="Legal Document Preparation"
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
            <h2 className="text-3xl lg:text-4xl font-black text-black">What People Are Saying</h2>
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
            <p className="text-white font-black text-xl">California's 6-Month Clock Starts When You File.</p>
            <p className="text-white/50 text-sm">Every day you wait is a day added to the end. Start the paperwork today — documents ready in 48 hours.</p>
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
            <h2 className="text-3xl lg:text-4xl font-black text-black">Three Tiers. One Goal: Your Fresh Start.</h2>
            <p className="text-black/60 text-sm max-w-2xl mx-auto leading-relaxed mt-1">
              All packages are prepared by licensed California LDA professionals and delivered within 48 hours of your completed intake form.
            </p>
          </div>

          <div className="flex justify-center gap-6 mb-8 mt-4 flex-wrap">
            <span className="text-xs text-black/50 font-semibold flex items-center gap-1"><i className="ri-arrow-up-line"></i> No kids, simple</span>
            <span className="text-xs text-black/30">────────────────</span>
            <span className="text-xs text-black/50 font-semibold flex items-center gap-1">Kids &amp; complex assets <i className="ri-arrow-down-line"></i></span>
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
                    type="button"
                    onClick={() => handleBuy(tier)}
                    disabled={buyingTier === tier.name}
                    className={`block w-full text-center py-4 text-sm font-black whitespace-nowrap cursor-pointer transition-colors disabled:opacity-60 ${tier.ctaClass}`}
                    style={{ borderRadius: '0' }}
                  >
                    {buyingTier === tier.name ? (
                      <span className="inline-flex items-center justify-center gap-2">
                        <i className="ri-loader-4-line animate-spin"></i>
                        Opening Checkout...
                      </span>
                    ) : (
                      <>{tier.ctaLabel} &rarr;</>
                    )}
                  </button>
                  <p className="text-center text-xs text-gray-400 mt-2">Secure checkout via Shopify</p>
                  {buyError && (
                    <p className="text-center text-xs text-red-500 mt-2">{buyError}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Compliance disclaimer */}
          <div className="mt-8 p-5 bg-gray-50 rounded-xl border border-gray-100 flex items-start gap-3">
            <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
              <i className="ri-information-line text-lg text-gray-400"></i>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              <strong className="text-gray-700">Important:</strong> We prepare your documents based on the information you provide. We are not a law firm and do not provide legal advice or represent you in court. The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072) in California. Most customers use this service to complete their filings quickly and correctly.
            </p>
          </div>

          {/* Satisfaction Guarantee */}
          <div className="mt-4 p-6 bg-[#f0fdf4] rounded-2xl border-2 border-dashed border-emerald-200">
            <div className="flex flex-col sm:flex-row items-center gap-6">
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
                  If we make an error in preparing your documents, we'll correct it at <strong>no additional charge</strong> — guaranteed. We stand behind every filing package we prepare. Your confidence in us matters more than anything.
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

          <div className="mt-5 bg-black rounded-2xl p-7 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-black text-white flex items-center gap-2"><i className="ri-bank-card-line text-[#00cfff]"></i> Pay Over Time</p>
              <p className="text-xs text-white/60 leading-relaxed">Starting as low as $42/month via Klarna, Shop Pay, and Affirm. No hidden fees.</p>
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
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Common Questions</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">Divorce FAQs</h2>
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
          <p className="text-white font-black text-3xl lg:text-4xl max-w-2xl leading-tight">Pay $8,500 to an attorney. Or pay $1,799 to us. Either way, the paperwork needs to get done.</p>
          <p className="text-gray-400 text-sm max-w-md leading-relaxed">
            Same forms. Same outcome. The only difference is how much money you keep.
          </p>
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

export default DivorcessPage;
