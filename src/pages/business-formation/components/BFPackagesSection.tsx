import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';


const ENTITY_OPTIONS = [
  { value: 'llc', label: 'LLC', desc: 'Limited Liability Company' },
  { value: 'scorp', label: 'S-Corp', desc: 'S-Corporation' },
  { value: 'soleprop', label: 'Sole Prop', desc: 'Sole Proprietorship / DBA' },
  { value: 'ccorp', label: 'C-Corp', desc: 'C-Corporation' },
];

const STATIC_PACKAGES = [
  {
    tier: 'foundation' as const,
    name: "Business Formation — Genie, Let's Get Started",
    price: '$399',
    tagline: 'For simple setups',
    desc: 'Everything you need to get your business legally formed and ready to operate.',
    items: [
      'Core formation documents prepared',
      'Operating Agreement or Bylaws',
      'Registered Agent designation',
      'EIN application guidance',
      'Step-by-step filing instructions',
      '48-hour turnaround',
    ],
    cta: 'Start My Setup',
    highlight: false,
    badge: null,
  },
  {
    tier: 'fullbuild' as const,
    name: 'Business Formation — Genie Take This Off My Hands',
    price: '$649',
    tagline: 'Most popular — best value',
    desc: 'We prepare and file everything for you. Done correctly with no stress.',
    items: [
      "Everything in Business Formation — Genie, Let's Get Started",
      'State filing service — we file for you',
      'Statement of Information',
      'Banking & Initial Resolutions',
      'Business license checklist',
      'Priority support',
    ],
    cta: 'Let Us Handle It',
    highlight: true,
    badge: 'MOST POPULAR',
  },
  {
    tier: 'empire' as const,
    name: 'Business Formation — Genie VIP',
    price: '$999',
    tagline: 'For advanced businesses',
    desc: 'For multi-member businesses, S-Corp elections, and complex structures that need everything done right.',
    items: [
      'Everything in Business Formation — Genie Take This Off My Hands',
      'S-Corp Election (Form 2553)',
      'Multi-member Operating Agreement',
      'Buy-Sell Agreement template',
      'Membership Certificates',
      'Priority 24-hr turnaround',
    ],
    cta: 'Start My Setup',
    highlight: false,
    badge: null,
  },
];

type TierKey = 'foundation' | 'fullbuild' | 'empire' | null;
type EntityKey = 'llc' | 'scorp' | 'soleprop' | 'ccorp';

interface BFPackagesSectionProps {
  onStartQuiz: () => void;
  selectedTier?: TierKey;
}

const BFPackagesSection = ({ onStartQuiz, selectedTier }: BFPackagesSectionProps) => {
  // One entity selection per tier card
  const [entitySelections, setEntitySelections] = useState<Record<string, EntityKey>>({
    foundation: 'llc',
    fullbuild: 'llc',
    empire: 'scorp',
  });

  // Pre-fill entity from quiz result in sessionStorage
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('bf_quiz_result');
      if (stored) {
        const res = JSON.parse(stored) as { entity: string };
        const validEntities: EntityKey[] = ['llc', 'scorp', 'soleprop', 'ccorp'];
        if (validEntities.includes(res.entity as EntityKey)) {
          setEntitySelections((prev) => ({
            ...prev,
            foundation: res.entity as EntityKey,
            fullbuild: res.entity as EntityKey,
            empire: res.entity as EntityKey,
          }));
        }
      }
    } catch { /* ignore */ }
  }, []);

  const setEntity = (tier: string, entity: EntityKey) => {
    setEntitySelections((prev) => ({ ...prev, [tier]: entity }));
  };

  const buildCheckoutUrl = (tier: string) => {
    const entity = entitySelections[tier];
    // Route through our checkout page so quiz summary is shown
    const params = new URLSearchParams({ plan: tier, entity });
    return `/business-formation-checkout?${params.toString()}`;
  };

  return (
    <section id="packages" className="w-full bg-[#f8f8f6] px-6 lg:px-16 py-20 scroll-mt-24">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col gap-3 mb-4 text-center">
          <span className="text-xs font-black tracking-[0.2em] uppercase text-black/40">Choose Your Package</span>
          <h2 className="text-3xl lg:text-4xl font-black text-black">
            Three Packages. One for Every Situation.
          </h2>
          <p className="text-sm text-gray-500 max-w-xl mx-auto leading-relaxed">
            Select your entity type and service level — we prepare your documents based on what you choose.
          </p>
          <button
            onClick={onStartQuiz}
            className="mx-auto mt-1 mb-12 text-sm font-black text-black underline underline-offset-4 cursor-pointer hover:text-[#00cfff] transition-colors whitespace-nowrap"
          >
            Not sure which entity? Take the 60-sec quiz →
          </button>
        </div>

        {/* Quiz result callout */}
        {selectedTier && (
          <div className="mb-8 flex items-center gap-3 bg-[#00cfff]/10 border border-[#00cfff]/30 rounded-xl px-5 py-4">
            <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
              <i className="ri-arrow-down-circle-line text-black text-lg"></i>
            </div>
            <p className="text-sm text-black font-semibold leading-snug">
              Based on your quiz responses, many people in similar situations consider the{' '}
              <strong>{STATIC_PACKAGES.find(p => p.tier === selectedTier)?.name}</strong> package.{' '}
              <span className="font-normal text-black/60">This is general information only — the final choice is yours.</span>
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {STATIC_PACKAGES.map((pkg) => {
            const isSuggested = selectedTier === pkg.tier;
            const selectedEntity = entitySelections[pkg.tier];
            const checkoutUrl = buildCheckoutUrl(pkg.tier);

            return (
              <div
                key={pkg.name}
                className={`h-full bg-white rounded-2xl overflow-hidden flex flex-col border-2 transition-all ${
                  isSuggested
                    ? 'border-[#00cfff] ring-4 ring-[#00cfff]/20 lg:scale-y-105 lg:origin-bottom'
                    : pkg.highlight
                    ? 'border-black lg:scale-y-105 lg:origin-bottom'
                    : 'border-gray-100'
                }`}
              >
                {/* Badge */}
                {isSuggested ? (
                  <div className="bg-[#00cfff] text-black text-xs font-black tracking-widest uppercase text-center py-3">
                    ✦ SUGGESTED BASED ON YOUR ANSWERS
                  </div>
                ) : pkg.badge ? (
                  <div className="bg-black text-[#00cfff] text-xs font-black tracking-widest uppercase text-center py-3">
                    ⭐ {pkg.badge}
                  </div>
                ) : (
                  <div className="py-3" />
                )}

                {/* Header */}
                <div className="px-7 pt-2 pb-5 flex flex-col gap-2">
                  <h3 className="text-2xl font-black text-black">{pkg.name}</h3>
                  <p className="text-xs text-gray-400 font-semibold italic">{pkg.tagline}</p>
                  <div className="text-5xl font-black text-black leading-none mt-2">{pkg.price}</div>
                  <p className="text-xs text-gray-400 mt-1">One-time flat fee</p>
                </div>

                <div className="h-px bg-gray-100 mx-7" />

                {/* ── ENTITY TYPE SELECTOR ── */}
                <div className="px-7 pt-5 pb-4">
                  <p className="text-xs font-black text-black uppercase tracking-wide mb-2.5">
                    Step 1 — Select your entity type
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {ENTITY_OPTIONS.map((opt) => {
                      const isChosen = selectedEntity === opt.value;
                      return (
                        <button
                          key={opt.value}
                          onClick={() => setEntity(pkg.tier, opt.value as EntityKey)}
                          className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border-2 text-left cursor-pointer transition-all text-xs font-bold w-full ${
                            isChosen
                              ? 'border-black bg-black text-white'
                              : 'border-gray-200 bg-white text-gray-600 hover:border-gray-400'
                          }`}
                        >
                          <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                            isChosen ? 'border-[#00cfff] bg-[#00cfff]' : 'border-gray-300'
                          }`}>
                            {isChosen && <i className="ri-check-line text-black text-12px font-black"></i>}
                          </div>
                          <div>
                            <span className="font-black">{opt.label}</span>
                            <span className={`ml-1.5 font-normal text-14px ${isChosen ? 'text-white/60' : 'text-gray-400'}`}>
                              {opt.desc}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="h-px bg-gray-100 mx-7" />

                {/* Description */}
                <div className="px-7 pt-4 pb-3">
                  <p className="text-xs font-black text-black uppercase tracking-wide mb-2">
                    Step 2 — What's included
                  </p>
                  <p className="text-sm text-gray-500 leading-relaxed">{pkg.desc}</p>
                </div>

                {/* Features */}
                <div className="px-7 pb-5 flex-1">
                  <ul className="flex flex-col gap-2 mt-1">
                    {pkg.items.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-gray-600">
                        <i className="ri-check-line text-black font-black flex-shrink-0 mt-0.5"></i>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA */}
                <div className="px-7 pb-7">
                  {/* Selection summary pill */}
                  <div className={`mb-3 flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold ${
                    isSuggested ? 'bg-[#00cfff]/10 text-black' : 'bg-gray-50 text-gray-700'
                  }`}>
                    <i className="ri-check-double-line text-sm flex-shrink-0"></i>
                    <span>
                      {ENTITY_OPTIONS.find(e => e.value === selectedEntity)?.label} · {pkg.name} Package
                    </span>
                  </div>
                  <Link
                    to={checkoutUrl}
                    className={`block text-center py-4 text-sm font-black whitespace-nowrap cursor-pointer transition-colors ${
                      isSuggested
                        ? 'bg-[#00cfff] text-black hover:bg-black hover:text-white'
                        : pkg.highlight
                        ? 'bg-black text-white hover:bg-gray-800'
                        : 'border-2 border-black text-black hover:bg-black hover:text-white'
                    }`}
                    style={{ borderRadius: '0' }}
                  >
                    {pkg.cta} — {ENTITY_OPTIONS.find(e => e.value === selectedEntity)?.label} →
                  </Link>
                  <p className="text-center text-xs text-gray-400 mt-2">Secure checkout via Shopify</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Compliance disclaimer */}
        <div className="mt-8 p-5 bg-gray-50 rounded-xl border border-gray-100 flex items-start gap-3">
          <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
            <i className="ri-information-line text-lg text-gray-400"></i>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed">
            <strong className="text-gray-700">Important:</strong> We prepare your documents based on the entity type and package you select. We do not determine or recommend what you should choose. The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072) in California and does not provide legal, tax, or financial advice. All decisions are your responsibility.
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

        {/* Bottom note */}
        <div className="mt-5 bg-black rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-black text-white">Not sure which entity or package fits your situation?</p>
            <p className="text-xs text-white/50">Take the 60-second quiz to see common options based on situations similar to yours.</p>
          </div>
          <button
            onClick={onStartQuiz}
            className="flex items-center gap-2 bg-[#00cfff] text-black font-black text-sm px-6 py-3 whitespace-nowrap cursor-pointer hover:bg-white transition-colors flex-shrink-0"
            style={{ borderRadius: '0' }}
          >
            <i className="ri-questionnaire-line text-sm"></i>
            Take the Quiz
          </button>
        </div>
      </div>
    </section>
  );
};

export default BFPackagesSection;
