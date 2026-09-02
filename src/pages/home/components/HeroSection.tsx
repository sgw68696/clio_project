const HeroSection = () => {
  return (
    <section
      className="bg-[#00cfff] w-full overflow-hidden"
      style={{ position: 'relative' }}
    >
      <style>{`
        @keyframes fadeInDown {
          0% { opacity: 0; transform: translateY(-28px); }
          100% { opacity: 1; transform: translateY(0px); }
        }
        .headline-fadein {
          animation: fadeInDown 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .cta-btn-primary {
          background: #111;
          color: white;
          font-weight: 900;
          padding: 16px 40px;
          font-size: 16px;
          white-space: nowrap;
          cursor: pointer;
          border: none;
          border-radius: 6px;
          text-decoration: none;
          display: inline-block;
          transition: transform 0.18s ease, background 0.18s ease;
          letter-spacing: -0.01em;
        }
        .cta-btn-primary:hover {
          transform: scale(1.04);
          background: #222;
        }
        .trust-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(0,0,0,0.08);
          border-radius: 100px;
          padding: 5px 12px;
          font-size: 11px;
          font-weight: 700;
          color: #111;
        }
      `}</style>

      {/* Trust badges row */}
      <div className="headline-fadein w-full text-center px-4 sm:px-8 lg:px-10 pt-6 sm:pt-8">
        <div className="flex justify-center gap-2 flex-wrap mb-5 sm:mb-6">
          <span className="trust-badge"><i className="ri-shield-check-line"></i> LDA #2018007072</span>
          <span className="trust-badge"><i className="ri-map-pin-line"></i> California Licensed &amp; Bonded</span>
          <span className="trust-badge"><i className="ri-star-fill"></i> 500+ Divorces Completed</span>
        </div>

        {/* Headline */}
        <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-[54px] font-black text-gray-900 leading-tight sm:leading-[1.12] mx-auto text-center max-w-[820px]" style={{ letterSpacing: '-0.02em' }}>
          End Your Marriage Without<br className="hidden sm:block" /> Draining Your Savings
        </h1>

        <p className="text-sm sm:text-base lg:text-lg text-gray-800 font-medium leading-relaxed max-w-[600px] mx-auto text-center mt-4 sm:mt-5 px-2">
          We help you prepare and file your divorce documents correctly — with real support, at a fraction of attorney costs.
        </p>

        <p className="text-sm sm:text-base font-bold text-gray-900 mt-3 text-center">
          We prepare AND file your divorce paperwork for you.
        </p>
        <p className="text-xs sm:text-sm font-medium text-gray-800 mt-2 text-center max-w-[560px] mx-auto px-2">
          Trusted by hundreds of Californians to complete their divorce correctly the first time.
        </p>

        <div className="mt-6 sm:mt-8 flex flex-col items-center gap-3">
          <a href="/divorce-assistant" className="cta-btn-primary">
            Start Your Divorce Assistant
          </a>
          <p className="text-xs sm:text-sm text-gray-800 font-semibold">
            Most people finish in under 2 minutes
          </p>
          <p className="text-[11px] text-gray-600 font-normal -mt-1">
            No commitment required &mdash; see how it works first
          </p>
          <a
            href="/services"
            className="text-xs text-gray-800 font-medium mt-1 underline underline-offset-3 opacity-65"
          >
            Not sure? Explore all services
          </a>
        </div>
      </div>

      {/* Genie + Lamp row — hidden on very small screens, shown sm+ */}
      <div className="relative w-full mt-4 sm:mt-5 h-[140px] sm:h-[180px] lg:h-[200px]">
        <div className="absolute left-3 sm:left-8 lg:left-[60px] bottom-0 z-10">
          <img
            src="https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/fdd9c668-922e-4aa3-a11a-591bc9eeec93/half.png"
            alt="Legal Document Genie Character"
            className="w-auto object-contain object-bottom h-[180px] sm:h-[220px] lg:h-[280px]"
          />
        </div>
        <div className="absolute right-3 sm:right-8 lg:right-[40px] bottom-0 z-10">
          <img
            src="https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/0fed592d-3aa1-45ac-be4c-513c30c58b0b/Artboard+9.png"
            alt="Genie Lamp"
            className="h-[50px] sm:h-[65px] lg:h-[80px] w-auto object-contain"
          />
        </div>
      </div>

      {/* Video box */}
      <div className="w-full px-4 sm:px-8 lg:px-[60px] pb-8 sm:pb-10 relative z-1 flex justify-center">
        <div className="w-full max-w-[1100px] border-[10px] sm:border-[14px] lg:border-[18px] border-white rounded-xl sm:rounded-2xl overflow-hidden bg-black leading-none">
          <div className="relative w-full" style={{ paddingBottom: '56.25%', height: 0 }}>
            <iframe
              src="https://www.youtube.com/embed/P42zsol4jrQ?autoplay=0&rel=0&modestbranding=1"
              title="The Legal Document Genie - Introduction Video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none', display: 'block' }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
