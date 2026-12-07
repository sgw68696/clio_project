import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';

const services = [
  {
    title: 'Divorces',
    slug: '/divorces',
    icon: 'ri-heart-line',
    priceFrom: '$1,799',
    hook: 'Your marriage is over. Your paperwork shouldn\'t take months.',
    problem: 'Attorneys charge $3,000–$15,000 for the same forms we prepare. Most divorces are uncontested. You don\'t need a lawyer. You need the right documents — done right.',
    outcome: 'We prepare every California divorce form, correctly, in 48 hours.',
    stats: [{ num: '$1,799', label: 'Starting price' }, { num: '48hrs', label: 'Turnaround' }, { num: '$0', label: 'Hidden fees' }],
    includes: [
      'Divorce Petition (FL-100) & Summons (FL-110)',
      'Marital Settlement Agreement (MSA)',
      'Financial Disclosure forms (FL-140, FL-142, FL-150)',
      'Parenting Plan & Custody Agreement',
      'Court filing service (Genie VIP tier)',
    ],
    tiers: [
      { name: "Genie, Let's Get Started", price: '$1,799', desc: 'Core divorce docs, no kids' },
      { name: 'Genie Take This Off My Hands', price: '$2,600', desc: 'Full support + property division' },
      { name: 'Genie VIP', price: '$3,400', desc: 'White-glove + court filing' },
    ],
    color: 'bg-[#00cfff]',
    image: 'https://readdy.ai/api/search-image?query=clean%20minimal%20flat%20lay%20of%20California%20divorce%20legal%20documents%20FL-100%20petition%20form%20on%20a%20white%20marble%20desk%20with%20a%20pen%20and%20wedding%20ring%20beside%20it%2C%20stark%20white%20background%2C%20professional%20overhead%20photography%2C%20high%20contrast%2C%20editorial%20style&width=700&height=500&seq=services-divorce-hormozi-1&orientation=landscape',
  },
  {
    title: 'Evictions',
    slug: '/evictions',
    icon: 'ri-home-line',
    priceFrom: '$399',
    hook: 'Non-paying tenant. Every day costs you money.',
    problem: 'California eviction law is brutal if you get the paperwork wrong. One mistake and you start over. Attorneys charge $2,000+ just to file. We do it for a flat fee.',
    outcome: 'We prepare every notice, complaint, and response — correctly, fast.',
    stats: [{ num: '$399', label: 'Starting price' }, { num: '48hrs', label: 'Turnaround' }, { num: '0', label: 'Mistakes allowed' }],
    includes: [
      '3-Day / 30-Day / 60-Day Notices',
      'Unlawful Detainer Complaint (UD-100)',
      'Summons (SUM-130) & Civil Case Cover Sheet',
      'Tenant Answer & Defense documentation',
      'Writ of Possession & Sheriff coordination docs',
    ],
    tiers: [
      { name: "Eviction — Genie, Let's Get Started", price: '$399', desc: 'Tenant: respond to UD' },
      { name: 'Eviction — Genie Take This Off My Hands', price: '$699', desc: 'Tenant: fight with confidence' },
      { name: 'Eviction — Genie VIP', price: '$999', desc: 'Tenant: maximum support' },
    ],
    color: 'bg-black',
    image: 'https://readdy.ai/api/search-image?query=California%20eviction%20notice%20legal%20document%20UD-100%20unlawful%20detainer%20form%20on%20a%20clean%20white%20desk%20with%20a%20key%20and%20envelope%2C%20minimal%20stark%20white%20background%2C%20professional%20overhead%20flat%20lay%20photography%2C%20high%20contrast%20editorial%20style&width=700&height=500&seq=services-eviction-hormozi-1&orientation=landscape',
  },
  {
    title: 'Mediations',
    slug: '/mediations',
    icon: 'ri-scales-line',
    priceFrom: '$499',
    hook: 'Court is expensive. Mediation is not.',
    problem: 'Litigation costs tens of thousands and takes years. Mediation resolves the same disputes in weeks — if you have the right documents. We prepare them.',
    outcome: 'Settlement agreements, confidentiality docs, and court-ready filings — 48 hours.',
    stats: [{ num: '$499', label: 'Starting price' }, { num: '48hrs', label: 'Turnaround' }, { num: '90%', label: 'Cheaper than court' }],
    includes: [
      'Mediation Settlement Agreement',
      'Confidentiality Agreement',
      'Parenting plans & asset division frameworks',
      'Stipulated judgment preparation',
      'Court filing service (select tiers)',
    ],
    tiers: [
      { name: 'The Agreement', price: '$499', desc: 'Core settlement docs' },
      { name: 'Guided Mediation', price: '$799', desc: 'Full mediation package' },
      { name: 'Full Resolution Support', price: '$1,297', desc: 'Everything + court filing' },
    ],
    color: 'bg-[#00cfff]',
    image: 'https://readdy.ai/api/search-image?query=two%20people%20shaking%20hands%20over%20a%20mediation%20settlement%20agreement%20document%20on%20a%20clean%20white%20conference%20table%2C%20minimal%20white%20background%2C%20professional%20overhead%20photography%2C%20high%20contrast%20editorial%20style%2C%20California%20legal%20document%20visible&width=700&height=500&seq=services-mediation-hormozi-1&orientation=landscape',
  },
  {
    title: 'Small Claims',
    slug: '/small-claims',
    icon: 'ri-money-dollar-circle-line',
    priceFrom: '$199',
    hook: 'Someone owes you money. Go get it.',
    problem: 'Most people never file because they don\'t know how. The SC-100 form alone confuses people into giving up. We handle the paperwork so you can focus on winning.',
    outcome: 'We prepare your claim, demand letter, and enforcement docs — flat fee.',
    stats: [{ num: '$199', label: 'Starting price' }, { num: '$12,500', label: 'Max you can claim' }, { num: '48hrs', label: 'Turnaround' }],
    includes: [
      'Plaintiff\'s Claim & Order (SC-100)',
      'Proof of Service form (POS-020)',
      'Demand letter (pre-filing)',
      'Court filing service (Small Claims — Genie Take This Off My Hands)',
      'Judgment enforcement docs (Small Claims — Genie VIP)',
    ],
    tiers: [
      { name: "Small Claims — Genie, Let's Get Started", price: '$199', desc: 'SC-100 + demand letter' },
      { name: 'Small Claims — Genie Take This Off My Hands', price: '$349', desc: 'Everything + court filing' },
      { name: 'Small Claims — Genie VIP', price: '$449', desc: 'Full case + enforcement docs' },
    ],
    color: 'bg-black',
    image: 'https://readdy.ai/api/search-image?query=California%20small%20claims%20court%20SC-100%20form%20with%20a%20dollar%20bill%20and%20gavel%20on%20a%20clean%20white%20marble%20desk%2C%20minimal%20stark%20white%20background%2C%20professional%20overhead%20flat%20lay%20photography%2C%20high%20contrast%20editorial%20style%2C%20bold%20and%20direct%20composition&width=700&height=500&seq=services-smallclaims-hormozi-1&orientation=landscape',
  },
  {
    title: 'Business Formation',
    slug: '/business-formation',
    icon: 'ri-building-2-line',
    priceFrom: '$149',
    hook: 'Stop operating as a person. Start operating as a business.',
    problem: 'Every day you operate without an LLC or S-Corp, you\'re personally liable for everything. Attorneys charge $1,500+ to file the same forms we prepare for a fraction of the cost.',
    outcome: 'LLC, S-Corp, or DBA — we prepare every California formation document, correctly.',
    stats: [{ num: '$149', label: 'Starting price' }, { num: '48hrs', label: 'Turnaround' }, { num: '100%', label: 'Liability protection' }],
    includes: [
      'Articles of Organization (LLC-1) or Incorporation (ARTS-GS)',
      'Operating Agreement or Corporate Bylaws',
      'IRS Form 2553 (S-Corp Election)',
      'DBA / Fictitious Business Name filing',
      'State filing service (select tiers)',
    ],
    tiers: [
      { name: "Business Formation — Genie, Let's Get Started", price: '$399', desc: 'LLC formation' },
      { name: 'Business Formation — Genie Take This Off My Hands', price: '$649', desc: 'LLC + filing service' },
      { name: 'Business Formation — Genie VIP', price: '$999', desc: 'S-Corp + full package' },
    ],
    color: 'bg-[#00cfff]',
    image: 'https://readdy.ai/api/search-image?query=California%20LLC%20Articles%20of%20Organization%20LLC-1%20formation%20document%20on%20a%20clean%20white%20desk%20with%20a%20business%20stamp%20and%20pen%2C%20minimal%20stark%20white%20background%2C%20professional%20overhead%20flat%20lay%20photography%2C%20high%20contrast%20editorial%20style%2C%20entrepreneur%20business%20paperwork&width=700&height=500&seq=services-bizformation-hormozi-1&orientation=landscape',
  },
];

const comparisonRows = [
  { situation: 'Ending a marriage', divorce: true, eviction: false, mediation: false, smallClaims: false, bizFormation: false },
  { situation: 'Removing a non-paying tenant', divorce: false, eviction: true, mediation: false, smallClaims: false, bizFormation: false },
  { situation: 'Responding to an eviction notice', divorce: false, eviction: true, mediation: false, smallClaims: false, bizFormation: false },
  { situation: 'Settling a dispute without court', divorce: false, eviction: false, mediation: true, smallClaims: false, bizFormation: false },
  { situation: 'Suing someone for money owed', divorce: false, eviction: false, mediation: false, smallClaims: true, bizFormation: false },
  { situation: 'Collecting on a court judgment', divorce: false, eviction: false, mediation: false, smallClaims: true, bizFormation: false },
  { situation: 'Starting an LLC or S-Corp', divorce: false, eviction: false, mediation: false, smallClaims: false, bizFormation: true },
  { situation: 'Registering a business name (DBA)', divorce: false, eviction: false, mediation: false, smallClaims: false, bizFormation: true },
  { situation: 'Co-parenting agreement needed', divorce: true, eviction: false, mediation: true, smallClaims: false, bizFormation: false },
  { situation: 'Dividing assets or property', divorce: true, eviction: false, mediation: true, smallClaims: false, bizFormation: false },
  { situation: 'Need documents fast (48 hrs)', divorce: true, eviction: true, mediation: true, smallClaims: true, bizFormation: true },
];

const ServicesPage = () => {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* ── HERO — Hormozi style: black, bold, direct ── */}
      <section className="w-full bg-black pt-[88px]">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 py-20 lg:py-28">
          <div className="flex flex-col gap-6 max-w-4xl">
            <div className="flex items-center gap-3">
              <span className="bg-[#00cfff] text-black text-xs font-black px-3 py-1 uppercase tracking-widest whitespace-nowrap">What We Do</span>
              <span className="text-white/30 text-xs font-bold uppercase tracking-widest">Licensed California LDA · #2018007072</span>
            </div>
            <h1 className="text-5xl lg:text-7xl font-black text-white leading-[1.0] tracking-tight">
              We Prepare<br />
              <span className="text-[#00cfff]">Legal Documents.</span><br />
              You Keep Your Money.
            </h1>
            <p className="text-white/60 text-lg lg:text-xl max-w-2xl leading-relaxed font-medium">
              Attorneys charge $3,000–$15,000 for the same forms we prepare for a flat fee. We're licensed, bonded, and deliver in 48 hours. No hourly billing. No surprises.
            </p>

            {/* Proof bar */}
            <div className="flex flex-wrap gap-8 mt-2">
              {[
                { num: '5', label: 'Core Services' },
                { num: '48hrs', label: 'Turnaround' },
                { num: '$1,799', label: 'Divorce Starting Price' },
                { num: '100%', label: 'Flat Fee' },
              ].map((s) => (
                <div key={s.label} className="flex flex-col gap-0.5">
                  <span className="text-3xl font-black text-[#00cfff]">{s.num}</span>
                  <span className="text-xs font-bold text-white/40 uppercase tracking-widest">{s.label}</span>
                </div>
              ))}
            </div>

            {/* Service jump pills */}
            <div className="flex flex-wrap gap-2 mt-2">
              {services.map((s, i) => (
                <a
                  key={s.title}
                  href={`#service-${i}`}
                  className="flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-[#00cfff] text-white hover:text-black px-4 py-2 rounded-full whitespace-nowrap cursor-pointer transition-all duration-200"
                >
                  <i className={`${s.icon} text-xs`}></i>
                  {s.title}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── WHAT WE ARE NOT — Hormozi contrast section ── */}
      <section className="w-full bg-[#00cfff]">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-0 divide-y md:divide-y-0 md:divide-x divide-black/20">
            {[
              { icon: 'ri-close-circle-line', label: 'NOT a Law Firm', desc: 'We don\'t give legal advice. We prepare documents.' },
              { icon: 'ri-close-circle-line', label: 'NOT Hourly Billing', desc: 'One flat fee. You know the price before you start.' },
              { icon: 'ri-close-circle-line', label: 'NOT Slow', desc: '48-hour turnaround. Not weeks. Not months.' },
            ].map((item) => (
              <div key={item.label} className="flex items-start gap-4 px-6 py-6 md:py-4">
                <i className={`${item.icon} text-2xl text-black/40 flex-shrink-0 mt-0.5`}></i>
                <div>
                  <p className="text-sm font-black text-black">{item.label}</p>
                  <p className="text-xs text-black/60 mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SERVICE SECTIONS — one per service, Hormozi style ── */}
      {services.map((service, idx) => (
        <section
          key={service.title}
          id={`service-${idx}`}
          className={`w-full scroll-mt-24 ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f7f7f7]'}`}
        >
          <div className="max-w-6xl mx-auto px-6 lg:px-10 py-16 lg:py-24">
            <div className={`grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center ${idx % 2 !== 0 ? 'lg:flex-row-reverse' : ''}`}>

              {/* Content */}
              <div className={`flex flex-col gap-7 ${idx % 2 !== 0 ? 'lg:order-2' : ''}`}>
                {/* Label */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 flex items-center justify-center bg-black rounded-full flex-shrink-0">
                    <i className={`${service.icon} text-[#00cfff] text-lg`}></i>
                  </div>
                  <span className="text-xs font-black text-black/40 uppercase tracking-[0.2em]">Service 0{idx + 1}</span>
                </div>

                {/* Hook — the Hormozi "punch" */}
                <div className="flex flex-col gap-3">
                  <h2 className="text-4xl lg:text-5xl font-black text-black leading-tight tracking-tight">{service.title}</h2>
                  <p className="text-xl font-black text-black/70 leading-snug">{service.hook}</p>
                </div>

                {/* Problem/agitate */}
                <p className="text-sm text-gray-500 leading-relaxed border-l-4 border-[#00cfff] pl-4">{service.problem}</p>

                {/* Outcome */}
                <div className="bg-black text-white px-5 py-4 rounded-lg">
                  <p className="text-sm font-black leading-snug">{service.outcome}</p>
                </div>

                {/* Stats row */}
                <div className="flex gap-6 flex-wrap">
                  {service.stats.map((s) => (
                    <div key={s.label} className="flex flex-col gap-0.5">
                      <span className="text-2xl font-black text-black">{s.num}</span>
                      <span className="text-xs font-bold text-black/40 uppercase tracking-widest">{s.label}</span>
                    </div>
                  ))}
                </div>

                {/* What's included */}
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-black text-black/40 uppercase tracking-widest mb-1">What\'s Included</p>
                  {service.includes.map((item) => (
                    <div key={item} className="flex items-start gap-2.5">
                      <div className="w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <i className="ri-check-line text-black font-black text-sm"></i>
                      </div>
                      <span className="text-sm text-gray-600">{item}</span>
                    </div>
                  ))}
                </div>

                {/* Tiers */}
                <div className="flex flex-col gap-3">
                  <p className="text-xs font-black text-black/40 uppercase tracking-widest">Choose Your Tier</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {service.tiers.map((tier, ti) => (
                      <div
                        key={tier.name}
                        className={`border-2 p-3 rounded-lg flex flex-col gap-1 ${ti === 1 ? 'border-black bg-black text-white' : 'border-gray-200 bg-white text-black'}`}
                      >
                        {ti === 1 && <span className="text-13px font-black text-[#00cfff] uppercase tracking-widest">Most Popular</span>}
                        <span className="text-xs font-black">{tier.name}</span>
                        <span className={`text-lg font-black ${ti === 1 ? 'text-[#00cfff]' : 'text-black'}`}>{tier.price}</span>
                        <span className={`text-14px leading-tight ${ti === 1 ? 'text-white/60' : 'text-gray-400'}`}>{tier.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CTA */}
                <div className="flex items-center gap-4 flex-wrap">
                  <Link
                    to={service.slug}
                    className="bg-black text-white font-black px-8 py-4 text-sm whitespace-nowrap cursor-pointer hover:bg-[#00cfff] hover:text-black transition-colors rounded-none"
                  >
                    See All Packages &rarr;
                  </Link>
                  <span className="text-xs font-bold text-black/40 flex items-center gap-1.5">
                    <i className="ri-time-line"></i> 48-hour turnaround
                  </span>
                </div>
              </div>

              {/* Image */}
              <div className={`w-full ${idx % 2 !== 0 ? 'lg:order-1' : ''}`}>
                <div className="w-full h-72 lg:h-[420px] rounded-2xl overflow-hidden bg-gray-100 relative">
                  <img
                    src={service.image}
                    alt={service.title}
                    className="w-full h-full object-cover object-top"
                  />
                  {/* Price badge */}
                  <div className="absolute top-4 right-4 bg-black text-white px-4 py-2 rounded-full">
                    <span className="text-xs font-black">From {service.priceFrom}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* ── COMPARISON TABLE ── */}
      <section className="w-full bg-black py-16 lg:py-24">
        <div className="max-w-6xl mx-auto px-6 lg:px-10">
          <div className="flex flex-col gap-3 mb-10">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">Quick Reference</span>
            <h2 className="text-3xl lg:text-5xl font-black text-white leading-tight">Not Sure Which<br />Service You Need?</h2>
            <p className="text-white/50 text-sm max-w-xl leading-relaxed mt-1">Find your situation. We\'ll handle the rest.</p>
          </div>

          {/* Tab switcher for mobile */}
          <div className="flex gap-2 flex-wrap mb-6 md:hidden">
            {services.map((s, i) => (
              <button
                key={s.title}
                onClick={() => setActiveTab(i)}
                className={`text-xs font-black px-3 py-1.5 rounded-full whitespace-nowrap cursor-pointer transition-all ${activeTab === i ? 'bg-[#00cfff] text-black' : 'bg-white/10 text-white/60'}`}
              >
                {s.title}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left px-5 py-4 text-xs font-black text-white/40 uppercase tracking-widest w-[35%]">Your Situation</th>
                  {services.map((s) => (
                    <th key={s.title} className="px-3 py-4 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <i className={`${s.icon} text-[#00cfff] text-base`}></i>
                        <span className="text-xs font-black text-white leading-tight">{s.title}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row, i) => (
                  <tr key={row.situation} className={`border-b border-white/5 ${i % 2 === 0 ? 'bg-white/5' : ''}`}>
                    <td className="px-5 py-3.5 text-xs text-white/70 font-medium">{row.situation}</td>
                    {[row.divorce, row.eviction, row.mediation, row.smallClaims, row.bizFormation].map((val, ci) => (
                      <td key={ci} className="px-3 py-3.5 text-center">
                        {val
                          ? <i className="ri-check-line text-[#00cfff] font-black text-base"></i>
                          : <span className="text-white/15 text-base">—</span>
                        }
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-white/20 bg-white/5">
                  <td className="px-5 py-4 text-xs font-black text-white/40 uppercase tracking-widest">Starting From</td>
                  {services.map((s) => (
                    <td key={s.title} className="px-3 py-4 text-center">
                      <Link to={s.slug} className="text-xs font-black text-[#00cfff] hover:text-white transition-colors whitespace-nowrap cursor-pointer">
                        {s.priceFrom} &rarr;
                      </Link>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </section>

      {/* ── THE REAL COMPARISON: US vs ATTORNEY ── */}
      <section className="w-full bg-white py-16 lg:py-24">
        <div className="max-w-6xl mx-auto px-6 lg:px-10">
          <div className="flex flex-col gap-3 mb-10 text-center">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/40">The Math Is Simple</span>
            <h2 className="text-3xl lg:text-5xl font-black text-black leading-tight">Us vs. An Attorney</h2>
            <p className="text-gray-400 text-sm max-w-xl mx-auto mt-1 leading-relaxed">Same documents. Wildly different prices.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto">
            {/* Attorney column */}
            <div className="border-2 border-gray-200 rounded-2xl p-8 flex flex-col gap-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full">
                  <i className="ri-user-line text-gray-400 text-lg"></i>
                </div>
                <div>
                  <p className="text-sm font-black text-black">Hiring an Attorney</p>
                  <p className="text-xs text-gray-400">For document prep only</p>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                {[
                  { label: 'Divorce', price: '$3,000–$15,000' },
                  { label: 'Eviction', price: '$2,000–$5,000' },
                  { label: 'Mediation', price: '$3,000–$10,000' },
                  { label: 'Small Claims', price: '$1,500–$3,000' },
                  { label: 'Business Formation', price: '$1,500–$3,000' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between py-2 border-b border-gray-100">
                    <span className="text-sm text-gray-600">{item.label}</span>
                    <span className="text-sm font-black text-gray-400 line-through">{item.price}</span>
                  </div>
                ))}
              </div>
              <div className="bg-gray-50 rounded-lg px-4 py-3">
                <p className="text-xs text-gray-400 font-bold">Plus hourly billing if anything changes. Plus retainer fees. Plus waiting weeks.</p>
              </div>
            </div>

            {/* Us column */}
            <div className="border-2 border-black rounded-2xl p-8 flex flex-col gap-5 relative overflow-hidden">
              <div className="absolute top-4 right-4 bg-[#00cfff] text-black text-13px font-black px-2 py-1 rounded-full uppercase tracking-widest">Smart Choice</div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 flex items-center justify-center bg-black rounded-full">
                  <i className="ri-magic-line text-[#00cfff] text-lg"></i>
                </div>
                <div>
                  <p className="text-sm font-black text-black">The Legal Document Genie</p>
                  <p className="text-xs text-gray-400">Licensed LDA · Flat fee · 48 hrs</p>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                {[
                  { label: 'Divorce', price: 'From $1,799' },
                  { label: 'Eviction', price: 'From $399' },
                  { label: 'Mediation', price: 'From $499' },
                  { label: 'Small Claims', price: 'From $199' },
                  { label: 'Business Formation', price: 'From $149' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between py-2 border-b border-gray-100">
                    <span className="text-sm text-gray-700 font-medium">{item.label}</span>
                    <span className="text-sm font-black text-black">{item.price}</span>
                  </div>
                ))}
              </div>
              <div className="bg-black rounded-lg px-4 py-3">
                <p className="text-xs text-white font-bold">Flat fee. No surprises. Documents in 48 hours. Licensed &amp; bonded.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── COMING SOON ── */}
      <section className="w-full bg-[#f7f7f7] py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-6 lg:px-10">
          <div className="bg-black rounded-2xl p-8 lg:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="flex flex-col gap-4 max-w-xl">
              <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">Expanding Soon</span>
              <h2 className="text-2xl lg:text-3xl font-black text-white leading-tight">More Services Are Coming.<br />Get Early Access Pricing.</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                We\'re actively building more services. Sign up and you\'ll be the first to know — and get early access pricing before it goes public.
              </p>
              <div className="flex flex-wrap gap-2">
                {['Name Changes', 'Power of Attorney', 'Guardianship', 'Living Trusts & Wills'].map((tag) => (
                  <span key={tag} className="text-xs bg-white/10 text-white/60 font-bold px-3 py-1.5 rounded-full whitespace-nowrap">{tag}</span>
                ))}
              </div>
            </div>
            <Link
              to="/coming-soon"
              className="bg-[#00cfff] text-black font-black px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-white transition-colors text-sm flex-shrink-0 rounded-none"
            >
              Get Notified &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* ── SMALL CLAIMS CASE PREPARATION — Secondary Service Section ── */}
      <section className="w-full bg-white py-16 lg:py-24 border-t border-gray-100">
        <div className="max-w-6xl mx-auto px-6 lg:px-10">
          {/* Header */}
          <div className="flex flex-col gap-3 mb-12 text-center">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/40">Secondary Service</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black leading-tight">Small Claims Case Preparation</h2>
            <p className="text-gray-500 text-sm max-w-xl mx-auto leading-relaxed mt-1">
              We help you prepare your small claims case correctly so you can file with confidence and avoid costly mistakes.
            </p>
          </div>

          {/* 3 Pricing Tiers */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {/* Small Claims — Genie, Let's Get Started */}
            <div className="border-2 border-gray-200 rounded-2xl overflow-hidden flex flex-col">
              <div className="p-7 flex flex-col gap-2">
                <div className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full mb-1">
                  <i className="ri-file-list-line text-gray-600 text-lg"></i>
                </div>
                <div className="text-lg font-black text-black">Small Claims — Genie, Let's Get Started</div>
                <div className="text-4xl font-black text-black leading-none mt-1">$399</div>
                <div className="text-xs text-gray-400 mt-1">One-time flat fee</div>
              </div>
              <div className="h-px bg-gray-100 mx-7"></div>
              <div className="p-7 flex-1 flex flex-col gap-3">
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">What's Included</p>
                {[
                  'Plaintiff\'s Claim & Order (SC-100)',
                  'Defendant information worksheet',
                  'Court selection guide (correct venue)',
                  'Proof of Service form (POS-020)',
                  'Step-by-step filing instructions',
                  '48-hour turnaround',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2.5">
                    <i className="ri-check-line text-black font-black flex-shrink-0 mt-0.5 text-sm"></i>
                    <span className="text-sm text-gray-600">{item}</span>
                  </div>
                ))}
              </div>
              <div className="p-7 pt-0">
                <Link
                  to="/small-claims"
                  className="block text-center py-3.5 text-sm font-black whitespace-nowrap cursor-pointer transition-colors border-2 border-black text-black hover:bg-black hover:text-white rounded-none"
                >
                  Start Your Case &rarr;
                </Link>
              </div>
            </div>

            {/* Small Claims — Genie Take This Off My Hands — Most Popular */}
            <div className="border-2 border-black rounded-2xl overflow-hidden flex flex-col lg:scale-105">
              <div className="bg-black text-center py-2.5">
                <span className="text-xs font-black text-[#00cfff] uppercase tracking-widest">Most Popular</span>
              </div>
              <div className="p-7 flex flex-col gap-2">
                <div className="w-10 h-10 flex items-center justify-center bg-black rounded-full mb-1">
                  <i className="ri-scales-line text-[#00cfff] text-lg"></i>
                </div>
                <div className="text-lg font-black text-black">Small Claims — Genie Take This Off My Hands</div>
                <div className="text-4xl font-black text-black leading-none mt-1">$699</div>
                <div className="text-xs text-gray-400 mt-1">One-time flat fee</div>
              </div>
              <div className="h-px bg-gray-100 mx-7"></div>
              <div className="p-7 flex-1 flex flex-col gap-3">
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Everything in Small Claims — Genie, Let's Get Started, plus</p>
                {[
                  'Demand letter (pre-filing)',
                  'Evidence organization checklist',
                  'Court filing service (we file for you)',
                  'Hearing preparation guide',
                  'Continuance request form (if needed)',
                  'Priority 48-hour turnaround',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2.5">
                    <i className="ri-check-line text-black font-black flex-shrink-0 mt-0.5 text-sm"></i>
                    <span className="text-sm text-gray-600">{item}</span>
                  </div>
                ))}
              </div>
              <div className="p-7 pt-0">
                <Link
                  to="/small-claims"
                  className="block text-center py-3.5 text-sm font-black whitespace-nowrap cursor-pointer transition-colors bg-black text-white hover:bg-gray-800 rounded-none"
                >
                  Start Your Case &rarr;
                </Link>
              </div>
            </div>

            {/* Small Claims — Genie VIP */}
            <div className="border-2 border-gray-200 rounded-2xl overflow-hidden flex flex-col">
              <div className="p-7 flex flex-col gap-2">
                <div className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full mb-1">
                  <i className="ri-shield-check-line text-gray-600 text-lg"></i>
                </div>
                <div className="text-lg font-black text-black">Small Claims — Genie VIP</div>
                <div className="text-4xl font-black text-black leading-none mt-1">$1,099</div>
                <div className="text-xs text-gray-400 mt-1">One-time flat fee</div>
              </div>
              <div className="h-px bg-gray-100 mx-7"></div>
              <div className="p-7 flex-1 flex flex-col gap-3">
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Everything in Small Claims — Genie Take This Off My Hands, plus</p>
                {[
                  'Abstract of Judgment (EJ-001)',
                  'Writ of Execution (EJ-130)',
                  'Earnings Withholding Order (WG-002)',
                  'Bank levy & wage garnishment instructions',
                  'Judgment enforcement strategy guide',
                  'Priority 24-hour turnaround',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2.5">
                    <i className="ri-check-line text-black font-black flex-shrink-0 mt-0.5 text-sm"></i>
                    <span className="text-sm text-gray-600">{item}</span>
                  </div>
                ))}
              </div>
              <div className="p-7 pt-0">
                <Link
                  to="/small-claims"
                  className="block text-center py-3.5 text-sm font-black whitespace-nowrap cursor-pointer transition-colors border-2 border-black text-black hover:bg-black hover:text-white rounded-none"
                >
                  Start Your Case &rarr;
                </Link>
              </div>
            </div>
          </div>

          {/* Secondary note */}
          <div className="mt-10 text-center">
            <p className="text-xs text-gray-400 leading-relaxed">
              All packages prepared by licensed California LDA professionals · Flat fee · No hidden costs ·{' '}
              <Link to="/small-claims" className="font-bold text-black hover:underline cursor-pointer">View full Small Claims page &rarr;</Link>
            </p>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA — Hormozi: make them feel dumb NOT to act ── */}
      <section className="w-full bg-black py-20 lg:py-28">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 flex flex-col items-center text-center gap-8">
          <div className="flex flex-col gap-4 max-w-3xl">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">The Bottom Line</span>
            <h2 className="text-4xl lg:text-6xl font-black text-white leading-tight tracking-tight">
              You Have Two Options.
            </h2>
            <p className="text-white/60 text-lg leading-relaxed">
              Pay an attorney $3,000–$15,000 for the same documents we prepare for a flat fee. Or don't. Either way, the paperwork still needs to get done.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
            <a
              href="https://puzzfn-jt.myshopify.com/collections/all"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#00cfff] text-black font-black px-8 py-5 whitespace-nowrap cursor-pointer hover:bg-white transition-colors text-base text-center"
            >
              Get Started Now &rarr;
            </a>
            <Link
              to="/contact-us"
              className="bg-white/10 text-white font-black px-8 py-5 whitespace-nowrap cursor-pointer hover:bg-white/20 transition-colors text-base text-center border border-white/20"
            >
              Talk to Us First
            </Link>
          </div>

          <p className="text-xs text-white/30 mt-2">Licensed &amp; Bonded · LDA #2018007072 · All of California · 48-Hour Turnaround</p>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default ServicesPage;
