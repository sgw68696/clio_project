import { useState } from 'react';

const TalkToHuman = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Floating button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-gray-900 text-white text-sm font-black px-5 py-3.5 rounded-full whitespace-nowrap cursor-pointer hover:bg-gray-700 transition-all"
        style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.18)' }}
      >
        <span className="relative flex-shrink-0 w-5 h-5 flex items-center justify-center">
          <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-60 animate-ping"></span>
          <i className="ri-user-voice-line text-base relative z-10"></i>
        </span>
        Talk to a human
      </button>

      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/30"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Slide-up panel */}
      <div
        className={`fixed bottom-0 right-0 z-50 w-full sm:w-[380px] bg-white rounded-t-2xl sm:rounded-2xl sm:bottom-6 sm:right-6 transition-all duration-300 ${
          open ? 'translate-y-0 opacity-100 pointer-events-auto' : 'translate-y-8 opacity-0 pointer-events-none'
        }`}
        style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.16)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-gray-100">
          <div>
            <p className="text-base font-black text-gray-900">Have questions? We&apos;re here.</p>
            <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
              No pressure — just real people who can help you decide.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 cursor-pointer transition-colors flex-shrink-0 ml-3 mt-0.5"
          >
            <i className="ri-close-line text-gray-500 text-sm"></i>
          </button>
        </div>

        {/* Options */}
        <div className="px-6 py-5 flex flex-col gap-3">
          {/* Phone */}
          <a
            href="tel:+15551234567"
            className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:border-[#00cfff]/40 hover:bg-[#00cfff]/5 cursor-pointer transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#00cfff]/10 flex items-center justify-center flex-shrink-0 group-hover:bg-[#00cfff]/20 transition-colors">
              <i className="ri-phone-line text-[#00cfff] text-lg"></i>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-gray-900">Call us directly</p>
              <p className="text-xs text-gray-400 mt-0.5">(555) 123-4567 · Mon–Fri, 9am–6pm PST</p>
            </div>
            <i className="ri-arrow-right-s-line text-gray-300 group-hover:text-[#00cfff] transition-colors"></i>
          </a>

          {/* Email */}
          <a
            href="mailto:support@legaldocumentgenie.com"
            className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:border-[#00cfff]/40 hover:bg-[#00cfff]/5 cursor-pointer transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#00cfff]/10 flex items-center justify-center flex-shrink-0 group-hover:bg-[#00cfff]/20 transition-colors">
              <i className="ri-mail-line text-[#00cfff] text-lg"></i>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-gray-900">Send us an email</p>
              <p className="text-xs text-gray-400 mt-0.5">We reply within a few hours</p>
            </div>
            <i className="ri-arrow-right-s-line text-gray-300 group-hover:text-[#00cfff] transition-colors"></i>
          </a>

          {/* Live chat */}
          <a
            href="/contact"
            className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:border-[#00cfff]/40 hover:bg-[#00cfff]/5 cursor-pointer transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#00cfff]/10 flex items-center justify-center flex-shrink-0 group-hover:bg-[#00cfff]/20 transition-colors">
              <i className="ri-chat-3-line text-[#00cfff] text-lg"></i>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-gray-900">Live chat</p>
              <p className="text-xs text-gray-400 mt-0.5">Chat with our team right now</p>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0"></span>
              <span className="text-xs text-emerald-600 font-semibold whitespace-nowrap">Online</span>
            </div>
          </a>
        </div>

        {/* Footer note */}
        <div className="px-6 pb-6">
          <p className="text-xs text-gray-400 text-center leading-relaxed">
            We&apos;re a small team that genuinely cares. No bots, no scripts — just honest answers.
          </p>
        </div>
      </div>
    </>
  );
};

export default TalkToHuman;
