interface IntroScreenProps {
  onStart: () => void;
}

const IntroScreen = ({ onStart }: IntroScreenProps) => {
  return (
    <div className="flex flex-col items-center text-center px-4 py-10 animate-fadeIn">
      {/* Genie illustration */}
      <div className="w-28 h-28 rounded-full bg-[#00cfff]/10 flex items-center justify-center mb-8 overflow-hidden">
        <img
          src="https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/fdd9c668-922e-4aa3-a11a-591bc9eeec93/half.png"
          alt="Legal Document Genie"
          className="w-full h-full object-contain object-bottom scale-125"
        />
      </div>

      <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">Divorce Assistant</p>
      <h1 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
        Let&apos;s get your divorce handled
      </h1>
      <p className="text-base text-gray-500 leading-relaxed max-w-md mb-3">
        Answer 5 quick questions and we&apos;ll show you exactly which California court documents you need — and how we can help you prepare them.
      </p>
      <p className="text-sm text-gray-400 mb-10">
        Takes about 2 minutes. No commitment required.
      </p>

      <button
        onClick={onStart}
        className="bg-gray-900 text-white font-black text-base px-12 py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
      >
        Get Started &rarr;
      </button>

      <div className="mt-8 flex items-center gap-6 text-xs text-gray-400">
        <span className="flex items-center gap-1.5">
          <i className="ri-shield-check-line text-[#00cfff]"></i>
          No legal advice
        </span>
        <span className="flex items-center gap-1.5">
          <i className="ri-lock-line text-[#00cfff]"></i>
          Private &amp; secure
        </span>
        <span className="flex items-center gap-1.5">
          <i className="ri-time-line text-[#00cfff]"></i>
          2 minutes
        </span>
      </div>
    </div>
  );
};

export default IntroScreen;
