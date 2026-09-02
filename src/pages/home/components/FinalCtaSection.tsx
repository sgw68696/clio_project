const FinalCtaSection = () => {
  return (
    <section className="w-full bg-gray-900 py-16 sm:py-24 px-4 sm:px-6 lg:px-10 relative overflow-hidden">
      {/* Subtle background accent */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] rounded-full bg-[#00cfff]/5 pointer-events-none" />

      <div className="max-w-3xl mx-auto flex flex-col items-center text-center gap-5 sm:gap-6 relative z-10">
        <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">Get Started Today</span>

        <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white leading-tight">
          Ready to Get Started?
        </h2>

        <p className="text-sm sm:text-base md:text-lg text-white/60 leading-relaxed max-w-xl px-2">
          Answer a few simple questions and we&apos;ll guide you through the rest.
        </p>

        <div className="flex flex-col items-center gap-3 mt-2">
          <a
            href="/divorce-assistant"
            className="bg-[#00cfff] text-gray-900 font-black text-sm sm:text-base px-10 sm:px-12 py-3.5 sm:py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-all hover:scale-[1.02] inline-block"
          >
            Start Your Divorce Assistant
          </a>
          <p className="text-xs text-white/40 font-medium">
            Most people finish in under 2 minutes &middot; No commitment required
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-4 sm:gap-6 mt-4 pt-5 sm:pt-6 border-t border-white/10 w-full">
          <div className="flex items-center gap-2 text-xs text-white/50">
            <i className="ri-shield-check-line text-[#00cfff]"></i>
            LDA #2018007072
          </div>
          <div className="flex items-center gap-2 text-xs text-white/50">
            <i className="ri-map-pin-line text-[#00cfff]"></i>
            California Licensed &amp; Bonded
          </div>
          <div className="flex items-center gap-2 text-xs text-white/50">
            <i className="ri-star-fill text-[#00cfff]"></i>
            500+ Divorces Completed
          </div>
        </div>
      </div>
    </section>
  );
};

export default FinalCtaSection;
