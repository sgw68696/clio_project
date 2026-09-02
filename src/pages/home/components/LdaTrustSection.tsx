const trustBadges = [
  { icon: 'ri-government-line', label: 'State Licensed', sub: 'California LDA' },
  { icon: 'ri-file-list-2-line', label: 'County Registered', sub: 'LA County #2018007072' },
  { icon: 'ri-shield-check-line', label: 'Bonded & Insured', sub: 'Your protection matters' },
  { icon: 'ri-calendar-check-line', label: 'Since 2018', sub: 'Years of California experience' },
  { icon: 'ri-time-line', label: '24/7 Available', sub: 'We work around your life' },
  { icon: 'ri-translate-2', label: 'Hablamos Español', sub: 'Bilingual team' },
];

const LdaTrustSection = () => {
  return (
    <section className="w-full bg-white py-24 px-6 lg:px-10">
      <div className="max-w-4xl mx-auto flex flex-col gap-12">
        <div className="flex flex-col gap-3">
          <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">Who We Are</span>
          <h2 className="text-4xl lg:text-5xl font-black text-[#111] leading-tight">
            You&apos;ve Heard of Attorneys. Here&apos;s What Most People{' '}
            <span className="text-[#00cfff]">Don&apos;t Know</span> Exists.
          </h2>
          <p className="text-gray-500 text-base leading-relaxed">
            In California, there is a licensed profession specifically created to help people like you prepare legal documents — without charging attorney prices. They&apos;re called{' '}
            <strong className="text-[#111]">Legal Document Assistants</strong>, or LDAs.
          </p>
          <p className="text-gray-500 text-base leading-relaxed">
            The Legal Document Genie is a{' '}
            <strong className="text-[#111]">California-licensed, bonded, and insured LDA company</strong>, registered with Los Angeles County (LDA #2018007072). We are a licensed business operating exactly within the law — because your situation deserves nothing less.
          </p>
        </div>

        {/* Attorney vs LDA */}
        <div className="bg-[#00cfff] rounded-2xl p-7 lg:p-9">
          <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50 block mb-2">Side by Side</span>
          <h3 className="text-xl font-black text-black mb-6">Attorney vs. Legal Document Assistant</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white/90 rounded-xl p-5 border-t-4 border-black">
              <div className="text-xs font-black tracking-widest uppercase text-black/60 mb-4">Attorney</div>
              <ul className="flex flex-col gap-2.5">
                {[
                  '$300–$500/hour',
                  '$3,000–$10,000+ retainer to open a case',
                  'Can give legal advice and represent you in court',
                  'Overkill if you don\'t have a contested case',
                  'Appointment required, limited hours',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-gray-600">
                    <span className="text-black/40 font-black flex-shrink-0 mt-0.5">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-white rounded-xl p-5 border-t-4 border-[#FFB830] shadow-lg">
              <div className="text-xs font-black tracking-widest uppercase text-[#FFB830] mb-4">Legal Document Genie (LDA)</div>
              <ul className="flex flex-col gap-2.5">
                {[
                  'Flat fee — no hourly billing',
                  'Starting at a fraction of attorney cost',
                  'Prepares the exact same court forms',
                  'Perfect for uncontested and straightforward cases',
                  'Available 24/7 — you set the pace',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="text-[#00cfff] font-black flex-shrink-0 mt-0.5">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Compliance note */}
        <div className="border-l-4 border-[#00cfff] bg-[#e0f9ff]/40 rounded-r-xl px-5 py-4 text-sm text-gray-700 leading-relaxed">
          <strong className="text-[#111]">Important:</strong> As a licensed LDA, we prepare documents — we do not provide legal advice. If your case is contested or you need guidance on legal strategy, we maintain a network of screened attorneys we can refer you to.
        </div>

        {/* Trust badges */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {trustBadges.map((badge) => (
            <div key={badge.label} className="bg-[#f0fbff] rounded-xl p-5 border-2 border-[#c8f0fc] flex flex-col gap-2 items-center text-center hover:border-[#00cfff] transition-colors">
              <div className="w-10 h-10 flex items-center justify-center text-[#00cfff]">
                <i className={`${badge.icon} text-2xl`}></i>
              </div>
              <p className="text-sm font-black text-[#111]">{badge.label}</p>
              <p className="text-xs text-gray-400">{badge.sub}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default LdaTrustSection;
