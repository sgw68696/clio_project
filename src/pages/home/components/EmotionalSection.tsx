const EmotionalSection = () => {
  return (
    <section className="w-full bg-white py-14 sm:py-20 px-4 sm:px-6 lg:px-10">
      <div className="max-w-4xl mx-auto text-center">
        <p className="text-sm font-semibold tracking-widest text-[#00cfff] uppercase mb-4">You Are Not Alone</p>
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-8">
          You don&apos;t have to figure this out alone
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8 mt-8 sm:mt-12 text-left">
          <div className="bg-[#f8fffe] rounded-2xl p-6 sm:p-8 border border-[#e0f9ff]">
            <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#00cfff]/15 mb-5">
              <i className="ri-heart-pulse-line text-2xl text-[#00cfff]"></i>
            </div>
            <h3 className="text-lg font-black text-gray-900 mb-3">The Emotional Weight Is Real</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Divorce is one of the most stressful life events a person can go through. Between the grief, the uncertainty, and the paperwork — it can feel completely overwhelming. You deserve a process that doesn&apos;t add to that burden.
            </p>
          </div>

          <div className="bg-[#f8fffe] rounded-2xl p-6 sm:p-8 border border-[#e0f9ff]">
            <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#00cfff]/15 mb-5">
              <i className="ri-money-dollar-circle-line text-2xl text-[#00cfff]"></i>
            </div>
            <h3 className="text-lg font-black text-gray-900 mb-3">Attorney Fees Shouldn&apos;t Break You</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              The average contested divorce in California costs $17,000 or more in attorney fees. For many families, that&apos;s simply not an option. If your divorce is uncontested, you may not need an attorney at all — just the right guidance and properly prepared documents.
            </p>
          </div>

          <div className="bg-[#f8fffe] rounded-2xl p-6 sm:p-8 border border-[#e0f9ff]">
            <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#00cfff]/15 mb-5">
              <i className="ri-file-unknow-line text-2xl text-[#00cfff]"></i>
            </div>
            <h3 className="text-lg font-black text-gray-900 mb-3">The Confusion Ends Here</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              California divorce forms are publicly available — but knowing which ones to use, how to fill them out, and where to file them is a different story. We take the confusion out of the process so you can move forward with confidence.
            </p>
          </div>
        </div>

        <div className="mt-10 sm:mt-14 bg-gradient-to-r from-[#00cfff]/10 to-[#00cfff]/5 rounded-2xl p-6 sm:p-8 border border-[#00cfff]/20">
          <p className="text-base sm:text-lg md:text-xl text-gray-800 font-medium leading-relaxed italic">
            &ldquo;We believe everyone deserves access to a dignified, affordable path through divorce — not just those who can afford a $400/hour attorney.&rdquo;
          </p>
          <p className="mt-4 text-sm font-bold text-[#00cfff]">— The Legal Document Genie Team</p>
        </div>
      </div>
    </section>
  );
};

export default EmotionalSection;
