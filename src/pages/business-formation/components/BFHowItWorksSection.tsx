interface BFHowItWorksSectionProps {
  onStartQuiz: () => void;
}

const BFHowItWorksSection = ({ onStartQuiz }: BFHowItWorksSectionProps) => (
  <section className="w-full bg-white px-6 lg:px-16 py-20">
    <div className="max-w-5xl mx-auto">
      <div className="flex flex-col gap-3 mb-12 text-center">
        <span className="text-xs font-black tracking-[0.2em] uppercase text-black/40">The Process</span>
        <h2 className="text-3xl lg:text-4xl font-black text-black">How It Works</h2>
        <p className="text-sm text-gray-500 max-w-md mx-auto">Three steps. That's it. We handle the complexity so you don't have to.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
        {/* Connector lines (desktop) */}
        <div className="hidden md:block absolute top-14 left-[33%] right-[33%] h-0.5 bg-black/10 z-0"></div>

        {[
          {
            num: '01',
            icon: 'ri-questionnaire-line',
            title: 'Answer a few questions',
            desc: 'Our 60-second quiz figures out the right business structure for your situation. No legal knowledge needed.',
            color: 'bg-[#00cfff]',
          },
          {
            num: '02',
            icon: 'ri-file-text-line',
            title: 'We prepare your documents',
            desc: 'Our licensed LDA specialists prepare every formation document correctly within 48 hours of your completed intake.',
            color: 'bg-black',
          },
          {
            num: '03',
            icon: 'ri-rocket-line',
            title: "You're ready to launch",
            desc: "We provide step-by-step filing instructions. Business Formation — Genie Take This Off My Hands includes state filing service — we file for you.",
            color: 'bg-[#00cfff]',
          },
        ].map((step, i) => (
          <div key={step.num} className="relative z-10 flex flex-col items-center text-center gap-5">
            {/* Icon circle */}
            <div className={`w-28 h-28 flex items-center justify-center rounded-full ${step.color} flex-shrink-0`}>
              <i className={`${step.icon} text-4xl ${step.color === 'bg-black' ? 'text-[#00cfff]' : 'text-black'}`}></i>
            </div>

            {/* Step number */}
            <span className="text-xs font-black tracking-[0.3em] uppercase text-black/30">Step {step.num}</span>

            {/* Title */}
            <h3 className="text-lg font-black text-black leading-tight">{step.title}</h3>

            {/* Desc */}
            <p className="text-sm text-gray-500 leading-relaxed max-w-xs">{step.desc}</p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="flex justify-center mt-12">
        <button
          onClick={onStartQuiz}
          className="group flex items-center gap-3 bg-black text-white font-black text-sm px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-[#00cfff] hover:text-black transition-all duration-300"
          style={{ borderRadius: '0' }}
        >
          Start My Business Setup
          <i className="ri-arrow-right-line text-base group-hover:translate-x-1 transition-transform"></i>
        </button>
      </div>
    </div>
  </section>
);

export default BFHowItWorksSection;
