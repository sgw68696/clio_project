const tiers = [
  {
    emoji: '✨',
    name: 'Starter',
    tagline: '"I just need the paperwork done."',
    price: '$1,299',
    bnpl: '~$103/mo with Klarna',
    bestFor: 'Uncontested divorce, no kids, simple assets',
    items: [
      'Full divorce document preparation',
      'California court-compliant forms',
      'Step-by-step filing instructions',
      'Email support',
      'Document review (1 round)',
      '48-hr turnaround',
    ],
    retail: '$1,899',
    savings: 'You save $600 — 32% off',
    ctaLabel: 'Get Started',
    highlight: false,
    badge: null,
    accentColor: 'border-gray-200',
    ctaClass: 'border-2 border-[#111] text-[#111] hover:bg-[#111] hover:text-white',
  },
  {
    emoji: '🧞',
    name: 'Confident',
    tagline: '"I want full support throughout."',
    price: '$1,799',
    bnpl: '~$143/mo with Klarna',
    bestFor: 'Uncontested divorce, property or debt to divide',
    items: [
      'Everything in Starter',
      'Priority document review (2 rounds)',
      'Phone & email support',
      'Filing assistance walkthrough',
      'Spousal support worksheet',
      'Property division checklist',
    ],
    retail: '$2,599',
    savings: 'You save $800 — 31% off',
    ctaLabel: 'Start With Confident',
    highlight: true,
    badge: 'Most Popular — Best Value',
    accentColor: 'border-[#00cfff]',
    ctaClass: 'bg-[#003d52] text-white hover:bg-[#005570]',
  },
  {
    emoji: '👑',
    name: 'VIP',
    tagline: '"White-glove service, start to finish."',
    price: '$2,499',
    bnpl: '~$199/mo with Klarna',
    bestFor: 'Complex divorces, children, or high-asset situations',
    items: [
      'Everything in Confident',
      'Dedicated case coordinator',
      'Unlimited document revisions',
      'Court filing on your behalf',
      'Post-filing support',
      'Judgment review & finalization',
    ],
    retail: '$3,299',
    savings: 'You save $800 — 24% off',
    ctaLabel: 'Go VIP',
    highlight: false,
    badge: null,
    accentColor: 'border-[#FFB830]',
    ctaClass: 'bg-[#FFB830] text-[#1A1A2A] hover:bg-[#e0a020]',
  },
];

const BundlesSection = () => {
  return (
    <section className="w-full bg-[#f0fbff] py-24 px-6 lg:px-10">
      <div className="max-w-6xl mx-auto flex flex-col gap-12">
        {/* Header */}
        <div className="flex flex-col gap-3 max-w-3xl">
          <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">Pricing</span>
          <h2 className="text-4xl lg:text-5xl font-black text-[#111] leading-tight">
            Choose Your Package.{' '}
            <span className="text-[#00cfff]">Your Genie Gets to Work Immediately.</span>
          </h2>
          <p className="text-gray-500 text-base leading-relaxed">
            Three options. All prepared by licensed California LDA professionals. All delivered within 48 hours of your completed intake form.
          </p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {tiers.map((tier) => (
            <div
              key={tier.name}
              className={`bg-white rounded-2xl overflow-hidden flex flex-col border-2 transition-all ${tier.accentColor} ${tier.highlight ? 'lg:scale-105' : ''}`}
            >
              {tier.badge && (
                <div className="bg-[#00cfff] text-white text-xs font-black tracking-widest uppercase text-center py-2.5">
                  ⭐ {tier.badge}
                </div>
              )}
              <div className="p-7 flex flex-col gap-2">
                <div className="text-3xl mb-1">{tier.emoji}</div>
                <div className="text-2xl font-black text-[#111]">{tier.name}</div>
                <div className="text-xs text-gray-400 italic mb-2">{tier.tagline}</div>
                <div className="text-5xl font-black text-[#111] leading-none">{tier.price}</div>
                <div className="text-xs text-gray-400 mt-1">One-time flat fee</div>
                <div className="inline-block text-xs font-bold text-[#00cfff] bg-[#e0f9ff] px-3 py-1 rounded-full mt-1 w-fit">{tier.bnpl}</div>
              </div>

              <div className="h-px bg-gray-100 mx-7"></div>

              <div className="p-7 flex-1 flex flex-col gap-4">
                <div className="text-xs font-black tracking-widest uppercase text-gray-400">Best for: {tier.bestFor}</div>
                <ul className="flex flex-col gap-2">
                  {tier.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-gray-600">
                      <span className="text-[#00cfff] font-black flex-shrink-0 mt-0.5">✓</span>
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
                <a
                  href={`/checkout?plan=${tier.name.toLowerCase()}`}
                  className={`block text-center py-3.5 rounded-full text-sm font-black whitespace-nowrap cursor-pointer transition-colors ${tier.ctaClass}`}
                >
                  {tier.ctaLabel} &rarr;
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Reassurance strip */}
        <div className="bg-[#00cfff] rounded-2xl p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-black text-[#003d52]">💳 Pay Over Time</p>
            <p className="text-xs text-[#003d52]/70 leading-relaxed">Starting as low as $103/month via Klarna, Shop Pay, and Affirm. No hidden fees.</p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-black text-[#003d52]">🔒 What Happens After You Order?</p>
            <p className="text-xs text-[#003d52]/70 leading-relaxed">You&apos;ll receive a secure intake form within 24 hours. Documents ready within 48 hours of completed intake.</p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-black text-[#003d52]">❓ Not Sure Which Package?</p>
            <p className="text-xs text-[#003d52]/70 leading-relaxed">Chat with us before you order. We&apos;re available 24/7 and we&apos;ll never push you into a package you don&apos;t need.</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BundlesSection;
