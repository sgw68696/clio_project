interface Option {
  value: string;
  label: string;
  icon: string;
}

interface EvictionQuestionStepProps {
  question: string;
  hint: string;
  options: Option[];
  selected: string | null;
  onSelect: (value: string) => void;
  onBack: () => void;
  stepIndex: number;
  totalSteps: number;
}

const EvictionQuestionStep = ({
  question,
  hint,
  options,
  selected,
  onSelect,
  onBack,
  stepIndex,
  totalSteps,
}: EvictionQuestionStepProps) => {
  return (
    <div className="flex flex-col animate-fadeIn">
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 cursor-pointer transition-colors mb-8 self-start whitespace-nowrap"
      >
        <i className="ri-arrow-left-line"></i>
        Back
      </button>

      {/* Question */}
      <div className="mb-8">
        <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">
          Question {stepIndex} of {totalSteps}
        </p>
        <h2 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight mb-3">
          {question}
        </h2>
        <p className="text-sm text-gray-400 leading-relaxed">{hint}</p>
      </div>

      {/* Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((opt) => {
          const isSelected = selected === opt.value;
          return (
            <button
              key={opt.value}
              onClick={() => onSelect(opt.value)}
              className={`flex items-center gap-4 p-5 rounded-xl border-2 text-left cursor-pointer transition-all duration-200 ${
                isSelected
                  ? 'border-[#00cfff] bg-[#00cfff]/8 shadow-sm'
                  : 'border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                  isSelected ? 'bg-[#00cfff] text-white' : 'bg-gray-100 text-gray-500'
                }`}
              >
                <i className={`${opt.icon} text-lg`}></i>
              </div>
              <span
                className={`text-sm font-semibold leading-snug ${
                  isSelected ? 'text-gray-900' : 'text-gray-700'
                }`}
              >
                {opt.label}
              </span>
              {isSelected && (
                <div className="ml-auto w-5 h-5 flex items-center justify-center flex-shrink-0">
                  <i className="ri-check-line text-[#00cfff] text-base font-black"></i>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default EvictionQuestionStep;
