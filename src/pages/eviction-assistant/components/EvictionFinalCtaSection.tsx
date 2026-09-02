const EvictionFinalCtaSection = () => {
  return (
    <section className="w-full bg-gray-900 py-24 px-6 lg:px-10 relative overflow-hidden">
      {/* Subtle background accent */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-[#00cfff]/5 pointer-events-none" />

      <div className="max-w-3xl mx-auto flex flex-col items-center text-center gap-6 relative z-10">
        <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">Don&apos;t Wait</span>

        <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-white leading-tight">
          Take Action Today
        </h2>

        <p className="text-base md:text-lg text-white/60 leading-relaxed max-w-xl">
          Every day without action costs you money. Get your eviction documents prepared quickly and correctly.
        </p>

        <div className="flex flex-col items-center gap-3 mt-2">
          <a
            href="/eviction-quiz"
            className="bg-[#00cfff] text-gray-900 font-black text-base px-12 py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-all hover:scale-[1.02] inline-block"
          >
            Start Eviction Assistant
          </a>
          <p className="text-xs text-white/40 font-medium">
            Most people finish in under 2 minutes &middot; No commitment required
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-6 mt-4 pt-6 border-t border-white/10 w-full">
          <div className="flex items-center gap-2 text-xs text-white/50">
            <i className="ri-shield-check-line text-[#00cfff]"></i>
            LDA #2018007072
          </div>
          <div className="flex items-center gap-2 text-xs text-white/50">
            <i className="ri-map-pin-line text-[#00cfff]"></i>
            California Licensed &amp; Bonded
          </div>
          <div className="flex items-center gap-2 text-xs text-white/50">
            <i className="ri-time-line text-[#00cfff]"></i>
            24–48 Hour Turnaround
          </div>
        </div>
      </div>
    </section>
  );
};

export default EvictionFinalCtaSection;
