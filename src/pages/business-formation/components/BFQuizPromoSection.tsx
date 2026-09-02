import { RefObject } from 'react';

interface BFQuizPromoSectionProps {
  onStartQuiz: () => void;
  quizRef: RefObject<HTMLDivElement>;
}

const BFQuizPromoSection = ({ onStartQuiz, quizRef }: BFQuizPromoSectionProps) => (
  <section ref={quizRef} className="w-full bg-black px-6 lg:px-16 py-20 relative overflow-hidden">
    {/* Decorative glow */}
    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-[#00cfff]/10 rounded-full blur-3xl pointer-events-none"></div>

    <div className="max-w-5xl mx-auto relative z-10">
      <div className="flex flex-col items-center text-center gap-8">
        {/* Label */}
        <div className="flex items-center gap-2 bg-[#00cfff]/10 border border-[#00cfff]/30 rounded-full px-4 py-2">
          <i className="ri-questionnaire-line text-[#00cfff] text-sm"></i>
          <span className="text-xs font-black tracking-widest uppercase text-[#00cfff]">Free Business Setup Quiz</span>
        </div>

        {/* Headline */}
        <h2 className="text-4xl lg:text-5xl font-black text-white leading-tight max-w-3xl">
          Not Sure What to Choose?<br />
          <span className="text-[#00cfff]">Compare Your Options in 60 Seconds.</span>
        </h2>

        {/* Subheadline */}
        <p className="text-lg text-white/60 max-w-xl leading-relaxed">
          Answer a few simple questions to see common business structure options based on situations similar to yours.
        </p>

        {/* 3 benefit icons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl">
          {[
            { icon: 'ri-timer-line', label: 'Takes 60 seconds', desc: 'Just 5 quick questions' },
            { icon: 'ri-user-unfollow-line', label: 'No signup required', desc: 'No email, no account' },
            { icon: 'ri-lightbulb-flash-line', label: 'Instant results', desc: 'See your options immediately' },
          ].map((item) => (
            <div key={item.label} className="flex flex-col items-center gap-3 bg-white/5 border border-white/10 rounded-2xl px-5 py-6">
              <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#00cfff]/15">
                <i className={`${item.icon} text-[#00cfff] text-2xl`}></i>
              </div>
              <div className="flex flex-col gap-1 text-center">
                <span className="text-sm font-black text-white">{item.label}</span>
                <span className="text-xs text-white/40">{item.desc}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Primary CTA */}
        <button
          onClick={onStartQuiz}
          className="group flex items-center gap-3 bg-[#00cfff] text-black font-black text-lg px-10 py-5 whitespace-nowrap cursor-pointer hover:bg-white transition-all duration-300 mt-2"
          style={{ borderRadius: '0' }}
        >
          Start My Business Setup
          <i className="ri-arrow-right-line text-xl group-hover:translate-x-1 transition-transform"></i>
        </button>
        <p className="text-xs text-white/30 -mt-4">Takes 60 seconds · No signup required · General information only — not legal advice</p>
      </div>
    </div>
  </section>
);

export default BFQuizPromoSection;
