const ProcessSection = () => {
  const steps = [
    {
      number: '01',
      icon: 'ri-questionnaire-line',
      title: 'Answer a Few Questions',
      body: 'We walk you through a simple, guided intake process. You answer questions about your situation — assets, children, agreements — in plain language. No legal jargon, no confusion.',
      color: 'bg-[#00cfff]/10',
      iconColor: 'text-[#00cfff]',
    },
    {
      number: '02',
      icon: 'ri-file-edit-line',
      title: 'We Prepare Your Documents',
      body: 'Based on your answers, we prepare all the required California court forms — accurately and completely. Every field filled, every attachment included, every signature line flagged.',
      color: 'bg-amber-50',
      iconColor: 'text-amber-500',
    },
    {
      number: '03',
      icon: 'ri-check-double-line',
      title: 'We Review & Help You File',
      body: 'We review your completed documents for accuracy, then guide you through the filing process step by step — including what to bring, where to go, and what to expect at the courthouse.',
      color: 'bg-emerald-50',
      iconColor: 'text-emerald-500',
    },
  ];

  return (
    <section className="w-full bg-white py-14 sm:py-20 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10 sm:mb-14">
          <p className="text-sm font-semibold tracking-widest text-[#00cfff] uppercase mb-4">Simple Process</p>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
            Three Steps to a Clean Start
          </h2>
          <p className="text-sm sm:text-base text-gray-500 max-w-xl mx-auto leading-relaxed">
            We&apos;ve simplified the entire divorce document process into three clear, manageable steps — so you always know where you are and what comes next.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 relative">
          {/* Connector line (desktop only) */}
          <div className="hidden md:block absolute top-14 left-[calc(16.67%+24px)] right-[calc(16.67%+24px)] h-0.5 bg-gray-100 z-0"></div>

          {steps.map((step, idx) => (
            <div key={idx} className="relative z-10 flex flex-col items-center text-center">
              <div className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full ${step.color} flex items-center justify-center mb-5 sm:mb-6 relative`}>
                <i className={`${step.icon} text-3xl sm:text-4xl ${step.iconColor}`}></i>
                <span className="absolute -top-1 -right-1 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gray-900 text-white text-xs font-black flex items-center justify-center">
                  {step.number}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-gray-900 mb-3">{step.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 sm:mt-14 text-center">
          <a
            href="/divorce-assistant"
            className="inline-block bg-gray-900 text-white font-black text-sm sm:text-base px-8 sm:px-10 py-3.5 sm:py-4 rounded-md whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
          >
            Start Your Divorce Assistant
          </a>
          <p className="mt-4 text-xs text-gray-400">No commitment required. See how it works first.</p>
        </div>
      </div>
    </section>
  );
};

export default ProcessSection;
