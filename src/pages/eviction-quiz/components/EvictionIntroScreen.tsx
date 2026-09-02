import type { UserRole } from '../types';

interface EvictionIntroScreenProps {
  onStart: (role: UserRole) => void;
}

const EvictionIntroScreen = ({ onStart }: EvictionIntroScreenProps) => {
  return (
    <div className="flex flex-col items-center text-center px-4 py-10 animate-fadeIn">
      {/* Icon */}
      <div className="w-28 h-28 rounded-full bg-[#00cfff]/10 flex items-center justify-center mb-8 overflow-hidden">
        <img
          src="https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/fdd9c668-922e-4aa3-a11a-591bc9eeec93/half.png"
          alt="Legal Document Genie"
          className="w-full h-full object-contain object-bottom scale-125"
        />
      </div>

      <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">Eviction Assistant</p>
      <h1 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
        Let&apos;s figure out your next step
      </h1>
      <p className="text-base text-gray-500 leading-relaxed max-w-md mb-3">
        Answer 5 quick questions and we&apos;ll show you exactly which California court documents apply to your situation — and how we can help you prepare them.
      </p>
      <p className="text-sm text-gray-400 mb-8">
        Takes about 2 minutes. No commitment required.
      </p>

      {/* How This Works — LDA compliance notice */}
      <div className="w-full max-w-md mb-10 bg-white border border-[#00cfff]/30 rounded-xl p-5 text-left">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 flex items-center justify-center">
            <i className="ri-file-list-3-line text-[#00cfff] text-lg"></i>
          </div>
          <h2 className="text-sm font-black text-gray-800">How This Works</h2>
        </div>
        <p className="text-xs text-gray-600 leading-relaxed mb-2">
          We help you prepare your California eviction documents step-by-step.
        </p>
        <p className="text-xs text-gray-500 leading-relaxed">
          The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072), not a law firm. We prepare documents based on the information you provide so you can move your case forward without confusion.
        </p>
      </div>

      {/* Role selector */}
      <p className="text-sm font-black text-gray-700 mb-5">First — who are you?</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-md mb-10">
        <button
          onClick={() => onStart('landlord')}
          className="flex flex-col items-center gap-3 p-7 rounded-2xl border-2 border-gray-100 bg-white hover:border-[#00cfff] hover:bg-[#00cfff]/5 cursor-pointer transition-all duration-200 group"
        >
          <div className="w-14 h-14 rounded-xl bg-gray-100 group-hover:bg-[#00cfff]/15 flex items-center justify-center transition-colors">
            <i className="ri-building-4-line text-2xl text-gray-500 group-hover:text-[#00cfff] transition-colors"></i>
          </div>
          <div>
            <p className="text-base font-black text-gray-900">I&apos;m a Landlord</p>
            <p className="text-xs text-gray-400 mt-1 leading-snug">I need to start the eviction process</p>
          </div>
        </button>

        <button
          onClick={() => onStart('tenant')}
          className="flex flex-col items-center gap-3 p-7 rounded-2xl border-2 border-gray-100 bg-white hover:border-[#00cfff] hover:bg-[#00cfff]/5 cursor-pointer transition-all duration-200 group"
        >
          <div className="w-14 h-14 rounded-xl bg-gray-100 group-hover:bg-[#00cfff]/15 flex items-center justify-center transition-colors">
            <i className="ri-home-heart-line text-2xl text-gray-500 group-hover:text-[#00cfff] transition-colors"></i>
          </div>
          <div>
            <p className="text-base font-black text-gray-900">I&apos;m a Tenant</p>
            <p className="text-xs text-gray-400 mt-1 leading-snug">I received a notice or eviction papers</p>
          </div>
        </button>
      </div>

      <div className="flex items-center gap-6 text-xs text-gray-400">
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

export default EvictionIntroScreen;
