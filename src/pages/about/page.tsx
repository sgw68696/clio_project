import { Link } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';

const stats = [
  { value: '10,000+', label: 'Documents Prepared' },
  { value: '48hrs', label: 'Avg. Turnaround' },
  { value: '$149', label: 'Starting Price' },
  { value: '24/7', label: 'Always Available' },
];

const originStory = [
  {
    number: '01',
    title: 'The Problem Was Everywhere.',
    desc: 'We watched friends, family, and neighbors skip the legal help they needed — not because they didn\'t deserve it, but because they couldn\'t afford it. A simple divorce shouldn\'t cost $8,500. An eviction shouldn\'t drain your savings.',
  },
  {
    number: '02',
    title: 'The Paperwork Was the Same.',
    desc: 'Attorneys charge $300/hour for forms anyone can fill out. The court doesn\'t care who completes them — it just needs them done correctly. That\'s not $8,500 of expertise. That\'s a few hours of focused work.',
  },
  {
    number: '03',
    title: 'So We Built the Alternative.',
    desc: 'Licensed. Bonded. Professional. But priced for real people. We cut the overhead, the fancy offices, and the hourly billing games. You get the same documents. You keep your money.',
  },
];

const credibility = [
  {
    icon: 'ri-shield-check-line',
    title: 'LDA #2018007072.',
    desc: 'Registered with Los Angeles County. Not a random website. A real, verifiable business you can look up yourself.',
    proof: 'Verify Online',
  },
  {
    icon: 'ri-award-line',
    title: 'Licensed & Bonded.',
    desc: 'We carry the required bonds and insurance. If something goes wrong, you\'re protected. Most "document services" can\'t say that.',
    proof: 'Full Coverage',
  },
  {
    icon: 'ri-map-pin-line',
    title: 'All of California.',
    desc: 'Remote doesn\'t mean unaccountable. We serve all 58 California counties with the same speed and quality.',
    proof: '58 Counties',
  },
  {
    icon: 'ri-time-line',
    title: '5+ Years Running.',
    desc: 'We\'re not a pop-up shop. We\'ve prepared over 10,000 documents. We\'ve seen it all — and we know how to handle it.',
    proof: '10,000+ Docs',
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

const AboutPage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* ── HERO ── */}
      <div className="w-full bg-black pt-[88px]" data-navbar-white>
        <div className="max-w-5xl mx-auto px-6 lg:px-10 py-20 flex flex-col items-center text-center gap-6">
          <div className="inline-block bg-[#00cfff] text-black text-xs font-black tracking-widest uppercase px-4 py-2">
            Our Story
          </div>
          <h1 className="text-5xl lg:text-7xl font-black text-white leading-none tracking-tight">
            WE EXIST BECAUSE<br />
            <span className="text-[#00cfff]">$8,500</span><br />
            <span className="text-white">IS RIDICULOUS.</span>
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl leading-relaxed">
            The Legal Document Genie was built for one reason: too many people were going without legal help because they couldn\'t afford attorney prices. We fixed that.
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
            <Link
              to="/contact-us"
              className="bg-transparent text-white font-black px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-white/10 transition-colors text-sm uppercase tracking-wider border-2 border-white/30"
            >
              Talk to Our Team
            </Link>
          </div>
        </div>

        {/* Stats bar */}
        <div className="w-full border-t border-white/10">
          <div className="max-w-5xl mx-auto px-6 lg:px-10 py-8 grid grid-cols-2 sm:grid-cols-4 gap-6">
            {stats.map((s) => (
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

      {/* ── ORIGIN STORY ── */}
      <div className="w-full px-6 lg:px-10 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col items-center text-center gap-4 mb-16">
            <div className="inline-block bg-black text-[#00cfff] text-xs font-black tracking-widest uppercase px-4 py-2">
              How We Started
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-black leading-tight">
              The Story Behind<br />
              <span className="text-[#00cfff]">The Genie.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-16">
            <div className="w-full h-[460px] overflow-hidden border-2 border-black flex-shrink-0">
              <img
                src="https://readdy.ai/api/search-image?query=confident%20diverse%20professionals%20working%20together%20at%20a%20modern%20desk%20with%20legal%20documents%20and%20laptops%2C%20clean%20white%20office%20environment%2C%20bright%20natural%20lighting%2C%20focused%20and%20determined%20expressions%2C%20minimalist%20workspace%20with%20black%20and%20white%20accents%2C%20high%20contrast%20professional%20photography%20style&width=800&height=600&seq=about-mission-hormozi-1&orientation=landscape"
                alt="Our Mission"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="flex flex-col gap-6">
              <p className="text-gray-600 text-base leading-relaxed">
                It started with a simple question: <strong className="text-black font-black">Why does filling out court forms cost $8,500?</strong>
              </p>
              <p className="text-gray-600 text-base leading-relaxed">
                We watched friends drain their savings for simple divorces. We saw landlords lose months of rent because they couldn\'t afford eviction attorneys. We met entrepreneurs who gave up on their LLC because the legal fees were more than their startup budget.
              </p>
              <p className="text-gray-600 text-base leading-relaxed">
                The paperwork wasn\'t the problem. The pricing was.
              </p>
              <div className="bg-black px-6 py-5 flex items-start gap-4">
                <div className="w-10 h-10 flex items-center justify-center bg-[#00cfff] flex-shrink-0">
                  <i className="ri-lightbulb-line text-black text-lg"></i>
                </div>
                <div>
                  <p className="text-white font-black text-sm">The Realization</p>
                  <p className="text-gray-400 text-xs mt-1">The court doesn\'t care who fills out the forms. It just needs them done right.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-2 border-black">
            {originStory.map((item, i) => (
              <div
                key={item.number}
                className={`p-8 flex flex-col gap-4 ${i < 2 ? 'border-b-2 md:border-b-0 md:border-r-2 border-black' : ''}`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-5xl font-black text-[#00cfff]">{item.number}</span>
                  <div className="w-12 h-px bg-black"></div>
                </div>
                <h3 className="text-xl font-black text-black">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── MISSION ── */}
      <div className="w-full bg-black px-6 lg:px-10 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col items-center text-center gap-4 mb-12">
            <div className="inline-block bg-[#00cfff] text-black text-xs font-black tracking-widest uppercase px-4 py-2">
              Our Mission
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-white leading-tight">
              Legal Help Should Be<br />
              <span className="text-[#00cfff]">Accessible. Not a Luxury.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="flex flex-col gap-6">
              <p className="text-gray-300 text-lg leading-relaxed">
                <strong className="text-white font-black">76% of Californians who need legal help don\'t get it.</strong> Not because they don\'t deserve it. Because they can\'t afford it.
              </p>
              <p className="text-gray-400 text-base leading-relaxed">
                That statistic haunted us. It still does. Every day we meet people who were quoted $5,000, $10,000, $15,000 for paperwork that takes a few hours.
              </p>
              <p className="text-gray-400 text-base leading-relaxed">
                Our mission is simple: <span className="text-[#00cfff] font-black">Change that number.</span> Make legal document preparation affordable, fast, and accessible to everyone in California — not just the wealthy.
              </p>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="bg-white/5 px-5 py-4 border border-white/10">
                  <span className="text-3xl font-black text-[#00cfff]">76%</span>
                  <span className="text-gray-500 text-xs font-bold uppercase tracking-wider block mt-1">Can\'t Afford Legal Help</span>
                </div>
                <div className="bg-white/5 px-5 py-4 border border-white/10">
                  <span className="text-3xl font-black text-[#00cfff]">$1,299</span>
                  <span className="text-gray-500 text-xs font-bold uppercase tracking-wider block mt-1">Divorce Starting Price</span>
                </div>
              </div>
            </div>
            <div className="bg-[#00cfff] p-8 lg:p-12">
              <div className="flex flex-col gap-6">
                <div className="w-16 h-16 flex items-center justify-center bg-black">
                  <i className="ri-double-quotes-l text-[#00cfff] text-3xl"></i>
                </div>
                <p className="text-black text-xl font-black leading-tight">
                  We\'re not trying to replace attorneys. We\'re trying to make sure you don\'t need one for simple paperwork.
                </p>
                <div className="border-t-2 border-black/20 pt-6">
                  <p className="text-black/60 text-sm font-bold">Our Promise</p>
                  <p className="text-black text-sm mt-2">
                    If your case is complex, we\'ll tell you. If you need an attorney, we\'ll say so. We\'d rather lose a sale than mislead someone who genuinely needs legal representation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── CREDIBILITY ── */}
      <div className="w-full px-6 lg:px-10 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col items-center text-center gap-4 mb-12">
            <div className="inline-block bg-black text-[#00cfff] text-xs font-black tracking-widest uppercase px-4 py-2">
              Verify Everything
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-black leading-tight">
              We\'re Not Hiding.<br />
              <span className="text-[#00cfff]">Look Us Up.</span>
            </h2>
            <p className="text-gray-500 text-base max-w-xl">
              Anyone can make a website. Not everyone can show you their license number. Here\'s everything you need to verify we\'re legitimate.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-0 border-2 border-black">
            {credibility.map((item, i) => (
              <div
                key={item.title}
                className={`p-8 flex flex-col gap-4 ${i % 2 === 0 ? 'sm:border-r-2 border-black' : ''} ${i < 2 ? 'border-b-2 border-black' : ''}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="w-14 h-14 flex items-center justify-center bg-black flex-shrink-0">
                    <i className={`${item.icon} text-[#00cfff] text-2xl`}></i>
                  </div>
                  <span className="text-[#00cfff] text-xs font-black uppercase tracking-wider bg-black px-3 py-1">
                    {item.proof}
                  </span>
                </div>
                <h3 className="text-xl font-black text-black">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 bg-gray-50 border-2 border-black px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 flex items-center justify-center bg-black flex-shrink-0">
                <i className="ri-search-line text-[#00cfff] text-xl"></i>
              </div>
              <div>
                <p className="text-black font-black text-sm">Verify Our License</p>
                <p className="text-gray-500 text-xs">California Secretary of State website</p>
              </div>
            </div>
            <a
              href="https://businesssearch.sos.ca.gov/Document/Search"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-black text-[#00cfff] font-black px-6 py-3 whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-xs uppercase tracking-wider"
            >
              Check LDA #2018007072 →
            </a>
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
              <span className="text-[#00cfff]">Here\'s What They Saved.</span>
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

      {/* ── WHAT WE STAND FOR ── */}
      <div className="w-full bg-black px-6 lg:px-10 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col items-center text-center gap-4 mb-12">
            <div className="inline-block bg-[#00cfff] text-black text-xs font-black tracking-widest uppercase px-4 py-2">
              Non-Negotiables
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-white leading-tight">
              What We Stand For.<br />
              <span className="text-[#00cfff]">Always.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border-2 border-white/20 p-8">
              <div className="w-12 h-12 flex items-center justify-center bg-[#00cfff] mb-6">
                <i className="ri-money-dollar-circle-line text-black text-xl"></i>
              </div>
              <h3 className="text-lg font-black text-white mb-3">Flat Fee. Period.</h3>
              <p className="text-gray-400 text-sm leading-relaxed">No hourly billing. No surprise charges. No "it took longer than expected." You see the price before you pay. That\'s it.</p>
            </div>
            <div className="border-2 border-white/20 p-8">
              <div className="w-12 h-12 flex items-center justify-center bg-[#00cfff] mb-6">
                <i className="ri-time-line text-black text-xl"></i>
              </div>
              <h3 className="text-lg font-black text-white mb-3">48 Hours. Not Weeks.</h3>
              <p className="text-gray-400 text-sm leading-relaxed">Court deadlines don\'t wait. Neither should you. We turn documents around in 48 hours because your situation demands speed.</p>
            </div>
            <div className="border-2 border-white/20 p-8">
              <div className="w-12 h-12 flex items-center justify-center bg-[#00cfff] mb-6">
                <i className="ri-24-hours-line text-black text-xl"></i>
              </div>
              <h3 className="text-lg font-black text-white mb-3">24/7. Always.</h3>
              <p className="text-gray-400 text-sm leading-relaxed">Legal emergencies don\'t happen 9-to-5. We\'re here when you need us — midnight, Sunday, holiday. Doesn\'t matter.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
            <div className="border-2 border-white/20 p-8">
              <div className="w-12 h-12 flex items-center justify-center bg-[#00cfff] mb-6">
                <i className="ri-translate-2 text-black text-xl"></i>
              </div>
              <h3 className="text-lg font-black text-white mb-3">Bilingual. No Upcharge.</h3>
              <p className="text-gray-400 text-sm leading-relaxed">Hablamos Español. Fluently. No translator fees. No "bilingual premium." You get the same service in the language you\'re comfortable in.</p>
            </div>
            <div className="border-2 border-white/20 p-8">
              <div className="w-12 h-12 flex items-center justify-center bg-[#00cfff] mb-6">
                <i className="ri-shield-check-line text-black text-xl"></i>
              </div>
              <h3 className="text-lg font-black text-white mb-3">Licensed & Verifiable.</h3>
              <p className="text-gray-400 text-sm leading-relaxed">LDA #2018007072. Look it up. We\'re registered, bonded, and accountable. Not a random website. A real business.</p>
            </div>
            <div className="border-2 border-white/20 p-8">
              <div className="w-12 h-12 flex items-center justify-center bg-[#00cfff] mb-6">
                <i className="ri-heart-line text-black text-xl"></i>
              </div>
              <h3 className="text-lg font-black text-white mb-3">Built for Real People.</h3>
              <p className="text-gray-400 text-sm leading-relaxed">We exist because too many people were going without help. That ends here. Everyone deserves access to legal documents.</p>
            </div>
          </div>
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
          <p className="text-[#00cfff] text-xs font-black tracking-widest uppercase">The Choice Is Yours</p>
          <h2 className="text-4xl lg:text-6xl font-black text-white leading-tight">
            Overpay for Paperwork.<br />
            <span className="text-[#00cfff]">Or Don\'t.</span>
          </h2>
          <p className="text-gray-400 text-base max-w-2xl leading-relaxed">
            We started The Legal Document Genie because we were tired of watching people get ripped off. The court forms are the same. The outcome is the same. The only difference is how much money you keep.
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

export default AboutPage;