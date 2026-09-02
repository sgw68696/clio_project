interface BFFinalCtaSectionProps {
  onStartQuiz: () => void;
}

const BFFinalCtaSection = ({ onStartQuiz }: BFFinalCtaSectionProps) => (
  <section className="w-full relative overflow-hidden">
    <div className="absolute inset-0">
      <img
        src="https://readdy.ai/api/search-image?query=successful%20entrepreneur%20celebrating%20at%20a%20modern%20California%20office%20desk%2C%20confident%20smile%2C%20business%20documents%20signed%20and%20complete%2C%20bright%20natural%20light%2C%20clean%20minimal%20workspace%2C%20laptop%20and%20coffee%2C%20warm%20optimistic%20atmosphere%2C%20professional%20photography&width=1600&height=700&seq=bf-final-cta-bg-v1&orientation=landscape"
        alt="Launch your business"
        className="w-full h-full object-cover object-top"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/75 to-black/50"></div>
    </div>

    <div className="relative z-10 px-6 lg:px-16 py-24 flex flex-col items-center text-center gap-7 max-w-4xl mx-auto">
      <span className="text-xs font-black tracking-[0.2em] uppercase text-white/40">Don't Wait</span>

      <h2 className="text-4xl lg:text-5xl font-black text-white leading-tight">
        Every Day You Wait Is a Day<br />
        <span className="text-[#00cfff]">You're Not Protected</span>
      </h2>

      <p className="text-lg text-white/65 max-w-xl leading-relaxed">
        Get your business set up correctly in 48 hours. No attorney fees. No confusion. Just a properly formed business ready to operate.
      </p>

      <button
        onClick={onStartQuiz}
        className="group flex items-center gap-3 bg-[#00cfff] text-black font-black text-lg px-10 py-5 whitespace-nowrap cursor-pointer hover:bg-white transition-all duration-300"
        style={{ borderRadius: '0' }}
      >
        Start My Business Setup
        <i className="ri-arrow-right-line text-xl group-hover:translate-x-1 transition-transform"></i>
      </button>

      <p className="text-xs text-white/30">Takes 60 seconds · No signup required · Flat fee · 48-hour turnaround</p>

      <div className="flex flex-wrap justify-center gap-6 mt-2">
        {[
          { icon: 'ri-shield-check-line', label: 'Licensed & Bonded LDA' },
          { icon: 'ri-price-tag-3-line', label: 'Flat Fee Pricing' },
          { icon: 'ri-time-line', label: '48-Hour Turnaround' },
          { icon: 'ri-map-pin-line', label: 'All of California' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <i className={`${item.icon} text-[#00cfff] text-sm`}></i>
            <span className="text-xs font-semibold text-white/50 whitespace-nowrap">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default BFFinalCtaSection;
