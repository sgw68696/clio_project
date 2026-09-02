import { Link } from 'react-router-dom';

interface BFHeroSectionProps {
  onStartQuiz: () => void;
}

const BFHeroSection = ({ onStartQuiz }: BFHeroSectionProps) => (
  <section className="w-full relative overflow-hidden min-h-[92vh] flex items-center">
    {/* Background image */}
    <div className="absolute inset-0">
      <img
        src="https://readdy.ai/api/search-image?query=confident%20entrepreneur%20at%20a%20clean%20modern%20desk%20in%20a%20bright%20California%20office%2C%20natural%20sunlight%20streaming%20through%20large%20windows%2C%20minimal%20white%20and%20warm%20toned%20workspace%2C%20laptop%20open%2C%20business%20documents%20neatly%20arranged%2C%20aspirational%20and%20hopeful%20atmosphere%2C%20professional%20photography%2C%20wide%20angle%2C%20warm%20neutral%20tones%20with%20soft%20shadows&width=1600&height=900&seq=bf-hero-bg-v2&orientation=landscape"
        alt="Business Formation"
        className="w-full h-full object-cover object-top"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/20"></div>
    </div>

    <div className="relative z-10 w-full px-6 lg:px-16 py-24 pt-36">
      <div className="max-w-3xl flex flex-col gap-7">
        {/* Trust badge */}
        <div className="flex items-center gap-2 w-fit bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-2">
          <i className="ri-shield-check-line text-[#00cfff] text-sm"></i>
          <span className="text-xs font-bold text-white/80 whitespace-nowrap">Licensed LDA #2018007072 · California</span>
        </div>

        {/* Headline */}
        <h1 className="text-4xl lg:text-6xl font-black text-white leading-[1.05]">
          Launch Your Business<br />
          <span className="text-[#00cfff]">the Right Way</span> —<br />
          Without Paying $3,000<br />
          for an Attorney
        </h1>

        {/* Subheadline */}
        <p className="text-lg text-white/75 leading-relaxed max-w-xl">
          We prepare and file your LLC, S-Corp, or Sole Proprietorship correctly — in 48 hours — for a flat fee.
        </p>

        {/* Primary CTA */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <button
            onClick={onStartQuiz}
            className="group flex items-center gap-3 bg-[#00cfff] text-black font-black text-base px-8 py-5 whitespace-nowrap cursor-pointer hover:bg-white transition-all duration-300"
            style={{ borderRadius: '0' }}
          >
            Start My Business Setup
            <i className="ri-arrow-right-line text-lg group-hover:translate-x-1 transition-transform"></i>
          </button>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-white/50 font-semibold">Takes 60 seconds. No signup required.</span>
            <span className="text-xs text-white/40">We'll help you understand common business structure options based on your responses.</span>
          </div>
        </div>

        {/* Trust pills */}
        <div className="flex flex-wrap gap-3 mt-2">
          {[
            { icon: 'ri-time-line', label: '48-Hour Turnaround' },
            { icon: 'ri-price-tag-3-line', label: 'Flat Fee — No Surprises' },
            { icon: 'ri-map-pin-line', label: 'All of California' },
            { icon: 'ri-star-fill', label: '5-Star Rated' },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm border border-white/15 rounded-full px-3 py-1.5">
              <i className={`${item.icon} text-[#00cfff] text-xs`}></i>
              <span className="text-xs font-semibold text-white/70 whitespace-nowrap">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Scroll indicator */}
    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce">
      <span className="text-xs text-white/30 font-semibold tracking-widest uppercase">Scroll</span>
      <i className="ri-arrow-down-line text-white/30 text-lg"></i>
    </div>
  </section>
);

export default BFHeroSection;
