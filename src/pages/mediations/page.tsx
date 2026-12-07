import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import StickyServiceCTA from '@/components/feature/StickyServiceCTA';
import Footer from '@/components/feature/Footer';
import { useAuth } from '@/hooks/useAuth';
import { checkoutGenieIdGuard, createGenieCart, findShopifyVariantByHandle, openShopifyProductWithGenie, handleCheckoutGuard } from '@/lib/genie-checkout';

const stats = [
  { value: '$499', label: 'Starting price' },
  { value: '90%', label: 'Disputes resolved in mediation' },
  { value: '48 hrs', label: 'Document turnaround' },
  { value: '100s', label: 'Californians helped' },
];

const benefits = [
  { icon: 'ri-money-dollar-circle-line', title: 'Far cheaper than going to court', desc: 'Litigation can cost tens of thousands. Mediation resolves disputes in a fraction of the time and cost.' },
  { icon: 'ri-shake-hands-line', title: 'Both sides stay in control', desc: 'Unlike a judge\'s ruling, mediation lets both parties shape the outcome. You agree — or you don\'t.' },
  { icon: 'ri-lock-line', title: 'Completely confidential', desc: 'Everything discussed in mediation stays private. No public court record, no airing of grievances.' },
  { icon: 'ri-heart-line', title: 'Better for ongoing relationships', desc: 'Whether it\'s co-parenting, a business dispute, or a landlord-tenant issue — mediation preserves the relationship.' },
];

const useCases = [
  { icon: 'ri-parent-line', title: 'Divorce & Co-Parenting', desc: 'Custody arrangements, parenting plans, and asset division — resolved without a courtroom battle.' },
  { icon: 'ri-building-line', title: 'Landlord & Tenant Disputes', desc: 'Security deposits, lease violations, move-out terms — settled quickly and professionally.' },
  { icon: 'ri-briefcase-line', title: 'Business & Contract Disputes', desc: 'Partnership disagreements, contract breaches, and business separations handled with discretion.' },
  { icon: 'ri-group-line', title: 'Family & Inheritance Disputes', desc: 'Estate disagreements and family conflicts resolved with a neutral third party guiding the process.' },
];

const steps = [
  { num: '01', title: 'Complete a Short Intake', desc: 'Answer a few simple questions about your situation. Most clients finish in under 3 minutes.' },
  { num: '02', title: 'We Structure Your Agreement', desc: 'We organize everything into a clear, complete agreement — no legal jargon, no confusion, no unnecessary delays.' },
  { num: '03', title: 'Review and Finalize', desc: 'You review the documents and move forward with confidence. Court-ready and delivered within 48 hours.' },
  { num: '04', title: 'Sign & Move Forward', desc: 'Both parties review and sign. We provide notarization guidance and court filing instructions where applicable.' },
];

const testimonials = [
  { initials: 'F.A.', city: 'San Diego, CA', quote: 'My ex and I agreed on everything but needed it in writing. The Simple Agreement package had our documents ready in 36 hours. Saved us both from paying attorneys $5,000 each.', service: 'Simple Agreement' },
  { initials: 'N.C.', city: 'Sacramento, CA', quote: 'Business partner dispute. We were heading to court. The Guided Mediation package helped us structure the agreement and document everything properly. We settled without a fight.', service: 'Guided Mediation' },
  { initials: 'V.S.', city: 'Irvine, CA', quote: 'Complex custody situation with multiple issues. The Full Resolution Support package covered everything — parenting plan, asset division, stipulated judgment. Incredibly thorough.', service: 'Full Resolution Support' },
];

const comparisonRows = [
  { item: 'Mediation Settlement Agreement', us: true, attorney: true },
  { item: 'Confidentiality Agreement', us: true, attorney: true },
  { item: 'Parenting Plan Documentation', us: true, attorney: true },
  { item: 'Asset Division Framework', us: true, attorney: true },
  { item: 'Stipulated Judgment Prep', us: true, attorney: true },
  { item: 'Court Filing Service', us: true, attorney: true },
  { item: 'Flat Fee Pricing', us: true, attorney: false },
  { item: '48-Hour Turnaround', us: true, attorney: false },
  { item: 'No Hourly Billing', us: true, attorney: false },
];

const tiers = [
  {
    name: 'Simple Agreement',
    tagline: '"We already agree — we just need it in writing."',
    price: '$499',
    bnpl: '~$42/mo with Klarna',
    bestFor: 'Parties who have reached an agreement and need it properly documented',
    items: ['Settlement agreement drafting', 'Standard legal clauses', 'Court-ready formatting', 'Filing guidance', '48-hour turnaround'],
    retail: '$750',
    savings: 'You save $251 — 33% off',
    ctaLabel: 'Start Mediation Intake',
    highlight: false,
    badge: null,
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/products/mediation-agreement',
    borderClass: 'border-black/20',
    badgeBg: '',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    icon: '📝',
  },
  {
    name: 'Guided Mediation',
    tagline: '"We need help structuring the agreement."',
    price: '$799',
    bnpl: '~$67/mo with Klarna',
    bestFor: 'Parties who need help organizing key issues and structuring a fair agreement',
    items: ['Everything in Simple Agreement', 'Mediation-style guidance', 'Help organizing key issues', 'Written support', 'Clear terms for both parties'],
    retail: '$1,200',
    savings: 'You save $401 — 33% off',
    ctaLabel: 'Start Mediation Intake',
    highlight: true,
    badge: 'Most Popular — Best Value',
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/products/mediation',
    borderClass: 'border-black',
    badgeBg: 'bg-black text-white',
    ctaClass: 'bg-black text-white hover:bg-gray-800',
    icon: '🤝',
  },
  {
    name: 'Full Resolution Support',
    tagline: '"This is more complex — we want full support."',
    price: '$1,297',
    bnpl: '~$109/mo with Klarna',
    bestFor: 'Complex disputes involving multiple issues requiring hands-on support',
    items: ['Everything in Guided Mediation', 'Multi-issue structuring', 'Priority handling', 'More hands-on support', 'Faster turnaround'],
    retail: '$1,950',
    savings: 'You save $653 — 33% off',
    ctaLabel: 'Start Mediation Intake',
    highlight: false,
    badge: null,
    shopifyUrl: 'https://puzzfn-jt.myshopify.com/products/mediation-full-resolution',
    borderClass: 'border-black/20',
    badgeBg: '',
    ctaClass: 'border-2 border-black text-black hover:bg-black hover:text-white',
    icon: '⚖️',
  },
];

const faqs = [
  { q: 'Is this legal advice?', a: 'No. We are a licensed Legal Document Assistant (LDA) and provide document preparation and guidance based on your input. For legal advice, consult a licensed attorney.' },
  { q: 'Can this be used for different types of disputes?', a: 'Yes. Mediation-style agreements can be used for divorce, business matters, and other disputes where both parties are willing to reach an agreement.' },
  { q: 'How long does it take?', a: 'Most agreements are prepared within 48 hours after receiving your completed intake.' },
  { q: 'Is a mediation agreement legally binding?', a: 'Yes — once both parties sign a properly drafted mediation settlement agreement, it is legally binding. In some cases, it can also be submitted to a court for a judge\'s signature, making it a court order.' },
  { q: 'Do I need an attorney?', a: 'Not necessarily. For many disputes — especially divorce, co-parenting, and landlord-tenant issues — this process can be completed without attorneys. We prepare all the documentation so the agreement is legally sound and court-ready.' },
  { q: 'What if we can\'t reach a full agreement?', a: 'If you don\'t reach a full agreement, you\'re not locked in. You can still pursue other legal options. However, partial agreements can still be documented and honored.' },
];

const MediationsPage = () => {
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
            { key: 'Case Type', value: 'Mediation' },
            { key: 'Selected Package', value: tier.name },
          ],
        },
      ],
      attributes: [
        { key: 'Case Type', value: 'Mediation' },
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
        serviceName="Mediation Document Preparation"
        startingPrice="$499"
        packageAnchor="#packages"
      />

      {/* ── HERO ── */}
      <div className="w-full pt-[88px]">
        <div className="max-w-5xl mx-auto px-6 lg:px-10 py-16 flex flex-col lg:flex-row items-center gap-12">
          <div className="flex-1 flex flex-col gap-6">
            <p className="text-black/60 text-sm font-semibold tracking-widest uppercase">Mediation Document Preparation</p>
            <h1 className="text-4xl lg:text-6xl font-black text-black leading-tight">
              Resolve Your Dispute Without Going to Court
            </h1>
            <p className="text-black/70 text-base leading-relaxed max-w-xl">
              We help both parties create clear, fair agreements — without expensive attorneys, confusion, or drawn-out conflict.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="#packages" className="bg-black text-white font-bold px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-sm" style={{ borderRadius: '0' }}>
                Start Mediation Intake &darr;
              </a>
              <a href="/contact-us" className="bg-white text-black font-bold px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors text-sm border-2 border-white" style={{ borderRadius: '0' }}>
                Ask Us a Question
              </a>
            </div>
            <div className="flex flex-wrap gap-4 mt-2">
              {['California Licensed & Bonded', 'Flat-Fee Pricing', 'Fast Turnaround'].map((b) => (
                <span key={b} className="flex items-center gap-1.5 text-xs font-bold text-black/70">
                  <i className="ri-check-line text-black font-black"></i> {b}
                </span>
              ))}
            </div>
            <p className="text-xs text-black/40 mt-1">Most clients complete intake in under 3 minutes</p>
          </div>
          <div className="flex-shrink-0 w-full max-w-xs lg:max-w-sm">
            <div className="w-full h-72 lg:h-80 rounded-2xl overflow-hidden border-4 border-white/60">
              <img
                src="https://readdy.ai/api/search-image?query=two%20professional%20people%20shaking%20hands%20across%20a%20table%20in%20a%20bright%20modern%20conference%20room%2C%20neutral%20mediator%20present%2C%20calm%20and%20resolved%20atmosphere%2C%20natural%20light%2C%20clean%20minimal%20setting%2C%20professional%20business%20attire%2C%20high%20quality%20photography&width=600&height=500&seq=mediation-hero-1&orientation=portrait"
                alt="Mediation Document Preparation"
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

      {/* ── WHY MEDIATION ── */}
      <div className="w-full px-6 lg:px-10 py-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Why Mediation</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">You Don&apos;t Need a Court Battle to Move Forward</h2>
            <p className="text-black/60 text-sm max-w-2xl leading-relaxed">
              Disputes are stressful enough. Whether it&apos;s a divorce, business disagreement, or financial issue — most people don&apos;t want a long, expensive legal fight. But figuring out how to properly structure an agreement on your own can feel overwhelming. That&apos;s where we help.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {benefits.map((b) => (
              <div key={b.title} className="bg-white rounded-2xl border border-white/60 p-6 flex gap-4">
                <div className="w-11 h-11 flex items-center justify-center rounded-full bg-black/10 flex-shrink-0">
                  <i className={`${b.icon} text-black text-xl`}></i>
                </div>
                <div>
                  <h3 className="text-sm font-black text-black mb-1">{b.title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── USE CASES ── */}
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Who We Help</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">A Clear Path to Resolution</h2>
            <p className="text-black/60 text-sm max-w-2xl leading-relaxed">We guide you through structuring a fair, complete agreement that works for both sides — so you can move forward with clarity and confidence. No legal jargon. No confusion. No unnecessary delays.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {useCases.map((u) => (
              <div key={u.title} className="bg-white rounded-2xl border border-white/60 p-6 flex flex-col gap-3">
                <div className="w-11 h-11 flex items-center justify-center rounded-full bg-black/10">
                  <i className={`${u.icon} text-black text-xl`}></i>
                </div>
                <h3 className="text-sm font-black text-black">{u.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{u.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── US vs LITIGATION COMPARISON ── */}
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">The Obvious Choice</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">Mediation vs. Going to Court</h2>
            <p className="text-black/60 text-sm max-w-xl leading-relaxed">Same legal outcome. A fraction of the cost, time, and stress.</p>
          </div>
          <div className="bg-white rounded-2xl overflow-hidden border-2 border-black/10">
            <div className="grid grid-cols-3 bg-black text-white text-xs font-black uppercase tracking-widest">
              <div className="p-4">What You Get</div>
              <div className="p-4 text-center text-[#00cfff]">The Mediation</div>
              <div className="p-4 text-center text-white/40">Litigation</div>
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
                <span className="text-2xl font-black text-black">$799</span>
                <div className="text-xs text-gray-400 mt-0.5">flat fee</div>
              </div>
              <div className="p-5 text-center">
                <span className="text-2xl font-black text-red-400 line-through">$15,000+</span>
                <div className="text-xs text-gray-400 mt-0.5">avg. litigation cost</div>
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
            <h2 className="text-3xl lg:text-4xl font-black text-black">How It Works</h2>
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
            <span className="text-xs font-black tracking-[0.2em] uppercase text-white/40">You Don&apos;t Have to Figure This Out Alone</span>
            <h2 className="text-3xl font-black text-white leading-tight">You Don&apos;t Have to Figure This Out Alone</h2>
            <p className="text-white/70 text-sm leading-relaxed">
              We&apos;ve helped hundreds of Californians create clear agreements without unnecessary stress or cost.
            </p>
            <p className="text-white/70 text-sm leading-relaxed">
              Our goal is simple: Make the process easier, faster, and more affordable. As a licensed Legal Document Assistant (LDA #2018007072), we make sure whatever you agree to is properly documented, legally sound, and ready to sign or file.
            </p>
            <div className="flex flex-col gap-2 mt-2">
              {['Mediation Settlement Agreements — court-ready and enforceable', 'Confidentiality Agreements to protect both parties', 'Parenting plans, asset division, and business dissolution docs', 'Stipulated judgments and post-mediation modification forms'].map((item) => (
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
                src="https://readdy.ai/api/search-image?query=neatly%20organized%20mediation%20settlement%20agreement%20documents%20on%20a%20clean%20white%20desk%2C%20professional%20legal%20paperwork%2C%20pen%20ready%20to%20sign%2C%20bright%20clean%20minimal%20setting%2C%20calm%20and%20resolved%20atmosphere%2C%20high%20quality%20photography&width=500&height=400&seq=mediation-docs-1&orientation=landscape"
                alt="Mediation Document Preparation"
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
            <p className="text-white font-black text-xl">The Longer This Drags On, the More It Costs Everyone.</p>
            <p className="text-white/50 text-sm">Most clients complete intake in under 3 minutes. Get your agreement structured and move forward.</p>
          </div>
          <a href="#packages" className="bg-[#00cfff] text-black font-black px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm flex-shrink-0" style={{ borderRadius: '0' }}>
            Start Mediation Intake &darr;
          </a>
        </div>
      </div>

      {/* ── PACKAGES ── */}
      <div id="packages" className="w-full px-6 lg:px-10 py-16 scroll-mt-24">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8 text-center">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">Choose Your Package</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">Choose the Level of Support You Need</h2>
            <p className="text-black/60 text-sm max-w-2xl mx-auto leading-relaxed mt-1">
              Flat-fee pricing. No surprises. All packages prepared by licensed California LDA professionals.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {tiers.map((tier) => (
              <div key={tier.name} className={`h-full bg-white rounded-2xl overflow-hidden flex flex-col border-2 transition-all ${tier.borderClass} ${tier.highlight ? 'lg:scale-105' : ''}`}>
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

          <div className="mt-8 bg-black rounded-2xl p-7 grid grid-cols-1 md:grid-cols-3 gap-6">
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
            <h2 className="text-3xl lg:text-4xl font-black text-black">Mediation FAQs</h2>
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
          <p className="text-white/50 text-xs font-black tracking-widest uppercase">Ready to Move Forward?</p>
          <p className="text-white font-black text-3xl lg:text-4xl max-w-2xl leading-tight">Ready to Move Forward?</p>
          <p className="text-gray-400 text-sm max-w-md leading-relaxed">No commitment required to begin. Most clients complete intake in under 3 minutes.</p>
          <div className="flex flex-col sm:flex-row gap-3 mt-2">
            <a href="#packages" className="bg-[#00cfff] text-black font-bold px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm" style={{ borderRadius: '0' }}>
              Start Mediation Intake &uarr;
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

export default MediationsPage;
