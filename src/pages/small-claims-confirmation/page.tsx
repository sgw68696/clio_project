import { useEffect } from 'react';
import { Link } from 'react-router-dom';

const NEXT_STEPS = [
  {
    icon: 'ri-mail-check-line',
    title: 'Order Confirmation Email',
    description: "You'll receive a confirmation email with your order details within a few minutes.",
    timing: 'Within minutes',
    color: 'bg-[#00cfff]/10 text-[#00cfff]',
  },
  {
    icon: 'ri-phone-line',
    title: "We'll Reach Out to You",
    description: 'A member of our team will contact you within 24 hours to confirm your information and begin document preparation.',
    timing: 'Within 24 hours',
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    icon: 'ri-file-text-line',
    title: 'Document Preparation Begins',
    description: 'We prepare your California small claims court documents based on your intake — accurately and completely.',
    timing: '24–48 hours',
    color: 'bg-amber-50 text-amber-600',
  },
  {
    icon: 'ri-send-plane-line',
    title: 'Documents Delivered',
    description: 'Your completed documents are delivered with step-by-step filing instructions so you know exactly what to do next.',
    timing: 'Within 48 hours',
    color: 'bg-violet-50 text-violet-600',
  },
];

const SmallClaimsConfirmationPage = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#fafcff]">

      {/* Minimal header */}
      <header className="w-full border-b border-gray-100 bg-white">
        <div className="max-w-3xl mx-auto px-6 py-4 flex justify-center">
          <Link to="/" className="text-base font-black text-gray-900 tracking-tight cursor-pointer">
            The Legal Document Genie
          </Link>
        </div>
      </header>

      <main className="flex-1">

        {/* Hero confirmation banner */}
        <div className="w-full bg-gray-900 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_#00cfff22_0%,_transparent_60%)] pointer-events-none" />
          <div className="max-w-3xl mx-auto px-6 py-14 text-center relative z-10">
            <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mx-auto mb-6">
              <i className="ri-check-double-line text-3xl text-emerald-400"></i>
            </div>
            <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">
              Order Received
            </p>
            <h1 className="text-3xl md:text-4xl font-black text-white leading-tight mb-4">
              You&apos;re all set — we&apos;re on it!
            </h1>
            <p className="text-white/60 text-sm leading-relaxed max-w-lg mx-auto">
              Your order has been placed. Our team will reach out within{' '}
              <strong className="text-white">24 hours</strong> to begin preparing your small claims documents.
            </p>
            <div className="mt-6 inline-flex items-center gap-3 bg-white/10 border border-white/20 rounded-xl px-5 py-3">
              <i className="ri-file-text-line text-[#00cfff] text-lg"></i>
              <div className="text-left">
                <p className="text-xs text-white/50 uppercase tracking-wider">Package Ordered</p>
                <p className="text-white font-black text-sm">Small Claims — Genie Take This Off My Hands — $349</p>
              </div>
              <span className="ml-2 text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap bg-[#00cfff]/20 text-[#00cfff]">
                Small Claims
              </span>
            </div>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-6 py-12">

          {/* What happens next */}
          <div className="mb-12">
            <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-2 text-center">Timeline</p>
            <h2 className="text-xl md:text-2xl font-black text-gray-900 text-center mb-8">What happens next</h2>

            <div className="relative">
              <div className="absolute left-[27px] top-8 bottom-8 w-px bg-gray-100 hidden sm:block" />
              <div className="flex flex-col gap-5">
                {NEXT_STEPS.map((step, i) => (
                  <div key={step.title} className="flex gap-4 items-start">
                    <div className="flex-shrink-0">
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center ${step.color} relative z-10`}>
                        <i className={`${step.icon} text-xl`}></i>
                      </div>
                    </div>
                    <div className="flex-1 bg-white border border-gray-100 rounded-2xl px-5 py-4">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div>
                          <p className="text-xs font-semibold text-gray-400 mb-0.5">Step {i + 1}</p>
                          <h3 className="text-sm font-black text-gray-900 mb-1">{step.title}</h3>
                          <p className="text-xs text-gray-500 leading-relaxed">{step.description}</p>
                        </div>
                        <span className="text-xs font-black text-gray-900 bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-full whitespace-nowrap flex-shrink-0">
                          {step.timing}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Contact card */}
          <div className="mb-10 rounded-2xl bg-gray-900 border border-white/10 px-6 py-7 flex flex-col sm:flex-row items-center gap-6">
            <div className="w-14 h-14 rounded-full bg-[#00cfff]/20 flex items-center justify-center flex-shrink-0">
              <i className="ri-customer-service-2-line text-[#00cfff] text-2xl"></i>
            </div>
            <div className="flex-1 text-center sm:text-left">
              <p className="text-white font-black text-base mb-1">Have questions? We&apos;re here.</p>
              <p className="text-white/50 text-sm leading-relaxed">
                Our team is available to answer any questions about your order or the document preparation process.
              </p>
            </div>
            <div className="flex flex-col gap-2 flex-shrink-0">
              <a
                href="mailto:info@thelegaldocumentgenie.com"
                className="flex items-center gap-2 bg-[#00cfff] text-gray-900 font-black text-sm px-5 py-2.5 rounded-xl whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors"
              >
                <i className="ri-mail-line"></i>
                Email Us
              </a>
              <Link
                to="/contact-us"
                className="flex items-center justify-center gap-2 bg-white/10 text-white font-semibold text-sm px-5 py-2.5 rounded-xl whitespace-nowrap cursor-pointer hover:bg-white/20 transition-colors"
              >
                <i className="ri-message-3-line"></i>
                Contact Page
              </Link>
            </div>
          </div>

          {/* Trust strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
            {[
              { icon: 'ri-shield-check-line', label: 'Licensed & Bonded LDA', sub: 'LDA #2018007072 · California' },
              { icon: 'ri-lock-2-line', label: 'Secure & Confidential', sub: 'Your information is protected' },
              { icon: 'ri-time-line', label: '24–48 Hour Turnaround', sub: 'Documents ready fast' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl px-4 py-3.5">
                <div className="w-9 h-9 flex items-center justify-center rounded-full bg-[#00cfff]/10 flex-shrink-0">
                  <i className={`${item.icon} text-[#00cfff] text-base`}></i>
                </div>
                <div>
                  <p className="text-xs font-black text-gray-900">{item.label}</p>
                  <p className="text-xs text-gray-400">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Back links */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/"
              className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-900 cursor-pointer transition-colors whitespace-nowrap"
            >
              <i className="ri-home-line"></i>
              Back to Home
            </Link>
            <span className="hidden sm:block text-gray-200">·</span>
            <Link
              to="/small-claims"
              className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-900 cursor-pointer transition-colors whitespace-nowrap"
            >
              <i className="ri-refresh-line"></i>
              Small Claims Page
            </Link>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-gray-100 bg-white py-5 px-6">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-gray-400">
            &copy; {new Date().getFullYear()} The Legal Document Genie · LDA #2018007072
          </p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer">Privacy</a>
            <a href="/terms-and-conditions" className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default SmallClaimsConfirmationPage;
