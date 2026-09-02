interface Option {
  value: string;
  label: string;
  icon: string;
}

interface ROQuestionStepProps {
  question: string;
  hint: string;
  options: Option[];
  selected: string | null;
  onSelect: (value: string) => void;
  onBack: () => void;
  stepIndex: number;
  totalSteps: number;
}

const ROQuestionStep = ({
  question,
  hint,
  options,
  selected,
  onSelect,
  onBack,
  stepIndex,
  totalSteps,
}: ROQuestionStepProps) => (
  <div className="flex flex-col gap-6 animate-fadeIn">
    <div>
      <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">
        Question {stepIndex} of {totalSteps}
      </p>
      <h2 className="text-xl md:text-2xl font-black text-gray-900 leading-tight mb-2">
        {question}
      </h2>
      {hint && (
        <p className="text-xs text-gray-400 leading-relaxed bg-gray-50 rounded-xl px-4 py-3 border border-gray-100">
          <i className="ri-information-line mr-1.5"></i>
          {hint}
        </p>
      )}
    </div>

    <div className="flex flex-col gap-3">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onSelect(opt.value)}
          className={`w-full text-left px-5 py-4 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-4 ${
            selected === opt.value
              ? 'border-gray-900 bg-gray-900 text-white'
              : 'border-gray-100 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50'
          }`}
        >
          <div className={`w-9 h-9 flex items-center justify-center rounded-full flex-shrink-0 ${
            selected === opt.value ? 'bg-white/10' : 'bg-[#00cfff]/10'
          }`}>
            <i className={`${opt.icon} text-base ${selected === opt.value ? 'text-white' : 'text-[#00cfff]'}`}></i>
          </div>
          <span className="text-sm font-semibold">{opt.label}</span>
        </button>
      ))}
    </div>

    <button
      onClick={onBack}
      className="text-xs text-gray-400 hover:text-gray-700 cursor-pointer transition-colors flex items-center gap-1 self-start"
    >
      <i className="ri-arrow-left-line"></i> Back
    </button>
  </div>
);

export default ROQuestionStep;
