import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';

const services = [
  {
    title: 'Divorces',
    slug: '/divorces',
    icon: 'ri-heart-line',
    hook: 'Your marriage is over. Your paperwork shouldn\'t take months.',
    problem: 'Attorneys charge $3,000–$15,000 for the same forms we prepare. Most divorces are uncontested. You don\'t need a lawyer. You need the right documents — done right.',
    outcome: 'We prepare every divorce form, correctly, in 48 hours. Flat fee.',
    priceFrom: 'From $1,799',
    includes: [
      'Divorce Petition & Summons',
      'Marital Settlement Agreement',
      'Parenting Plan & Custody Agreement',
      'Financial Disclosure Forms',
    ],
  },
  {
    title: 'Evictions',
    slug: '/evictions',
    icon: 'ri-home-line',
    hook: 'Non-paying tenant. Every day costs you money.',
    problem: 'Eviction law is brutal if you get the paperwork wrong. One mistake and you start over — from scratch. Attorneys charge $2,000+ just to file. We do it for a flat fee.',
    outcome: 'We prepare every notice, complaint, and response — correctly, fast.',
    priceFrom: 'From $399',
    includes: [
      '3-Day / 30-Day / 60-Day Notices',
      'Unlawful Detainer Complaint',
      'Summons & Civil Case Cover Sheet',
      'Tenant Answer & Defense Docs',
    ],
  },
  {
    title: 'Mediations',
    slug: '/mediations',
    icon: 'ri-scales-line',
    hook: 'Court is expensive. Mediation is not.',
    problem: 'Litigation costs tens of thousands and takes years. Mediation resolves the same disputes in weeks — if you have the right documents. We prepare them.',
    outcome: 'Settlement agreements, confidentiality docs, court-ready filings — 48 hours.',
    priceFrom: 'From $499',
    includes: [
      'Mediation Settlement Agreement',
      'Confidentiality Agreement',
      'Parenting Plans & Asset Division',
      'Stipulated Judgment Preparation',
    ],
  },
  {
    title: 'Small Claims',
    slug: '/small-claims',
    icon: 'ri-money-dollar-circle-line',
    hook: 'Someone owes you money. Go get it.',
    problem: 'Most people never file because they don\'t know how. The SC-100 form alone confuses people into giving up. We handle the paperwork so you can focus on winning.',
    outcome: 'We prepare your claim, demand letter, and enforcement docs — flat fee.',
    priceFrom: 'From $199',
    includes: [
      'Plaintiff\'s Claim & Order (SC-100)',
      'Proof of Service (POS-020)',
      'Demand Letter (pre-filing)',
      'Judgment Enforcement Docs',
    ],
  },
  {
    title: 'Business Formation',
    slug: '/business-formation',
    icon: 'ri-building-2-line',
    hook: 'Stop operating as a person. Start operating as a business.',
    problem: 'Every day you operate without an LLC or S-Corp, you\'re personally liable for everything. Attorneys charge $1,500+ to file the same forms we prepare for a fraction of the cost.',
    outcome: 'LLC, S-Corp, or DBA — every formation document, correctly, in 48 hours.',
    priceFrom: 'From $149',
    includes: [
      'Articles of Organization (LLC-1)',
      'Operating Agreement or Bylaws',
      'IRS Form 2553 (S-Corp Election)',
      'DBA / Fictitious Business Name',
    ],
  },
];

const WhatWeDoPage = () => (
  <div className="min-h-screen flex flex-col bg-white font-['Inter',sans-serif]">
    <Navbar />

    {/* ── HERO: Black, bold, direct ── */}
    <section className="w-full bg-black pt-[88px]">
      <div className="w-full px-6 lg:px-16 py-20 lg:py-28 max-w-7xl mx-auto">
        <div className="flex flex-col gap-6 max-w-4xl">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="bg-[#00cfff] text-black text-xs font-black px-3 py-1 uppercase tracking-widest whitespace-nowrap">What We Do</span>
            <span className="text-white/30 text-xs font-bold uppercase tracking-widest">Licensed · Bonded · Insured</span>
          </div>

          <h1 className="text-5xl lg:text-7xl font-black text-white leading-[1.0] tracking-tight">
            We Prepare<br />
            <span className="text-[#00cfff]">Legal Documents.</span><br />
            You Keep Your Money.
          </h1>

          <p className="text-white/60 text-lg lg:text-xl max-w-2xl leading-relaxed font-medium">
            Attorneys charge $3,000–$15,000 for the same forms we prepare at a flat fee. We're licensed, bonded, and deliver in 48 hours. No hourly billing. No surprises. No attorneys required.
          </p>

          {/* Proof bar */}
          <div className="flex flex-wrap gap-8 mt-2">
            {[
              { num: '5', label: 'Core Services' },
              { num: '48hrs', label: 'Turnaround' },
              { num: '$149', label: 'Starting Price' },
              { num: '100%', label: 'Flat Fee' },
            ].map((s) => (
              <div key={s.label} className="flex flex-col gap-0.5">
                <span className="text-3xl font-black text-[#00cfff]">{s.num}</span>
                <span className="text-xs font-bold text-white/40 uppercase tracking-widest">{s.label}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mt-2">
            <a
              href="https://puzzfn-jt.myshopify.com/collections/all"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#00cfff] text-black font-black text-base px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-white transition-colors text-center"
            >
              Get Started Now &rarr;
            </a>
            <Link
              to="/contact-us"
              className="border-2 border-white/30 text-white font-black text-base px-10 py-4 whitespace-nowrap cursor-pointer hover:border-white transition-colors text-center"
            >
              Talk to Us First
            </Link>
          </div>
        </div>
      </div>
    </section>

    {/* ── WHAT WE ARE NOT ── */}
    <section className="w-full bg-[#00cfff]">
      <div className="w-full px-6 lg:px-16 py-10 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-0 divide-y md:divide-y-0 md:divide-x divide-black/20">
          {[
            { icon: 'ri-close-circle-line', label: 'NOT a Law Firm', desc: 'We don\'t give legal advice. We prepare the documents you need to represent yourself — 100% legal.' },
            { icon: 'ri-close-circle-line', label: 'NOT Hourly Billing', desc: 'One flat fee. You know the exact price before you start. No retainers. No surprise invoices.' },
            { icon: 'ri-close-circle-line', label: 'NOT Slow', desc: '48-hour turnaround. Not weeks. Not months. Your documents, done right, delivered fast.' },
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

    {/* ── SERVICES: One per service, Hormozi style ── */}
    {services.map((service, idx) => (
      <section
        key={service.title}
        id={`service-${idx}`}
        className={`w-full ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f7f7f7]'}`}
      >
        <div className="w-full px-6 lg:px-16 py-16 lg:py-24 max-w-7xl mx-auto">
          <div className={`grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-start`}>

            {/* Content */}
            <div className={`flex flex-col gap-7 ${idx % 2 !== 0 ? 'lg:order-2' : ''}`}>
              {/* Label */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 flex items-center justify-center bg-black rounded-full flex-shrink-0">
                  <i className={`${service.icon} text-[#00cfff] text-lg`}></i>
                </div>
                <span className="text-xs font-black text-black/40 uppercase tracking-[0.2em]">Service 0{idx + 1}</span>
              </div>

              {/* Hook */}
              <div className="flex flex-col gap-3">
                <h2 className="text-4xl lg:text-5xl font-black text-black leading-tight tracking-tight">{service.title}</h2>
                <p className="text-xl font-black text-black/70 leading-snug">{service.hook}</p>
              </div>

              {/* Problem / agitate */}
              <p className="text-sm text-gray-500 leading-relaxed border-l-4 border-[#00cfff] pl-4">{service.problem}</p>

              {/* Outcome */}
              <div className="bg-black text-white px-5 py-4">
                <p className="text-sm font-black leading-snug">{service.outcome}</p>
              </div>

              {/* Price */}
              <div className="flex items-center gap-4">
                <span className="text-3xl font-black text-black">{service.priceFrom}</span>
                <span className="text-xs font-bold text-black/40 uppercase tracking-widest">Flat fee · No surprises</span>
              </div>

              {/* What's included */}
              <div className="flex flex-col gap-2">
                <p className="text-xs font-black text-black/40 uppercase tracking-widest mb-1">What&apos;s Included</p>
                {service.includes.map((item) => (
                  <div key={item} className="flex items-start gap-2.5">
                    <div className="w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="ri-check-line text-black font-black text-sm"></i>
                    </div>
                    <span className="text-sm text-gray-600">{item}</span>
                  </div>
                ))}
              </div>

              {/* CTA */}
              <div className="flex items-center gap-4 flex-wrap">
                <Link
                  to={service.slug}
                  className="bg-black text-white font-black px-8 py-4 text-sm whitespace-nowrap cursor-pointer hover:bg-[#00cfff] hover:text-black transition-colors"
                >
                  See All Packages &rarr;
                </Link>
                <span className="text-xs font-bold text-black/40 flex items-center gap-1.5">
                  <i className="ri-time-line"></i> 48-hour turnaround
                </span>
              </div>
            </div>

            {/* Visual side: stat block */}
            <div className={`${idx % 2 !== 0 ? 'lg:order-1' : ''} flex flex-col gap-4`}>
              <div className="bg-black p-10 lg:p-14 flex flex-col gap-8">
                {/* Big number */}
                <div className="flex flex-col gap-1">
                  <span className="text-8xl lg:text-9xl font-black text-white/10 leading-none select-none">0{idx + 1}</span>
                  <div className="w-12 h-1 bg-[#00cfff]" />
                </div>

                {/* Pain stat */}
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-black text-white/30 uppercase tracking-widest">Attorney Cost</p>
                  <p className="text-4xl font-black text-white/20 line-through leading-none">
                    {['$3,000–$15,000', '$2,000–$5,000', '$3,000–$10,000', '$1,500–$3,000', '$1,500–$3,000'][idx]}
                  </p>
                </div>

                {/* Our price */}
                <div className="bg-[#00cfff]/10 border border-[#00cfff]/30 p-6 flex flex-col gap-1">
                  <p className="text-xs font-black text-[#00cfff] uppercase tracking-widest">Our Flat Fee</p>
                  <p className="text-5xl font-black text-white leading-none">{service.priceFrom}</p>
                  <p className="text-xs text-white/40 mt-1">No hourly billing. No retainer. No surprises.</p>
                </div>

                {/* Micro proof */}
                <div className="flex flex-col gap-3">
                  {[
                    { icon: 'ri-time-line', label: '48-hour turnaround' },
                    { icon: 'ri-shield-check-line', label: 'Licensed & bonded' },
                    { icon: 'ri-lock-line', label: 'Secure client portal' },
                  ].map((p) => (
                    <div key={p.label} className="flex items-center gap-3">
                      <div className="w-7 h-7 flex items-center justify-center bg-[#00cfff]/10 rounded-full flex-shrink-0">
                        <i className={`${p.icon} text-[#00cfff] text-sm`}></i>
                      </div>
                      <span className="text-sm text-white/50 font-medium">{p.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    ))}

    {/* ── OTHER SERVICES ── */}
    <section className="w-full bg-black py-16 lg:py-20">
      <div className="w-full px-6 lg:px-16 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="flex flex-col gap-6">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">Beyond the Core Five</span>
            <h2 className="text-4xl lg:text-5xl font-black text-white leading-tight">
              Need Something<br />We Didn&apos;t List?
            </h2>
            <p className="text-white/50 text-base leading-relaxed max-w-lg">
              We can also help you prepare many other legal documents. Name changes, power of attorney, guardianship, living trusts — if it requires a form, we can prepare it.
            </p>
            <p className="text-white/50 text-sm leading-relaxed max-w-lg border-l-4 border-[#00cfff] pl-4">
              Call us to see how we can help. We won&apos;t take your money if we can&apos;t help you — we&apos;ll tell you upfront.
            </p>
            <div className="flex flex-wrap gap-2">
              {['Name Changes', 'Power of Attorney', 'Living Trusts', 'Guardianship', 'Estate Planning'].map((tag) => (
                <span key={tag} className="text-xs bg-white/10 text-white/60 font-bold px-3 py-1.5 whitespace-nowrap">
                  {tag}
                </span>
              ))}
            </div>
            <Link
              to="/contact-us"
              className="inline-flex items-center gap-2 bg-[#00cfff] text-black font-black text-sm px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-white transition-colors w-fit"
            >
              Contact Us &rarr;
            </Link>
          </div>

          {/* Right: 24/7 block */}
          <div className="bg-white/5 border border-white/10 p-10 flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <p className="text-xs font-black text-[#00cfff] uppercase tracking-widest">Always Available</p>
              <h3 className="text-4xl lg:text-5xl font-black text-white leading-none">
                24 HRS.<br />365 DAYS.
              </h3>
            </div>
            <p className="text-white/50 text-sm leading-relaxed">
              Legal problems don&apos;t wait for business hours. Neither do we. We&apos;re available around the clock because your situation can&apos;t always wait until Monday morning.
            </p>
            <div className="w-full h-px bg-white/10" />
            <p className="text-[#00cfff] font-black text-sm tracking-widest uppercase">
              Done Right. Done Quick.<br />Done Reasonably Priced.
            </p>
            <a
              href="https://puzzfn-jt.myshopify.com/collections/all"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#00cfff] text-black font-black text-sm px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-white transition-colors text-center w-fit"
            >
              Get Started Now &rarr;
            </a>
          </div>
        </div>
      </div>
    </section>

    {/* ── US vs ATTORNEY ── */}
    <section className="w-full bg-white py-20 lg:py-28">
      <div className="w-full px-6 lg:px-16 max-w-5xl mx-auto">
        <div className="flex flex-col gap-3 mb-12">
          <span className="text-xs font-black tracking-[0.2em] uppercase text-black/40">The Math Is Simple</span>
          <h2 className="text-4xl lg:text-5xl font-black text-black leading-tight">
            You Have Two Options.
          </h2>
          <p className="text-gray-500 text-base max-w-xl leading-relaxed mt-1">
            Pay an attorney $3,000–$15,000 for the same documents we prepare at a flat fee. Or don&apos;t. Either way, the paperwork still needs to get done.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-0 border-2 border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="bg-gray-50 p-5 border-b-2 border-gray-200 text-xs font-black text-gray-400 uppercase tracking-wider">The Step</div>
          <div className="bg-[#00cfff] p-5 border-b-2 border-[#00cfff] text-center">
            <div className="text-xs font-black text-black uppercase tracking-wider">Legal Doc Genie</div>
          </div>
          <div className="bg-black p-5 border-b-2 border-gray-800 text-center">
            <div className="text-xs font-black text-gray-400 uppercase tracking-wider">Traditional Attorney</div>
          </div>

          {[
            ['Initial Contact', 'Fill out our form online — instant', 'Schedule a $300 consultation'],
            ['Intake Process', 'Digital form via email, your pace', 'In-person meeting, billing starts'],
            ['Document Prep', 'Flat fee, 48-hr turnaround', '$350/hr, weeks of back-and-forth'],
            ['Communication', 'Secure portal, direct messaging', 'Phone tag, billed per call'],
            ['Delivery', 'Secure portal download', 'Mailed or picked up, extra fees'],
            ['Ongoing Support', 'Always available in your portal', 'New retainer required'],
            ['Total Cost', 'Phase 1 packages: $1,799–$3,997', '$3,000 – $15,000+'],
          ].map(([step, us, them], i) => (
            <>
              <div key={`step-${i}`} className={`p-5 border-b border-gray-100 text-sm font-bold text-gray-700 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>{step}</div>
              <div key={`us-${i}`} className={`p-5 border-b border-gray-100 text-sm text-gray-800 font-medium ${i % 2 === 0 ? 'bg-[#00cfff]/5' : 'bg-[#00cfff]/10'}`}>
                <div className="flex items-start gap-2">
                  <i className="ri-check-line text-[#00cfff] font-black mt-0.5 flex-shrink-0"></i>
                  <span>{us}</span>
                </div>
              </div>
              <div key={`them-${i}`} className={`p-5 border-b border-gray-100 text-sm text-gray-400 ${i % 2 === 0 ? 'bg-gray-50' : 'bg-gray-100/50'}`}>
                <div className="flex items-start gap-2">
                  <i className="ri-close-line text-red-400 mt-0.5 flex-shrink-0"></i>
                  <span>{them}</span>
                </div>
              </div>
            </>
          ))}
        </div>
      </div>
    </section>

    {/* ── FAQ OBJECTION KILLER ── */}
    <section className="w-full bg-[#f7f7f7] py-20 lg:py-28">
      <div className="w-full px-6 lg:px-16 max-w-4xl mx-auto">
        <div className="flex flex-col gap-3 mb-12">
          <span className="text-xs font-black tracking-[0.2em] uppercase text-black/40">Objections</span>
          <h2 className="text-4xl lg:text-5xl font-black text-black leading-tight">
            Still Not Sure?<br />
            <span className="text-[#00cfff]">Here Are the Honest Answers.</span>
          </h2>
        </div>
        <div className="flex flex-col gap-4">
          {[
            {
              q: 'How is this legal without an attorney?',
              a: 'We are a licensed Legal Document Preparation company. We don\'t give legal advice — we prepare the documents you need to represent yourself. This is 100% legal and recognized in Florida.',
            },
            {
              q: 'What if my situation is complicated?',
              a: 'Most situations are more straightforward than people think. Our intake process captures the details of your specific case. If your matter is genuinely too complex for document prep, we\'ll tell you upfront — we won\'t take your money and waste your time.',
            },
            {
              q: 'What if I need changes after delivery?',
              a: 'Log back into your portal and request changes directly. We don\'t disappear after delivery. Adjustments, resends, and follow-up questions are all handled through your secure client portal.',
            },
            {
              q: 'How fast is 48 hours really?',
              a: 'Most documents are delivered within 48 business hours of receiving your completed intake form. Complex matters may take slightly longer — and we\'ll always communicate proactively if that\'s the case.',
            },
            {
              q: 'What if I need more than one service?',
              a: 'We handle it all. Divorce and business formation? Eviction and small claims? We can prepare documents across multiple service areas for the same client. Just reach out and we\'ll scope it out.',
            },
          ].map((item, i) => (
            <FaqItem key={i} q={item.q} a={item.a} />
          ))}
        </div>
        <div className="mt-8">
          <Link
            to="/faqs"
            className="inline-flex items-center gap-2 text-sm font-black text-black hover:text-[#00cfff] transition-colors"
          >
            See all FAQs <i className="ri-arrow-right-line"></i>
          </Link>
        </div>
      </div>
    </section>

    {/* ── FINAL CTA ── */}
    <section className="w-full bg-black py-20 lg:py-28">
      <div className="w-full px-6 lg:px-16 max-w-4xl mx-auto text-center">
        <div className="text-5xl lg:text-7xl font-black text-white mb-6 leading-none tracking-tight">
          STOP PAYING<br />
          <span className="text-[#00cfff]">ATTORNEY PRICES.</span>
        </div>
        <p className="text-white/50 text-lg mb-4 max-w-xl mx-auto leading-relaxed">
          The process takes minutes to start. Your documents are ready in 48 hours. Flat fee. No surprises. No attorneys required.
        </p>
        <p className="text-white/30 text-sm mb-12">
          Join over 1,000 Floridians who chose the smarter way to handle legal documents.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <a
            href="https://puzzfn-jt.myshopify.com/collections/all"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#00cfff] text-black font-black text-lg px-10 py-5 whitespace-nowrap cursor-pointer hover:bg-white transition-colors"
          >
            Get Started Today &rarr;
          </a>
          <Link
            to="/services"
            className="border-2 border-white/30 text-white font-black text-lg px-10 py-5 whitespace-nowrap cursor-pointer hover:border-white transition-colors"
          >
            View All Services
          </Link>
        </div>
        <div className="mt-10 flex flex-wrap justify-center gap-6 text-sm text-white/30">
          <span className="flex items-center gap-2"><i className="ri-check-line text-[#00cfff]"></i> Flat fee pricing</span>
          <span className="flex items-center gap-2"><i className="ri-check-line text-[#00cfff]"></i> 48-hr turnaround</span>
          <span className="flex items-center gap-2"><i className="ri-check-line text-[#00cfff]"></i> Licensed &amp; bonded</span>
          <span className="flex items-center gap-2"><i className="ri-check-line text-[#00cfff]"></i> Ongoing support</span>
        </div>
      </div>
    </section>

    <Footer />
  </div>
);

const FaqItem = ({ q, a }: { q: string; a: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 overflow-hidden bg-white">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-6 text-left cursor-pointer hover:bg-gray-50 transition-colors"
      >
        <span className="font-black text-gray-900 text-base pr-4">{q}</span>
        <div className={`w-8 h-8 flex items-center justify-center bg-black rounded-full flex-shrink-0 transition-transform duration-300 ${open ? 'rotate-45' : ''}`}>
          <i className="ri-add-line text-white text-sm"></i>
        </div>
      </button>
      {open && (
        <div className="px-6 pb-6 text-gray-500 text-sm leading-relaxed border-t border-gray-100 pt-4">
          {a}
        </div>
      )}
    </div>
  );
};

export default WhatWeDoPage;
