import { useState } from 'react';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';

const faqCategories = [
  {
    category: 'Who We Are',
    icon: 'ri-shield-check-line',
    tagline: 'Before you ask — here\'s the truth.',
    faqs: [
      {
        q: 'Are you attorneys? Do you give legal advice?',
        a: 'No. And that\'s the point. We are a licensed, bonded Legal Document Assistant (LDA #2018007072) registered with Los Angeles County. We prepare the exact same court forms attorneys use — without the $300/hr price tag. If you need legal advice, contact your local bar association. If you need the paperwork done right and fast, you\'re in the right place.',
        badge: 'Important',
      },
      {
        q: 'Why should I use The Legal Document Genie instead of an attorney?',
        a: 'Because attorneys charge $3,000–$15,000+ for paperwork that takes us 48 hours at a flat fee. We don\'t bill by the hour. We don\'t nickel-and-dime you. We prepare your documents, you file them, you keep your money. Simple.',
        badge: null,
      },
      {
        q: 'Do you have Spanish-speaking staff?',
        a: 'Yes. Many of our team members are fully bilingual. We serve you in English and Español — no translator needed, no extra charge.',
        badge: null,
      },
    ],
  },
  {
    category: 'How It Works',
    icon: 'ri-route-line',
    tagline: 'The process is simple. That\'s the whole point.',
    faqs: [
      {
        q: 'What does the process actually look like?',
        a: 'Step 1: Choose your service and pay the flat fee. Step 2: Complete our intake form — takes about 10 minutes. Step 3: We prepare your documents within 48 hours. Step 4: You receive your completed paperwork, ready to file. That\'s it. No office visits. No back-and-forth. No waiting weeks.',
        badge: null,
      },
      {
        q: 'Do I have to come to your office?',
        a: '100% remote. Everything is done online. You never have to leave your house. We built this specifically so you don\'t have to take time off work, find parking, or sit in a waiting room.',
        badge: null,
      },
      {
        q: 'I live outside of California — can you help me?',
        a: 'Not yet. We currently serve California only. But we\'re expanding to other states soon. If you\'re outside CA, get on our early access list and we\'ll notify you the moment we launch in your state.',
        badge: 'Coming Soon',
      },
    ],
  },
  {
    category: 'Pricing & Fees',
    icon: 'ri-money-dollar-circle-line',
    tagline: 'No hourly billing. No surprises. Ever.',
    faqs: [
      {
        q: 'Do you charge by the hour?',
        a: 'Never. One flat fee. That\'s it. You know exactly what you\'re paying before you start. No "oh by the way" charges at the end. No billing for every email. One price, done.',
        badge: 'Flat Fee',
      },
      {
        q: 'Are court filing fees included in your price?',
        a: 'No — court filing fees are paid directly to the court, not to us. They vary by county and case type. However, if you qualify for a fee waiver, we can help you prepare that paperwork too. Many of our clients pay $0 in court fees.',
        badge: null,
      },
      {
        q: 'What\'s the cheapest way to get started?',
        a: 'Our services start at $149. Compare that to the $3,000–$15,000 minimum most attorneys charge for the same paperwork. You do the math.',
        badge: null,
      },
    ],
  },
  {
    category: 'Hours & Availability',
    icon: 'ri-time-line',
    tagline: 'We work when you need us. Not the other way around.',
    faqs: [
      {
        q: 'What are your hours?',
        a: '24/7. We don\'t have "office hours." You can reach us any time, any day. We built this business around your schedule — not ours. Most attorneys are 9–5, Monday–Friday. We\'re not most attorneys.',
        badge: '24/7',
      },
      {
        q: 'How fast will I get my documents?',
        a: 'Standard turnaround is 48 hours from the time you complete your intake form. Need it faster? Contact us — we do our best to accommodate urgent situations.',
        badge: null,
      },
    ],
  },
];

const stats = [
  { value: '48hrs', label: 'Average Turnaround' },
  { value: '$149', label: 'Starting Price' },
  { value: '$0/hr', label: 'Hourly Billing' },
  { value: '24/7', label: 'Availability' },
];

const FaqsPage = () => {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const toggle = (key: string) => setOpenKey(openKey === key ? null : key);

  const allFaqs = faqCategories.flatMap((cat) =>
    cat.faqs.map((faq) => ({ ...faq, category: cat.category }))
  );

  const displayedCategories =
    activeCategory === 'All'
      ? faqCategories
      : faqCategories.filter((c) => c.category === activeCategory);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* Hero — full black, punchy */}
      <div className="w-full bg-black pt-[88px]" data-navbar-white>
        <div className="max-w-5xl mx-auto px-6 lg:px-10 py-20 flex flex-col items-center text-center gap-6">
          <div className="inline-block bg-[#00cfff] text-black text-xs font-black tracking-widest uppercase px-4 py-2">
            No Fluff. No Jargon. Just Answers.
          </div>
          <h1 className="text-5xl lg:text-7xl font-black text-white leading-none tracking-tight">
            EVERY QUESTION<br />
            <span className="text-[#00cfff]">ANSWERED.</span>
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl leading-relaxed">
            We get it — you have questions. Here are the real answers. No corporate speak, no runaround, no "consult an attorney for that."
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 mt-2">
            <div className="flex items-center gap-2 text-gray-400 text-sm font-bold">
              <i className="ri-question-answer-line text-[#00cfff] text-base"></i>
              {allFaqs.length} Questions Answered
            </div>
            <div className="w-px h-4 bg-white/20"></div>
            <div className="flex items-center gap-2 text-gray-400 text-sm font-bold">
              <i className="ri-translate-2 text-[#00cfff] text-base"></i>
              English &amp; Español
            </div>
            <div className="w-px h-4 bg-white/20"></div>
            <div className="flex items-center gap-2 text-gray-400 text-sm font-bold">
              <i className="ri-shield-check-line text-[#00cfff] text-base"></i>
              Licensed LDA #2018007072
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="w-full border-t border-white/10">
          <div className="max-w-5xl mx-auto px-6 lg:px-10 py-6 grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col items-center text-center">
                <span className="text-3xl font-black text-[#00cfff]">{s.value}</span>
                <span className="text-gray-500 text-xs font-bold uppercase tracking-wider mt-1">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* "What we are NOT" bar */}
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

      {/* Category filter tabs */}
      <div className="w-full px-6 lg:px-10 py-8 bg-white border-b border-gray-100 sticky top-[72px] z-30">
        <div className="max-w-5xl mx-auto flex flex-wrap gap-2 justify-center">
          {['All', ...faqCategories.map((c) => c.category)].map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-5 py-2 rounded-full text-sm font-black whitespace-nowrap cursor-pointer transition-all border-2 ${
                activeCategory === cat
                  ? 'bg-black text-white border-black'
                  : 'bg-white text-black border-black/20 hover:border-black'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* FAQ accordion */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-6 lg:px-10 py-16">
        <div className="flex flex-col gap-16">
          {displayedCategories.map((cat) => (
            <div key={cat.category}>
              {/* Category header */}
              <div className="mb-8 pb-6 border-b-4 border-black">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 flex items-center justify-center bg-black rounded-none">
                    <i className={`${cat.icon} text-[#00cfff] text-lg`}></i>
                  </div>
                  <h2 className="text-2xl font-black text-black uppercase tracking-tight">{cat.category}</h2>
                </div>
                <p className="text-gray-500 text-sm font-semibold ml-13 pl-1">{cat.tagline}</p>
              </div>

              {/* FAQs */}
              <div className="flex flex-col gap-0 border-2 border-black">
                {cat.faqs.map((faq, i) => {
                  const key = `${cat.category}-${i}`;
                  const isOpen = openKey === key;
                  return (
                    <div
                      key={key}
                      className={`transition-all ${i !== 0 ? 'border-t-2 border-black' : ''}`}
                    >
                      <button
                        className="w-full flex items-start justify-between px-6 py-6 text-left cursor-pointer hover:bg-gray-50 transition-colors gap-4"
                        onClick={() => toggle(key)}
                      >
                        <div className="flex items-start gap-3 flex-1">
                          <span className="text-gray-300 font-black text-sm mt-0.5 flex-shrink-0 w-6">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <div className="flex flex-col gap-1">
                            {faq.badge && (
                              <span className={`inline-block text-xs font-black px-2 py-0.5 w-fit ${
                                faq.badge === 'Important' ? 'bg-red-500 text-white' :
                                faq.badge === 'Coming Soon' ? 'bg-gray-200 text-gray-700' :
                                faq.badge === 'Flat Fee' ? 'bg-[#00cfff] text-black' :
                                faq.badge === '24/7' ? 'bg-black text-[#00cfff]' :
                                'bg-black text-white'
                              }`}>
                                {faq.badge}
                              </span>
                            )}
                            <span className="text-base font-black text-black leading-snug">{faq.q}</span>
                          </div>
                        </div>
                        <div className={`w-8 h-8 flex items-center justify-center flex-shrink-0 transition-colors ${isOpen ? 'bg-black text-[#00cfff]' : 'bg-black/10 text-black'}`}>
                          <i className={`${isOpen ? 'ri-subtract-line' : 'ri-add-line'} text-base`}></i>
                        </div>
                      </button>
                      {isOpen && (
                        <div className="px-6 pb-6 pl-[3.75rem] bg-gray-50 border-t-2 border-black/10">
                          <p className="text-gray-700 text-sm leading-relaxed font-medium pt-4">{faq.a}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* "Still not convinced?" Hormozi-style close */}
        <div className="mt-20 bg-black px-8 py-14 flex flex-col items-center text-center gap-6">
          <p className="text-[#00cfff] text-xs font-black tracking-widest uppercase">You Have Two Options</p>
          <h3 className="text-3xl lg:text-5xl font-black text-white leading-tight">
            Keep Googling.<br />
            <span className="text-[#00cfff]">Or Just Get It Done.</span>
          </h3>
          <p className="text-gray-400 text-base max-w-xl leading-relaxed">
            You can spend the next 3 hours reading legal forums written by people who aren't lawyers either — or you can pay a flat fee, hand us the intake form, and have your documents in 48 hours.
          </p>
          <p className="text-gray-500 text-sm font-bold">
            The paperwork doesn't go away. The question is just how much you want to pay for it.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 mt-2">
            <a
              href="https://puzzfn-jt.myshopify.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#00cfff] text-black font-black px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm uppercase tracking-wider"
            >
              Get Started — Flat Fee
            </a>
            <a
              href="/contact-us"
              className="bg-transparent text-white font-black px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-white/10 transition-colors text-sm uppercase tracking-wider border-2 border-white/30"
            >
              Still Have Questions?
            </a>
          </div>
        </div>

        {/* Trust strip */}
        <div className="mt-8 border-2 border-black px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center bg-[#00cfff]">
              <i className="ri-shield-check-line text-black text-lg"></i>
            </div>
            <div>
              <p className="text-black font-black text-sm">Licensed &amp; Bonded</p>
              <p className="text-gray-500 text-xs">LDA #2018007072 — Los Angeles County</p>
            </div>
          </div>
          <div className="w-px h-8 bg-black/10 hidden sm:block"></div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center bg-[#00cfff]">
              <i className="ri-translate-2 text-black text-lg"></i>
            </div>
            <div>
              <p className="text-black font-black text-sm">Bilingual Support</p>
              <p className="text-gray-500 text-xs">English &amp; Español — No Extra Charge</p>
            </div>
          </div>
          <div className="w-px h-8 bg-black/10 hidden sm:block"></div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center bg-[#00cfff]">
              <i className="ri-time-line text-black text-lg"></i>
            </div>
            <div>
              <p className="text-black font-black text-sm">Open 24/7</p>
              <p className="text-gray-500 text-xs">We work around your schedule</p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default FaqsPage;
