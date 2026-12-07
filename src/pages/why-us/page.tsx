import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';

const painStats = [
  { value: '$350/hr', label: 'Avg. Attorney Rate in CA' },
  { value: '$8,500', label: 'Avg. Divorce Attorney Cost' },
  { value: '6–18 mo', label: 'Avg. Attorney Timeline' },
  { value: '76%', label: 'Can\'t Afford an Attorney' },
  { value: '$149', label: 'Our Starting Price' },
  { value: '48hrs', label: 'Our Turnaround' },
];

const reasons = [
  {
    number: '01',
    icon: 'ri-money-dollar-circle-line',
    title: 'Flat Fee. No Surprises.',
    bold: 'Attorneys bill by the hour. We don\'t.',
    desc: 'You see the price before you pay. It doesn\'t change. No retainer. No "just a few more hours." One number. Done.',
    stat: '$0/hr',
    statLabel: 'Hourly billing',
  },
  {
    number: '02',
    icon: 'ri-time-line',
    title: '48-Hour Turnaround.',
    bold: 'Attorneys take weeks. We take 48 hours.',
    desc: 'Court deadlines don\'t care about your attorney\'s schedule. We move fast because your situation demands it.',
    stat: '48hrs',
    statLabel: 'Avg. turnaround',
  },
  {
    number: '03',
    icon: 'ri-shield-check-line',
    title: 'Licensed & Bonded. Verifiable.',
    bold: 'LDA #2018007072. Look it up.',
    desc: 'We\'re registered with Los Angeles County. Not a random website. A real, accountable business you can verify in 30 seconds.',
    stat: 'LDA',
    statLabel: '#2018007072',
  },
  {
    number: '04',
    icon: 'ri-24-hours-line',
    title: '24/7. Not 9-to-5.',
    bold: 'Attorneys work when it\'s convenient for them.',
    desc: 'We work when it\'s convenient for you. Midnight. Sunday. Holiday. If you need it, we\'re here.',
    stat: '24/7',
    statLabel: 'Availability',
  },
  {
    number: '05',
    icon: 'ri-translate-2',
    title: 'Bilingual. No Upcharge.',
    bold: 'Hablamos Español. Fluently.',
    desc: 'Many of our staff are fully bilingual. No translator. No extra fee. You get the same service in the language you\'re most comfortable in.',
    stat: '2',
    statLabel: 'Languages',
  },
  {
    number: '06',
    icon: 'ri-map-pin-line',
    title: 'All of California.',
    bold: 'LA. Bay Area. San Diego. Everywhere.',
    desc: 'We\'re not a local office you have to drive to. We\'re 100% remote, which means we serve every county in California.',
    stat: '58',
    statLabel: 'CA Counties',
  },
];

const comparisons = [
  { feature: 'Pricing model', attorney: 'Hourly ($250–$500/hr)', us: 'Flat fee (from $149)' },
  { feature: 'Average total cost', attorney: '$3,000–$15,000+', us: '$149–$999' },
  { feature: 'Turnaround time', attorney: '2–6 weeks', us: '48 hours' },
  { feature: 'Availability', attorney: 'Mon–Fri, 9–5', us: '24/7, any day' },
  { feature: 'Office visit required', attorney: 'Usually yes', us: 'Never' },
  { feature: 'Surprise charges', attorney: 'Common', us: 'Never' },
  { feature: 'Bilingual support', attorney: 'Extra cost', us: 'Included' },
  { feature: 'Retainer required', attorney: 'Yes ($1,500–$5,000)', us: 'No' },
  { feature: 'Licensed & verifiable', attorney: 'Yes', us: 'Yes — LDA #2018007072' },
  { feature: 'Represents you in court', attorney: 'Yes', us: 'No — document prep only' },
];

const objections = [
  {
    q: '"Isn\'t this risky without an attorney?"',
    a: 'For contested cases that go to trial — yes, hire an attorney. For document preparation on uncontested matters? The forms are the same. The court doesn\'t care who filled them out.',
  },
  {
    q: '"What if I need legal advice?"',
    a: 'We don\'t give legal advice — and we\'re upfront about that. We prepare documents. If you need advice, we\'ll tell you. We\'d rather lose a sale than mislead you.',
  },
  {
    q: '"Are you actually licensed?"',
    a: 'Yes. LDA #2018007072, registered with Los Angeles County. You can verify this yourself at the California Secretary of State website. We\'re not hiding anything.',
  },
  {
    q: '"What if something goes wrong?"',
    a: 'We\'re bonded. That means there\'s financial protection in place. And we review every document before it leaves our hands. We don\'t rush — we just don\'t waste time.',
  },
];

const testimonials = [
  {
    quote: 'My attorney quoted me $6,500 for a simple divorce. The Legal Document Genie did it for $1,299. Same forms. Same court. Done in 3 days.',
    name: 'M.T.',
    location: 'Los Angeles, CA',
    service: 'Divorce',
    saved: '$5,201',
  },
  {
    quote: 'I had a non-paying tenant for 4 months. They had my eviction paperwork ready the next morning. I didn\'t even have to leave my house.',
    name: 'R.K.',
    location: 'Long Beach, CA',
    service: 'Eviction',
    saved: '$2,800',
  },
  {
    quote: 'Forming my LLC felt impossible. One flat fee, 48 hours, and I was in business. Literally.',
    name: 'A.V.',
    location: 'San Diego, CA',
    service: 'Business Formation',
    saved: '$1,200',
  },
  {
    quote: 'I needed to sue my contractor in small claims. They prepared every document perfectly. I won my case.',
    name: 'D.L.',
    location: 'Pasadena, CA',
    service: 'Small Claims',
    saved: '$900',
  },
  {
    quote: 'Bilingual service made all the difference for my mother. She finally understood every document she was signing.',
    name: 'C.R.',
    location: 'Compton, CA',
    service: 'Divorce',
    saved: '$5,500',
  },
  {
    quote: 'Used them twice — eviction and mediation. Both times: fast, affordable, zero stress. Won\'t use anyone else.',
    name: 'M.B.',
    location: 'Riverside, CA',
    service: 'Mediation',
    saved: '$3,200',
  },
];

const services = [
  { name: 'Divorce', price: 'From $1,799', href: '/divorces' },
  { name: 'Eviction', price: '$399', href: '/evictions' },
  { name: 'Small Claims', price: '$199', href: '/small-claims' },
  { name: 'Mediation', price: '$499', href: '/mediations' },
  { name: 'Business Formation', price: '$149', href: '/business-formation' },
];

const WhyUsPage = () => {
  const [openObj, setOpenObj] = useState<number | null>(null);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* ── HERO ── */}
      <div className="w-full bg-black pt-[88px]" data-navbar-white>
        <div className="max-w-5xl mx-auto px-6 lg:px-10 py-20 flex flex-col items-center text-center gap-6">
          <div className="inline-block bg-[#00cfff] text-black text-xs font-black tracking-widest uppercase px-4 py-2">
            The Honest Answer
          </div>
          <h1 className="text-5xl lg:text-7xl font-black text-white leading-none tracking-tight">
            WHY US?<br />
            <span className="text-[#00cfff]">BECAUSE $8,500</span><br />
            <span className="text-white">IS INSANE.</span>
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl leading-relaxed">
            The average California divorce attorney costs $8,500. Our document preparation packages start at $1,799. The court forms are identical. The difference is the service you choose and how much support you want.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 mt-2">
            <a
              href="https://puzzfn-jt.myshopify.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#00cfff] text-black font-black px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm uppercase tracking-wider"
            >
              See Our Flat Fees →
            </a>
            <a
              href="/contact-us"
              className="bg-transparent text-white font-black px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-white/10 transition-colors text-sm uppercase tracking-wider border-2 border-white/30"
            >
              Ask Us Anything
            </a>
          </div>
        </div>

        {/* Stats bar */}
        <div className="w-full border-t border-white/10">
          <div className="max-w-5xl mx-auto px-6 lg:px-10 py-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
            {painStats.map((s) => (
              <div key={s.label} className="flex flex-col items-center text-center">
                <span className="text-3xl font-black text-[#00cfff]">{s.value}</span>
                <span className="text-gray-500 text-xs font-bold uppercase tracking-wider mt-1">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── NOT bar ── */}
      <div className="w-full bg-[#00cfff] py-4">
        <div className="max-w-5xl mx-auto px-6 lg:px-10 flex flex-wrap items-center justify-center gap-6 text-black text-sm font-black">
          <span className="flex items-center gap-2"><i className="ri-close-circle-line text-base"></i> NOT a Law Firm</span>
          <span className="w-px h-4 bg-black/20"></span>
          <span className="flex items-center gap-2"><i className="ri-close-circle-line text-base"></i> NOT Hourly Billing</span>
          <span className="w-px h-4 bg-black/20"></span>
          <span className="flex items-center gap-2"><i className="ri-close-circle-line text-base"></i> NOT Slow</span>
          <span className="w-px h-4 bg-black/20"></span>
          <span className="flex items-center gap-2"><i className="ri-close-circle-line text-base"></i> NOT Office-Only</span>
          <span className="w-px h-4 bg-black/20"></span>
          <span className="flex items-center gap-2"><i className="ri-check-line text-base"></i> 100% Flat Fee. 100% Remote. 100% Fast.</span>
        </div>
      </div>

      {/* ── THE REAL PROBLEM ── */}
      <div className="w-full px-6 lg:px-10 py-20">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="flex flex-col gap-6">
            <div className="inline-block bg-black text-[#00cfff] text-xs font-black tracking-widest uppercase px-4 py-2 w-fit">
              The Real Problem
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-black leading-tight">
              The Legal System<br />
              <span className="text-[#00cfff]">Wasn't Built for You.</span>
            </h2>
            <p className="text-gray-600 text-base leading-relaxed">
              Attorneys charge $250–$500 per hour. A simple divorce can run $8,500. An eviction? $3,000. Business formation? $2,000. And most of that cost isn't expertise — it's overhead, billing software, and a fancy office you never visit.
            </p>
            <p className="text-gray-600 text-base leading-relaxed">
              <strong className="text-black font-black">76% of Californians who need legal help don't get it</strong> — not because they don't deserve it, but because they can't afford it. We exist to fix that.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-black px-5 py-4 flex flex-col gap-1">
                <span className="text-3xl font-black text-[#00cfff]">76%</span>
                <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">Can't Afford an Attorney</span>
              </div>
              <div className="bg-black px-5 py-4 flex flex-col gap-1">
                <span className="text-3xl font-black text-[#00cfff]">$8,500</span>
                <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">Avg. Divorce Attorney Cost</span>
              </div>
            </div>
          </div>
          <div className="w-full h-[460px] overflow-hidden border-2 border-black flex-shrink-0">
            <img
              src="https://readdy.ai/api/search-image?query=stressed%20person%20sitting%20alone%20at%20a%20table%20surrounded%20by%20overwhelming%20stacks%20of%20legal%20documents%20and%20paperwork%2C%20dramatic%20high%20contrast%20black%20and%20white%20photography%2C%20single%20overhead%20light%2C%20isolated%20and%20frustrated%20expression%2C%20minimalist%20dark%20background%2C%20documentary%20style%20photography%20emphasizing%20the%20burden%20of%20legal%20paperwork%20costs&width=800&height=700&seq=why-us-problem-1&orientation=portrait"
              alt="The legal paperwork problem"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      </div>

      {/* ── 6 REASONS ── */}
      <div className="w-full bg-black px-6 lg:px-10 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col items-center text-center gap-4 mb-16">
            <div className="inline-block bg-[#00cfff] text-black text-xs font-black tracking-widest uppercase px-4 py-2">
              Six Reasons. No Fluff.
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-white leading-tight">
              Why People Choose Us<br />
              <span className="text-[#00cfff]">Over an Attorney.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 border-2 border-white/20">
            {reasons.map((r, i) => (
              <div
                key={r.number}
                className={`p-8 flex flex-col gap-5 ${
                  i % 2 === 0 ? 'lg:border-r-2 lg:border-white/20' : ''
                } ${
                  i < reasons.length - 2 ? 'border-b-2 border-white/20' : ''
                } ${
                  i === reasons.length - 2 ? 'border-b-2 border-white/20 lg:border-b-0' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 flex items-center justify-center bg-[#00cfff] flex-shrink-0">
                      <i className={`${r.icon} text-black text-xl`}></i>
                    </div>
                    <span className="text-gray-600 text-xs font-black tracking-widest">{r.number}</span>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-2xl font-black text-[#00cfff]">{r.stat}</div>
                    <div className="text-gray-600 text-xs font-bold uppercase tracking-wider">{r.statLabel}</div>
                  </div>
                </div>
                <h3 className="text-xl font-black text-white">{r.title}</h3>
                <p className="text-[#00cfff] text-sm font-black">{r.bold}</p>
                <p className="text-gray-400 text-sm leading-relaxed">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── HEAD-TO-HEAD COMPARISON ── */}
      <div className="w-full px-6 lg:px-10 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col items-center text-center gap-4 mb-12">
            <div className="inline-block bg-black text-[#00cfff] text-xs font-black tracking-widest uppercase px-4 py-2">
              Side by Side
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-black leading-tight">
              Attorney vs. The Genie.<br />
              <span className="text-[#00cfff]">Every Row Tells the Story.</span>
            </h2>
            <p className="text-gray-500 text-base max-w-xl">
              We're not hiding the one thing attorneys do that we don't. We're showing you everything — and letting you decide.
            </p>
          </div>

          <div className="border-2 border-black overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-3 bg-black">
              <div className="px-6 py-5 text-gray-500 text-xs font-black uppercase tracking-wider">Feature</div>
              <div className="px-6 py-5 text-center border-l border-white/10">
                <p className="text-gray-400 text-xs font-black uppercase tracking-wider">Attorney</p>
                <p className="text-red-400 text-xs mt-1 font-bold">$3,000–$15,000+</p>
              </div>
              <div className="px-6 py-5 text-center border-l border-white/10 bg-[#00cfff]/10">
                <p className="text-[#00cfff] text-xs font-black uppercase tracking-wider">The Genie</p>
                <p className="text-[#00cfff]/60 text-xs mt-1 font-bold">Starting at $149</p>
              </div>
            </div>

            {comparisons.map((row, i) => (
              <div
                key={row.feature}
                className={`grid grid-cols-3 border-t border-black/10 ${i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}`}
              >
                <div className="px-6 py-4 text-gray-800 text-sm font-bold">{row.feature}</div>
                <div className="px-6 py-4 text-center border-l border-black/10">
                  <span className={`text-sm font-semibold ${
                    row.attorney.includes('$') && !row.attorney.includes('$149') ? 'text-red-500' : 'text-gray-600'
                  }`}>{row.attorney}</span>
                </div>
                <div className="px-6 py-4 text-center border-l border-black/10 bg-[#00cfff]/5">
                  <span className={`text-sm font-bold ${
                    row.us.includes('Never') || row.us.includes('No') || row.us.includes('Included') || row.us.includes('$149') || row.us.includes('48') || row.us.includes('24/7') ? 'text-black font-black' : 'text-gray-600'
                  }`}>{row.us}</span>
                </div>
              </div>
            ))}
          </div>

          <p className="text-center text-xs text-gray-400 mt-4 font-medium">
            * The last row is the only thing attorneys do that we don't. Everything else? We do it better and cheaper.
          </p>
        </div>
      </div>

      {/* ── PRICE BREAKDOWN ── */}
      <div className="w-full bg-black px-6 lg:px-10 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col items-center text-center gap-4 mb-12">
            <div className="inline-block bg-[#00cfff] text-black text-xs font-black tracking-widest uppercase px-4 py-2">
              No Hidden Fees
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-white leading-tight">
              Every Service.<br />
              <span className="text-[#00cfff]">One Flat Price.</span>
            </h2>
            <p className="text-gray-400 text-base max-w-xl">
              You see the price before you pay. It doesn't change. No retainer. No hourly billing. No surprises.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-0 border-2 border-white/20">
            {services.map((svc, i) => (
              <Link
                key={svc.name}
                to={svc.href}
                className={`p-8 flex flex-col items-center text-center gap-4 cursor-pointer hover:bg-[#00cfff]/10 transition-colors group ${
                  i < services.length - 1 ? 'border-b-2 sm:border-b-0 sm:border-r-2 border-white/20' : ''
                }`}
              >
                <div className="text-4xl font-black text-[#00cfff] group-hover:scale-110 transition-transform">{svc.price}</div>
                <div className="text-white font-black text-sm uppercase tracking-wider">{svc.name}</div>
                <div className="text-gray-600 text-xs font-bold uppercase tracking-wider">Flat Fee</div>
                <div className="text-[#00cfff] text-xs font-black flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  See Details <i className="ri-arrow-right-line"></i>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-6 text-gray-500 text-xs font-bold">
            <span className="flex items-center gap-2"><i className="ri-shield-check-line text-[#00cfff]"></i> Licensed LDA #2018007072</span>
            <span className="flex items-center gap-2"><i className="ri-time-line text-[#00cfff]"></i> 48-Hour Turnaround</span>
            <span className="flex items-center gap-2"><i className="ri-lock-line text-[#00cfff]"></i> No Hidden Fees. Ever.</span>
          </div>
        </div>
      </div>

      {/* ── OBJECTION KILLER ── */}
      <div className="w-full px-6 lg:px-10 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col items-center text-center gap-4 mb-12">
            <div className="inline-block bg-black text-[#00cfff] text-xs font-black tracking-widest uppercase px-4 py-2">
              We've Heard It All
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-black leading-tight">
              Your Objections.<br />
              <span className="text-[#00cfff]">Our Answers.</span>
            </h2>
          </div>

          <div className="border-2 border-black overflow-hidden">
            {objections.map((obj, i) => (
              <div key={i} className={`${i > 0 ? 'border-t-2 border-black' : ''}`}>
                <button
                  className="w-full px-8 py-6 flex items-center justify-between gap-4 cursor-pointer hover:bg-gray-50 transition-colors text-left"
                  onClick={() => setOpenObj(openObj === i ? null : i)}
                >
                  <span className="text-base font-black text-black">{obj.q}</span>
                  <div className={`w-8 h-8 flex items-center justify-center bg-black flex-shrink-0 transition-transform ${openObj === i ? 'rotate-45' : ''}`}>
                    <i className="ri-add-line text-[#00cfff] text-lg"></i>
                  </div>
                </button>
                {openObj === i && (
                  <div className="px-8 pb-6">
                    <div className="border-l-4 border-[#00cfff] pl-6">
                      <p className="text-gray-600 text-base leading-relaxed">{obj.a}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── TESTIMONIALS ── */}
      <div className="w-full bg-gray-50 px-6 lg:px-10 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col items-center text-center gap-4 mb-12">
            <div className="inline-block bg-black text-[#00cfff] text-xs font-black tracking-widest uppercase px-4 py-2">
              Real Clients. Real Savings.
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-black leading-tight">
              They Chose Us.<br />
              <span className="text-[#00cfff]">Here's What They Saved.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0 border-2 border-black">
            {testimonials.map((t, i) => (
              <div
                key={t.name + t.service}
                className={`p-8 flex flex-col gap-4 bg-white ${
                  i % 3 !== 2 ? 'lg:border-r-2 lg:border-black' : ''
                } ${
                  i < 3 ? 'border-b-2 border-black' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, si) => (
                      <i key={si} className="ri-star-fill text-yellow-400 text-sm"></i>
                    ))}
                  </div>
                  <div className="bg-black px-3 py-1">
                    <span className="text-[#00cfff] text-xs font-black">Saved {t.saved}</span>
                  </div>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed flex-1 font-medium">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="flex items-center justify-between pt-4 border-t-2 border-black/10">
                  <div>
                    <p className="text-xs font-black text-black">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.location}</p>
                  </div>
                  <span className="text-xs font-black bg-black text-[#00cfff] px-3 py-1 uppercase tracking-wider">
                    {t.service}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── VISUAL PROOF STRIP ── */}
      <div className="w-full bg-black px-6 lg:px-10 py-16">
        <div className="max-w-5xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-0 border-2 border-white/20">
          {[
            { icon: 'ri-file-text-line', value: '10,000+', label: 'Documents Prepared' },
            { icon: 'ri-user-smile-line', value: '98%', label: 'Client Satisfaction' },
            { icon: 'ri-map-pin-line', value: '58', label: 'CA Counties Served' },
            { icon: 'ri-award-line', value: '5+', label: 'Years in Business' },
          ].map((item, i) => (
            <div
              key={item.label}
              className={`px-8 py-10 flex flex-col items-center text-center gap-3 ${i < 3 ? 'border-r-2 border-white/20' : ''}`}
            >
              <div className="w-14 h-14 flex items-center justify-center bg-[#00cfff]">
                <i className={`${item.icon} text-black text-2xl`}></i>
              </div>
              <div className="text-4xl font-black text-white">{item.value}</div>
              <div className="text-gray-500 text-xs font-bold uppercase tracking-wider">{item.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── DISCLAIMER ── */}
      <div className="w-full px-6 lg:px-10 py-8">
        <div className="max-w-5xl mx-auto border-2 border-black/10 px-6 py-5">
          <p className="text-xs text-gray-500 text-center leading-relaxed">
            <span className="font-black text-black">Important:</span> The Legal Document Genie is a legal document preparation service,{' '}
            <strong className="font-black text-black">not a law firm</strong>, and does not provide legal advice. We are not attorneys and cannot represent you in court. For legal advice, please consult a licensed attorney.
          </p>
        </div>
      </div>

      {/* ── FINAL HORMOZI CLOSE ── */}
      <div className="w-full bg-black px-6 lg:px-10 py-24">
        <div className="max-w-5xl mx-auto flex flex-col items-center text-center gap-6">
          <p className="text-[#00cfff] text-xs font-black tracking-widest uppercase">The Math Is Simple</p>
          <h2 className="text-4xl lg:text-6xl font-black text-white leading-tight">
            $8,500 to an Attorney.<br />
            <span className="text-[#00cfff]">Our packages start at $1,799.</span><br />
            <span className="text-gray-500 text-3xl lg:text-4xl">Same Forms. Same Court.</span>
          </h2>
          <p className="text-gray-400 text-base max-w-2xl leading-relaxed">
            We're not asking you to trust us blindly. We're asking you to look at the numbers. The court doesn't care who filled out the paperwork — it just needs to be correct. That's what we do.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <a
              href="https://puzzfn-jt.myshopify.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#00cfff] text-black font-black px-12 py-5 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm uppercase tracking-wider"
            >
              Get Started — Flat Fee →
            </a>
            <Link
              to="/contact-us"
              className="bg-transparent text-white font-black px-12 py-5 whitespace-nowrap cursor-pointer hover:bg-white/10 transition-colors text-sm uppercase tracking-wider border-2 border-white/30"
            >
              Talk to Our Team
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-8 mt-6 pt-8 border-t border-white/10 w-full">
            <div className="flex items-center gap-2 text-gray-500 text-xs font-bold">
              <i className="ri-shield-check-line text-[#00cfff] text-base"></i>
              Licensed LDA #2018007072
            </div>
            <div className="flex items-center gap-2 text-gray-500 text-xs font-bold">
              <i className="ri-time-line text-[#00cfff] text-base"></i>
              48-Hour Turnaround
            </div>
            <div className="flex items-center gap-2 text-gray-500 text-xs font-bold">
              <i className="ri-money-dollar-circle-line text-[#00cfff] text-base"></i>
              100% Flat Fee
            </div>
            <div className="flex items-center gap-2 text-gray-500 text-xs font-bold">
              <i className="ri-translate-2 text-[#00cfff] text-base"></i>
              English &amp; Español
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default WhyUsPage;
