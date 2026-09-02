const ROIntroScreen = ({ onStart }: { onStart: () => void }) => (
  <div className="flex flex-col items-center text-center gap-8 animate-fadeIn">
    <div className="w-16 h-16 rounded-full bg-[#00cfff]/10 flex items-center justify-center">
      <i className="ri-shield-check-line text-[#00cfff] text-3xl"></i>
    </div>

    <div>
      <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">
        Free Document Assessment
      </p>
      <h1 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
        Find Out Exactly What You Need to Get Protected
      </h1>
      <p className="text-sm text-gray-500 leading-relaxed max-w-md mx-auto">
        Answer 5 quick questions about your situation. We'll identify the exact California court documents you need and recommend the right package for you.
      </p>
    </div>

    <div className="w-full bg-white rounded-2xl border border-gray-100 p-6 flex flex-col gap-4 text-left max-w-md">
      {[
        { icon: 'ri-time-line', label: 'Takes about 2 minutes', sub: '5 simple questions — no legal jargon' },
        { icon: 'ri-shield-check-line', label: 'Completely confidential', sub: 'Your answers are never shared' },
        { icon: 'ri-file-list-3-line', label: 'Personalized document list', sub: 'Based on your specific situation' },
      ].map((item) => (
        <div key={item.label} className="flex items-center gap-4">
          <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#00cfff]/10 flex-shrink-0">
            <i className={`${item.icon} text-[#00cfff] text-lg`}></i>
          </div>
          <div>
            <p className="text-sm font-black text-gray-900">{item.label}</p>
            <p className="text-xs text-gray-400">{item.sub}</p>
          </div>
        </div>
      ))}
    </div>

    {/* LDA Compliance Notice */}
    <div className="w-full max-w-md bg-white border border-teal-100 rounded-2xl p-5 text-left">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-6 h-6 flex items-center justify-center">
          <i className="ri-file-list-3-line text-[#00cfff] text-base"></i>
        </div>
        <p className="text-sm font-black text-gray-900">How This Works</p>
      </div>
      <p className="text-xs text-gray-500 leading-relaxed mb-2">
        We help you prepare your California restraining order documents step-by-step.
      </p>
      <p className="text-xs text-gray-500 leading-relaxed">
        The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072), not a law firm. We prepare documents based on the information you provide so you can move your case forward without confusion.
      </p>
    </div>

    <button
      onClick={onStart}
      className="bg-gray-900 text-white font-black px-12 py-4 rounded-xl whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-sm"
    >
      Start My Assessment &rarr;
    </button>

    <p className="text-xs text-gray-400">
      We do not provide legal advice. We prepare documents based on your answers.
    </p>
  </div>
);

export default ROIntroScreen;
