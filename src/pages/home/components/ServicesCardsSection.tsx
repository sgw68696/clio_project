import { Link } from 'react-router-dom';

const ServicesCardsSection = () => {
  return (
    <section className="w-full bg-white py-12 sm:py-16 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-8 sm:mb-10">
          <p className="text-xs font-bold tracking-widest text-[#00cfff] uppercase mb-3">Legal Services</p>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">
            Other Legal Services Available
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row gap-5 items-stretch">
          {/* Divorce card — big, primary */}
          <div className="flex-[2] bg-gray-900 rounded-2xl p-7 sm:p-10 flex flex-col justify-between relative overflow-hidden">
            {/* Background accent */}
            <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-[#00cfff]/10 -translate-y-16 translate-x-16 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-[#00cfff]/5 translate-y-10 -translate-x-10 pointer-events-none" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 bg-[#00cfff] text-gray-900 text-xs font-black px-4 py-2 rounded-full mb-5 sm:mb-6">
                <i className="ri-star-fill text-xs"></i>
                Most Requested
              </div>

              <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-[#00cfff]/15 mb-4 sm:mb-5">
                <i className="ri-scales-3-line text-2xl text-[#00cfff]"></i>
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-white mb-3 leading-tight">
                Divorce
              </h3>
              <p className="text-sm sm:text-base text-white/70 leading-relaxed mb-6 sm:mb-8 max-w-sm">
                We prepare and file your divorce — without the $10,000+ attorney cost. All California court documents handled correctly, the first time.
              </p>

              <div className="flex flex-wrap gap-2 sm:gap-3 mb-6 sm:mb-8">
                {['Document Preparation', 'Court Filing Included', '48-hr Turnaround', 'Court Acceptance Guarantee'].map((tag) => (
                  <span key={tag} className="text-xs font-semibold text-white/60 bg-white/10 px-3 py-1.5 rounded-full">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <Link
              to="/divorce-assistant"
              className="relative z-10 inline-flex items-center justify-center gap-2 bg-[#00cfff] text-gray-900 font-black text-base sm:text-lg px-8 sm:px-10 py-4 sm:py-5 rounded-xl whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-all hover:scale-[1.02] w-full lg:w-auto"
            >
              Start Divorce Assistant
              <i className="ri-arrow-right-line text-lg"></i>
            </Link>
          </div>

          {/* Evictions card — smaller, secondary */}
          <div className="flex-[1] bg-gray-50 border border-gray-100 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-amber-50 mb-4 sm:mb-5">
                <i className="ri-home-line text-xl text-amber-500"></i>
              </div>

              <h3 className="text-xl font-black text-gray-900 mb-3">
                Evictions
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed mb-1">
                Remove a non-paying tenant quickly and correctly — without hiring an expensive attorney.
              </p>
              <p className="text-xs font-semibold text-amber-600 leading-relaxed mb-4">
                Start the eviction process in 24–48 hours
              </p>
              <p className="text-xs text-gray-400 leading-relaxed mb-5 italic">
                Prepared based on California court requirements — ready to file.
              </p>

              <div className="flex flex-col gap-2 mb-6 sm:mb-8">
                {['Notice to Quit', 'Unlawful Detainer Forms', 'Court-Ready Documents', 'Fast turnaround so you can take action quickly'].map((tag) => (
                  <div key={tag} className="flex items-center gap-2 text-xs text-gray-500">
                    <i className="ri-check-line text-emerald-500 text-sm"></i>
                    {tag}
                  </div>
                ))}
              </div>
            </div>

            <Link
              to="/eviction-quiz"
              className="inline-flex items-center justify-center gap-2 bg-gray-900 text-white font-black text-sm px-6 py-3.5 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors w-full"
            >
              Start Eviction Assistant
              <i className="ri-arrow-right-line text-sm"></i>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ServicesCardsSection;
