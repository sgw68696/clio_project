import { useState } from 'react';
import BulkRequestModal from './BulkRequestModal';

interface EvictionPlan {
  id: string;
  name: string;
  price: string;
  tagline: string;
  popular: boolean;
  features: string[];
  cta: string;
}

const EVICTION_PLANS: EvictionPlan[] = [
  {
    id: 'basic',
    name: "Eviction — Genie, Let's Get Started",
    price: '$499',
    tagline: 'Documents prepared and ready to file',
    popular: false,
    features: [
      'Document preparation',
      'Notice to Quit',
      'Unlawful Detainer forms',
      'Filing instructions',
    ],
    cta: 'Start Eviction Assistant',
  },
  {
    id: 'fast-track',
    name: 'Eviction — Genie Take This Off My Hands',
    price: '$899',
    tagline: 'Most landlords choose this to avoid delays',
    popular: true,
    features: [
      "Everything in Eviction — Genie, Let's Get Started",
      'Reviewed for accuracy',
      'Priority preparation',
      '24–48 hour turnaround',
      'Step-by-step guidance',
    ],
    cta: 'Start Eviction Assistant',
  },
  {
    id: 'priority',
    name: 'Eviction — Genie VIP',
    price: '$1,499',
    tagline: 'Full-service handling from start to finish',
    popular: false,
    features: [
      'Everything in Eviction — Genie Take This Off My Hands',
      'Priority handling',
      'Direct support',
      'Faster turnaround',
    ],
    cta: 'Start Eviction Assistant',
  },
];

const BULK_OPTIONS = [
  {
    id: 'bulk-3',
    cases: 3,
    total: '$2,400',
    perCase: '$800 per case',
    savings: 'Save $297 vs. individual pricing',
  },
  {
    id: 'bulk-5',
    cases: 5,
    total: '$3,750',
    perCase: '$750 per case',
    savings: 'Save $745 vs. individual pricing',
  },
];

const EvictionPricingSection = () => {
  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  return (
    <>
      {bulkModalOpen && <BulkRequestModal onClose={() => setBulkModalOpen(false)} />}
      {/* ── PRICING SECTION ── */}
      <section id="eviction-pricing" className="w-full bg-white py-24 px-6 lg:px-10">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs font-black tracking-widest text-[#00cfff] uppercase mb-4">For Landlords — Transparent Pricing</p>
            <h2 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
              Eviction Document Packages for Landlords
            </h2>
            <p className="text-base text-gray-500 max-w-xl mx-auto leading-relaxed">
              Flat-rate pricing. No hourly billing. No surprises. Documents ready in 24–48 hours.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            {EVICTION_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`relative rounded-2xl flex flex-col transition-transform ${
                  plan.popular
                    ? 'bg-gray-900 text-white border-2 border-[#00cfff] md:-translate-y-6 md:scale-[1.04]'
                    : 'bg-[#f9fafb] text-gray-900 border border-gray-100'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#00cfff] text-gray-900 text-xs font-black px-5 py-1.5 rounded-full whitespace-nowrap">
                    Most Popular
                  </div>
                )}

                <div className="p-8 flex flex-col flex-1">
                  <h3 className={`text-lg font-black mb-1 ${plan.popular ? 'text-white' : 'text-gray-900'}`}>
                    {plan.name}
                  </h3>

                  {plan.popular ? (
                    <p className="text-xs mb-5 leading-snug text-[#00cfff] font-bold">
                      {plan.tagline}
                    </p>
                  ) : (
                    <p className="text-xs mb-5 leading-snug text-gray-400">
                      {plan.tagline}
                    </p>
                  )}

                  {plan.popular && (
                    <div className="mb-5 bg-[#00cfff]/20 border border-[#00cfff]/40 rounded-lg px-4 py-3 flex items-center gap-2">
                      <span className="text-base">⚡</span>
                      <span className="text-sm font-black text-[#00cfff] tracking-tight">24–48 Hour Turnaround</span>
                    </div>
                  )}

                  <div className="mb-6">
                    <span className={`text-4xl font-black ${plan.popular ? 'text-white' : 'text-gray-900'}`}>
                      {plan.price}
                    </span>
                    <span className={`text-sm ml-1 ${plan.popular ? 'text-white/50' : 'text-gray-400'}`}>flat rate</span>
                  </div>

                  <ul className="flex flex-col gap-3 mb-8 flex-1">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm">
                        <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <i className={`ri-check-line text-base font-black ${plan.popular ? 'text-[#00cfff]' : 'text-emerald-500'}`}></i>
                        </div>
                        <span className={plan.popular ? 'text-white/80' : 'text-gray-600'}>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <a
                    href="/eviction-quiz"
                    className={`block w-full text-center font-black text-sm py-3.5 rounded-md whitespace-nowrap cursor-pointer transition-all ${
                      plan.popular
                        ? 'bg-[#00cfff] text-gray-900 hover:bg-[#00b8e6]'
                        : 'bg-gray-900 text-white hover:bg-gray-800'
                    }`}
                  >
                    {plan.cta}
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Compliance disclaimer */}
          <div className="mt-10 p-5 bg-gray-50 rounded-xl border border-gray-100 flex items-start gap-3">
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
        </div>
      </section>

      {/* ── BULK PRICING SECTION ── */}
      <section className="w-full bg-[#f9fafb] py-20 px-6 lg:px-10 border-t border-gray-100">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs font-black tracking-widest text-[#00cfff] uppercase mb-4">For Property Managers</p>
            <h2 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
              Managing Multiple Units? Save Time on Every Case
            </h2>
            <p className="text-base text-gray-500 max-w-2xl mx-auto leading-relaxed">
              Property managers handling multiple evictions can access discounted pricing and priority turnaround.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            {BULK_OPTIONS.map((option) => (
              <div
                key={option.id}
                className="bg-white rounded-2xl border border-gray-200 p-8 flex flex-col gap-4 relative overflow-hidden"
              >
                {/* Subtle accent */}
                <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-[#00cfff]/5 -translate-y-10 translate-x-10 pointer-events-none" />

                <div className="flex items-start justify-between relative z-10">
                  <div>
                    <p className="text-xs font-black tracking-widest text-[#00cfff] uppercase mb-1">
                      {option.cases} Cases
                    </p>
                    <p className="text-4xl font-black text-gray-900 leading-none">{option.total}</p>
                    <p className="text-sm text-gray-500 mt-1 font-semibold">{option.perCase}</p>
                  </div>
                  <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-[#00cfff]/10 flex-shrink-0">
                    <i className="ri-building-2-line text-xl text-[#00cfff]"></i>
                  </div>
                </div>

                <div className="h-px bg-gray-100 relative z-10" />

                <div className="flex flex-col gap-2 relative z-10">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <i className="ri-check-line text-emerald-500 font-black"></i>
                    Priority handling included
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <i className="ri-check-line text-emerald-500 font-black"></i>
                    24–48 hour turnaround per case
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <i className="ri-check-line text-emerald-500 font-black"></i>
                    All California court-required forms
                  </div>
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-600 mt-1">
                    <i className="ri-arrow-down-line text-emerald-500"></i>
                    {option.savings}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Premium CTA block */}
          <div className="bg-gray-900 rounded-2xl p-8 lg:p-10 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="flex flex-col gap-3 text-center lg:text-left">
              <p className="text-white font-black text-xl leading-tight">
                Ready to streamline your eviction process?
              </p>
              <p className="text-white/60 text-sm leading-relaxed max-w-md">
                Get in touch and we'll set up your bulk access with priority handling on every case. Fast turnaround so you can move forward without delays.
              </p>
              <div className="flex flex-wrap gap-4 justify-center lg:justify-start mt-1">
                <div className="flex items-center gap-1.5 text-xs text-white/50">
                  <i className="ri-shield-check-line text-[#00cfff]"></i>
                  LDA #2018007072
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white/50">
                  <i className="ri-time-line text-[#00cfff]"></i>
                  Priority Turnaround
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white/50">
                  <i className="ri-map-pin-line text-[#00cfff]"></i>
                  All of California
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-3 flex-shrink-0">
              <button
                onClick={() => setBulkModalOpen(true)}
                className="bg-[#00cfff] text-gray-900 font-black text-sm px-10 py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] hover:scale-[1.02] transition-all"
              >
                Request Bulk Access
              </button>
              <p className="text-xs text-white/30">We'll respond within 24 hours</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default EvictionPricingSection;
