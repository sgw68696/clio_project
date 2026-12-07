import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';

const steps = [
  {
    number: '01',
    title: 'Getting Started',
    subtitle: 'You reach out. We take it from there.',
    description:
      'Once you contact us, we create a secure client profile for you in our system immediately. No waiting rooms. No scheduling 3 weeks out. Your matter is opened, tracked, and organized from day one.',
    stat: '< 24hrs',
    statLabel: 'to open your matter',
    icon: 'ri-user-add-line',
    detail: [
      'Secure client profile created instantly',
      'Matter tracked from day one',
      'All documents organized in one place',
    ],
    color: '#00cfff',
  },
  {
    number: '02',
    title: 'Personalized Intake',
    subtitle: 'No confusing forms. No legal jargon.',
    description:
      "You'll receive a digital intake form by email — fill it out on your own time, from your couch, in your pajamas. We gather exactly what we need to prepare the right documents for your specific situation.",
    stat: '100%',
    statLabel: 'digital — no office visit needed',
    icon: 'ri-file-list-3-line',
    detail: [
      'Digital form sent directly to your email',
      'Complete it at your own pace',
      'Tailored to your specific legal situation',
    ],
    color: '#00cfff',
  },
  {
    number: '03',
    title: 'Secure Client Portal',
    subtitle: 'Your private hub for everything.',
    description:
      "We invite you to your own private client portal — a secure environment where you can upload documents, track your matter's progress in real time, and communicate directly with our team. No more email chains. No more confusion.",
    stat: '256-bit',
    statLabel: 'encrypted secure portal',
    icon: 'ri-shield-keyhole-line',
    detail: [
      'Safely upload or download documents',
      "Track your matter's progress live",
      'Communicate directly with our team',
    ],
    color: '#00cfff',
  },
  {
    number: '04',
    title: 'Matter Creation & Review',
    subtitle: 'We review every detail before we draft a single word.',
    description:
      'After receiving your intake, we create your matter in our system and link it to the correct legal category — family law, small claims, eviction, and more. This ensures the right documents get prepared the first time.',
    stat: '48hrs',
    statLabel: 'average turnaround',
    icon: 'ri-search-eye-line',
    detail: [
      'Linked to correct legal category automatically',
      'Details reviewed before drafting begins',
      'Family law, small claims, eviction & more',
    ],
    color: '#00cfff',
  },
  {
    number: '05',
    title: 'Drafting & Preparation',
    subtitle: 'Court-ready documents. Every time.',
    description:
      'Our team drafts your customized legal documents with precision. Depending on your service, we may follow up with additional questions to make sure everything is accurate before it goes to you.',
    stat: '1,000+',
    statLabel: 'documents prepared',
    icon: 'ri-quill-pen-line',
    detail: [
      'Customized to your exact situation',
      'Follow-up questions if needed for accuracy',
      'Court-ready formatting guaranteed',
    ],
    color: '#00cfff',
  },
  {
    number: '06',
    title: 'Delivery & Next Steps',
    subtitle: "Your documents are ready. Here's what to do next.",
    description:
      "Once your documents are complete, we deliver them securely through your client portal. We don't just hand you a PDF and disappear — we provide clear guidance on filing, submitting, and what to expect next so you can move forward with confidence.",
    stat: '98%',
    statLabel: 'client satisfaction rate',
    icon: 'ri-send-plane-line',
    detail: [
      'Secure delivery through your client portal',
      'Filing and submission guidance included',
      'Clear next steps so nothing falls through',
    ],
    color: '#00cfff',
  },
  {
    number: '07',
    title: 'Ongoing Support',
    subtitle: "We don't disappear after delivery.",
    description:
      "Need updates or adjustments? Log back into your portal anytime to request changes, resend forms, or message us directly. We're here for the long haul — not just the transaction.",
    stat: 'Always',
    statLabel: 'available through your portal',
    icon: 'ri-customer-service-2-line',
    detail: [
      'Request changes anytime through your portal',
      'Resend forms with one click',
      'Direct messaging with our team',
    ],
    color: '#00cfff',
  },
];

const guarantees = [
  { icon: 'ri-time-line', label: '48-Hour Turnaround', sub: 'Or we rush it for free' },
  { icon: 'ri-shield-check-line', label: 'Flat Fee Pricing', sub: 'No surprise bills. Ever.' },
  { icon: 'ri-lock-line', label: 'Secure Portal', sub: '256-bit encrypted' },
  { icon: 'ri-customer-service-2-line', label: 'Ongoing Support', sub: 'We stay until it\'s done' },
];

const WhatToExpectPage = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [visibleSteps, setVisibleSteps] = useState<Set<number>>(new Set());
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    stepRefs.current.forEach((ref, i) => {
      if (!ref) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setVisibleSteps((prev) => new Set([...prev, i]));
            setActiveStep(i);
          }
        },
        { threshold: 0.4 }
      );
      obs.observe(ref);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white font-['Inter',sans-serif]">
      <Navbar />

      {/* HERO */}
      <section className="relative bg-[#00cfff] pt-[88px] overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-full h-full"
            style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 60px, rgba(255,255,255,0.03) 60px, rgba(255,255,255,0.03) 61px), repeating-linear-gradient(90deg, transparent, transparent 60px, rgba(255,255,255,0.03) 60px, rgba(255,255,255,0.03) 61px)' }}
          />
        </div>
        <div className="relative w-full px-6 lg:px-16 py-20 lg:py-28">
          <div className="max-w-5xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-black/10 border border-black/20 rounded-full px-4 py-1.5 mb-8">
              <div className="w-2 h-2 rounded-full bg-black animate-pulse" />
              <span className="text-black text-xs font-bold tracking-widest uppercase">The Process</span>
            </div>
            <h1 className="text-5xl lg:text-7xl font-black text-black leading-none tracking-tight mb-6">
              WHAT TO<br />
              <span className="text-white">EXPECT.</span>
            </h1>
            <p className="text-xl lg:text-2xl text-black/70 max-w-2xl mx-auto mb-4 leading-relaxed">
              7 steps. Flat fee. 48-hour turnaround.
            </p>
            <p className="text-base text-black/60 max-w-xl mx-auto mb-12">
              No attorneys. No hourly billing. No confusion. Here's exactly what happens from the moment you reach out to the moment your documents are in your hands.
            </p>

            {/* Quick stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-3xl mx-auto">
              {[
                { val: '7', label: 'Simple Steps' },
                { val: '48hrs', label: 'Avg Turnaround' },
                { val: '$149+', label: 'Starting Price' },
                { val: '1K+', label: 'Docs Prepared' },
              ].map((s) => (
                <div key={s.label} className="bg-black/10 border border-black/15 rounded-lg p-4">
                  <div className="text-2xl lg:text-3xl font-black text-black">{s.val}</div>
                  <div className="text-xs text-black/60 mt-1 font-medium">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 w-full h-16 bg-gradient-to-t from-white to-transparent pointer-events-none" />
      </section>

      {/* PROCESS STEPS */}
      <section className="py-20 lg:py-28 bg-white">
        <div className="w-full px-6 lg:px-16 max-w-6xl mx-auto">

          {/* Step progress indicator */}
          <div className="hidden lg:flex items-center justify-center gap-0 mb-20">
            {steps.map((s, i) => (
              <div key={i} className="flex items-center">
                <button
                  onClick={() => {
                    stepRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black border-2 transition-all duration-300 cursor-pointer whitespace-nowrap ${
                    visibleSteps.has(i)
                      ? 'bg-[#00cfff] border-[#00cfff] text-black'
                      : 'bg-white border-gray-200 text-gray-400'
                  }`}
                >
                  {s.number}
                </button>
                {i < steps.length - 1 && (
                  <div className={`w-12 h-0.5 transition-all duration-500 ${visibleSteps.has(i) ? 'bg-[#00cfff]' : 'bg-gray-200'}`} />
                )}
              </div>
            ))}
          </div>

          {/* Steps */}
          <div className="flex flex-col gap-0">
            {steps.map((step, i) => (
              <div
                key={i}
                ref={(el) => { stepRefs.current[i] = el; }}
                className={`transition-all duration-700 ${visibleSteps.has(i) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
              >
                <div className={`grid grid-cols-1 lg:grid-cols-2 gap-0 ${i % 2 === 0 ? '' : ''}`}>
                  {/* Number + icon side */}
                  <div className={`${i % 2 === 1 ? 'lg:order-2' : ''} bg-black p-10 lg:p-16 flex flex-col justify-center`}>
                    <div className="flex items-start gap-6 mb-8">
                      <div className="text-7xl lg:text-9xl font-black text-white/10 leading-none select-none">
                        {step.number}
                      </div>
                      <div className="w-14 h-14 flex items-center justify-center bg-[#00cfff]/10 border border-[#00cfff]/30 rounded-lg mt-2 flex-shrink-0">
                        <i className={`${step.icon} text-2xl text-[#00cfff]`}></i>
                      </div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-lg p-6">
                      <div className="text-4xl lg:text-5xl font-black text-[#00cfff] leading-none">{step.stat}</div>
                      <div className="text-sm text-gray-400 mt-2 font-medium">{step.statLabel}</div>
                    </div>
                  </div>

                  {/* Content side */}
                  <div className={`${i % 2 === 1 ? 'lg:order-1' : ''} bg-white border border-gray-100 p-10 lg:p-16 flex flex-col justify-center`}>
                    <div className="inline-flex items-center gap-2 mb-4">
                      <div className="w-6 h-0.5 bg-[#00cfff]" />
                      <span className="text-xs font-bold text-[#00cfff] tracking-widest uppercase">Step {step.number}</span>
                    </div>
                    <h2 className="text-3xl lg:text-4xl font-black text-gray-900 mb-3 leading-tight">{step.title}</h2>
                    <p className="text-base font-bold text-gray-500 mb-5 italic">{step.subtitle}</p>
                    <p className="text-gray-600 leading-relaxed mb-8 text-base">{step.description}</p>
                    <ul className="flex flex-col gap-3">
                      {step.detail.map((d, di) => (
                        <li key={di} className="flex items-start gap-3">
                          <div className="w-5 h-5 flex items-center justify-center bg-[#00cfff] rounded-full flex-shrink-0 mt-0.5">
                            <i className="ri-check-line text-xs text-black font-black"></i>
                          </div>
                          <span className="text-sm text-gray-700 font-medium">{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Connector */}
                {i < steps.length - 1 && (
                  <div className="flex justify-center py-0">
                    <div className="w-0.5 h-8 bg-gray-200" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* GUARANTEE STRIP */}
      <section className="bg-black py-16">
        <div className="w-full px-6 lg:px-16 max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-black text-white mb-3">
              OUR PROMISE TO YOU
            </h2>
            <p className="text-gray-400 text-base">Every single client. Every single time.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {guarantees.map((g, i) => (
              <div key={i} className="bg-white/5 border border-white/10 rounded-lg p-6 text-center">
                <div className="w-12 h-12 flex items-center justify-center bg-[#00cfff]/10 border border-[#00cfff]/30 rounded-lg mx-auto mb-4">
                  <i className={`${g.icon} text-xl text-[#00cfff]`}></i>
                </div>
                <div className="text-base font-black text-white mb-1">{g.label}</div>
                <div className="text-xs text-gray-400">{g.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMPARISON: US vs ATTORNEY */}
      <section className="py-20 lg:py-28 bg-white">
        <div className="w-full px-6 lg:px-16 max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl lg:text-5xl font-black text-gray-900 mb-4">
              THE SAME RESULT.<br />
              <span className="text-[#00cfff]">A FRACTION OF THE COST.</span>
            </h2>
            <p className="text-gray-500 text-base max-w-xl mx-auto">
              Attorneys charge $350/hr for the same forms we prepare at a flat fee. Here's what the process looks like side by side.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-0 border border-gray-200 rounded-lg overflow-hidden">
            {/* Header */}
            <div className="bg-gray-50 p-4 border-b border-gray-200 text-xs font-bold text-gray-400 uppercase tracking-wider">Step</div>
            <div className="bg-[#00cfff] p-4 border-b border-[#00cfff] text-center">
              <div className="text-xs font-black text-black uppercase tracking-wider">Legal Doc Genie</div>
            </div>
            <div className="bg-gray-900 p-4 border-b border-gray-800 text-center">
              <div className="text-xs font-black text-gray-400 uppercase tracking-wider">Traditional Attorney</div>
            </div>

            {[
              ['Initial Contact', 'Fill out our form online', 'Schedule a $300 consultation'],
              ['Intake Process', 'Digital form via email', 'In-person meeting, hourly billing starts'],
              ['Document Prep', 'Flat fee, 48-hr turnaround', '$350/hr, weeks of back-and-forth'],
              ['Communication', 'Secure portal, direct messaging', 'Phone tag, billed per call'],
              ['Delivery', 'Secure portal download', 'Mailed or picked up, extra fees'],
              ['Ongoing Support', 'Always available in your portal', 'New retainer required'],
              ['Total Cost', 'Phase 1 packages: $1,799–$3,997', '$3,000 – $15,000+'],
            ].map(([step, us, them], i) => (
              <>
                <div key={`step-${i}`} className={`p-4 border-b border-gray-100 text-sm font-bold text-gray-700 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>{step}</div>
                <div key={`us-${i}`} className={`p-4 border-b border-gray-100 text-sm text-gray-800 font-medium ${i % 2 === 0 ? 'bg-[#00cfff]/5' : 'bg-[#00cfff]/10'}`}>
                  <div className="flex items-start gap-2">
                    <i className="ri-check-line text-[#00cfff] font-black mt-0.5 flex-shrink-0"></i>
                    <span>{us}</span>
                  </div>
                </div>
                <div key={`them-${i}`} className={`p-4 border-b border-gray-100 text-sm text-gray-400 ${i % 2 === 0 ? 'bg-gray-50' : 'bg-gray-100/50'}`}>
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

      {/* OBJECTION KILLER */}
      <section className="py-20 lg:py-24 bg-gray-50">
        <div className="w-full px-6 lg:px-16 max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl lg:text-5xl font-black text-gray-900 mb-4">
              STILL HAVE QUESTIONS?
            </h2>
            <p className="text-gray-500 text-base">We've heard every objection. Here are the honest answers.</p>
          </div>
          <div className="flex flex-col gap-4">
            {[
              {
                q: 'How is this legal without an attorney?',
                a: "We are a licensed Legal Document Preparation company. We don't give legal advice — we prepare the documents you need to represent yourself in court. This is 100% legal and recognized in Florida.",
              },
              {
                q: 'What if my situation is complicated?',
                a: "Most situations are more straightforward than people think. Our intake process is designed to capture the details of your specific case. If your matter is genuinely too complex for document prep, we'll tell you upfront — we won't take your money and waste your time.",
              },
              {
                q: 'What if I need changes after delivery?',
                a: "Log back into your portal and request changes directly. We don't disappear after delivery. Adjustments, resends, and follow-up questions are all handled through your secure client portal.",
              },
              {
                q: 'Is my information actually secure?',
                a: "Yes. Your client portal uses 256-bit encryption — the same standard used by banks. We never share your information with third parties. Your matter is private, period.",
              },
              {
                q: 'How fast is 48 hours really?',
                a: "Most documents are delivered within 48 business hours of receiving your completed intake form. Complex matters may take slightly longer, and we'll always communicate proactively if that's the case.",
              },
            ].map((item, i) => (
              <FaqItem key={i} q={item.q} a={item.a} />
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="bg-black py-20 lg:py-28">
        <div className="w-full px-6 lg:px-16 max-w-4xl mx-auto text-center">
          <div className="text-5xl lg:text-7xl font-black text-white mb-6 leading-none">
            READY TO<br />
            <span className="text-[#00cfff]">GET STARTED?</span>
          </div>
          <p className="text-gray-400 text-lg mb-4 max-w-xl mx-auto">
            The process takes minutes to start. Your documents are ready in 48 hours. Flat fee. No surprises.
          </p>
          <p className="text-gray-500 text-sm mb-12">
            Join over 1,000 Floridians who chose the smarter way to handle legal documents.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="https://puzzfn-jt.myshopify.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#00cfff] text-black font-black text-lg px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-white transition-colors"
            >
              Get Started Today →
            </a>
            <Link
              to="/services"
              className="border-2 border-white text-white font-black text-lg px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-white hover:text-black transition-colors"
            >
              View All Services
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-6 text-sm text-gray-500">
            <span className="flex items-center gap-2"><i className="ri-check-line text-[#00cfff]"></i> Flat fee pricing</span>
            <span className="flex items-center gap-2"><i className="ri-check-line text-[#00cfff]"></i> 48-hr turnaround</span>
            <span className="flex items-center gap-2"><i className="ri-check-line text-[#00cfff]"></i> Secure client portal</span>
            <span className="flex items-center gap-2"><i className="ri-check-line text-[#00cfff]"></i> Ongoing support</span>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

const FaqItem = ({ q, a }: { q: string; a: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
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
        <div className="px-6 pb-6 text-gray-600 text-sm leading-relaxed border-t border-gray-100 pt-4">
          {a}
        </div>
      )}
    </div>
  );
};

export default WhatToExpectPage;
