const DivorceHero = () => {
  return (
    <section className="w-full bg-[#00cfff] relative overflow-hidden">
      <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-white/20 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-56 h-56 rounded-full bg-black/5 translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>

      <div className="relative max-w-6xl mx-auto px-6 lg:px-10 pt-10 pb-14 lg:pt-16 lg:pb-20 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-14 items-center">
        <div className="flex flex-col">
          <div className="flex flex-wrap gap-2 mb-5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-black/10 text-black px-3 py-1.5 rounded-full whitespace-nowrap">
              <i className="ri-shield-check-line"></i> LDA #2025055500
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-black/10 text-black px-3 py-1.5 rounded-full whitespace-nowrap">
              <i className="ri-user-unfollow-line"></i> Not an attorney
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-black/10 text-black px-3 py-1.5 rounded-full whitespace-nowrap">
              <i className="ri-file-list-3-line"></i> You choose every form
            </span>
          </div>

          <p className="text-[11px] font-black tracking-[0.2em] uppercase text-black/50 mb-3">
            California Uncontested Divorce
          </p>

          <h1 className="text-3xl sm:text-4xl lg:text-[52px] font-black text-gray-900 leading-[1.1] tracking-tight">
            Your uncontested divorce, prepared with care — from $1,799
          </h1>

          <p className="text-sm sm:text-base text-black/70 leading-relaxed max-w-xl mt-5">
            You&apos;re going through enough. Let Genie handle the paperwork. We prepare and file the
            California divorce documents you choose, at your direction — with complete document
            preparation, human quality control and filing assistance included in every package.
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 mt-7">
            <a
              href="#packages"
              className="inline-flex items-center justify-center gap-2 bg-gray-900 text-white font-black text-sm px-8 py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
            >
              Get Started With Genie
              <i className="ri-arrow-right-line"></i>
            </a>
            <span className="text-xs font-semibold text-black/60 leading-relaxed">
              Takes about a minute to choose your support level
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-7">
            {[
              'Filing assistance included',
              'Flat fee — no hourly billing',
              'All of California',
            ].map((item) => (
              <span key={item} className="flex items-center gap-1.5 text-xs font-bold text-black/70">
                <i className="ri-check-line text-black"></i> {item}
              </span>
            ))}
          </div>
        </div>

        <div className="w-full max-w-md mx-auto lg:mx-0">
          <div className="w-full h-[300px] sm:h-[380px] rounded-2xl overflow-hidden border-[6px] border-white/70">
            <img
              src="https://readdy.ai/api/search-image?query=calm%20welcoming%20woman%20in%20her%20forties%20sitting%20at%20a%20bright%20clean%20kitchen%20table%20with%20neatly%20organized%20paperwork%20and%20a%20laptop%2C%20soft%20morning%20light%20through%20a%20window%2C%20warm%20cream%20and%20pale%20cyan%20tones%2C%20calm%20hopeful%20expression%2C%20minimal%20uncluttered%20home%20setting%2C%20gentle%20editorial%20photography%2C%20shallow%20depth%20of%20field&width=900&height=1100&seq=divorce-hero-2027&orientation=portrait"
              alt="A person reviewing prepared divorce documents at home"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="mt-3 bg-white rounded-lg px-4 py-3 flex items-center gap-3">
            <div className="w-9 h-9 flex items-center justify-center rounded-full bg-[#00cfff]/15 flex-shrink-0">
              <i className="ri-heart-3-line text-[#009ab8]"></i>
            </div>
            <p className="text-[11px] text-gray-600 leading-relaxed">
              We are a document preparation service, not a law firm. You stay in control of every
              decision.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DivorceHero;
