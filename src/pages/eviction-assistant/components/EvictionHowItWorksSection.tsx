const steps = [
  {
    number: '01',
    title: 'Answer a few questions',
    desc: 'Tell us about your tenant and situation. Takes under 2 minutes.',
  },
  {
    number: '02',
    title: 'Select your documents',
    desc: 'Based on commonly used California forms for your specific case type.',
  },
  {
    number: '03',
    title: 'We prepare everything fast',
    desc: 'Your documents are prepared and ready so you can take action immediately.',
  },
];

const EvictionHowItWorksSection = () => {
  return (
    <section className="w-full bg-[#f9fafb] py-20 px-6 lg:px-10">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-xs font-black tracking-widest text-[#00cfff] uppercase mb-3">The Process</p>
          <h2 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight">
            Simple, Fast, and Clear
          </h2>
          <p className="text-base text-gray-500 mt-4 max-w-lg mx-auto leading-relaxed">
            No attorney needed. No courthouse confusion. Just the right documents, prepared correctly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-14">
          {steps.map((step, idx) => (
            <div key={step.number} className="relative flex flex-col items-center text-center">
              {/* Connector line */}
              {idx < steps.length - 1 && (
                <div className="hidden md:block absolute top-8 left-[calc(50%+32px)] right-[-calc(50%-32px)] h-px bg-gray-200 w-full" style={{ width: 'calc(100% - 64px)', left: 'calc(50% + 32px)' }} />
              )}
              <div className="w-16 h-16 flex items-center justify-center rounded-full bg-[#00cfff] text-gray-900 font-black text-xl mb-5 flex-shrink-0 relative z-10">
                {step.number}
              </div>
              <h3 className="text-base font-black text-gray-900 mb-2">{step.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed max-w-xs">{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="flex justify-center">
          <a
            href="/eviction-quiz"
            className="bg-gray-900 text-white font-black text-base px-10 py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-all hover:scale-[1.02] inline-block"
          >
            Start Eviction Assistant
          </a>
        </div>
      </div>
    </section>
  );
};

export default EvictionHowItWorksSection;
