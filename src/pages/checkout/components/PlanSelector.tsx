import type { CheckoutPlan } from '../data';

interface PlanSelectorProps {
  plans: CheckoutPlan[];
  selectedId: string;
  onSelect: (id: string) => void;
}

const PlanSelector = ({ plans, selectedId, onSelect }: PlanSelectorProps) => {
  return (
    <div className="flex flex-col gap-2">
      {plans.map((plan) => {
        const isSelected = plan.id === selectedId;
        return (
          <button
            key={plan.id}
            onClick={() => onSelect(plan.id)}
            className={`flex items-center justify-between gap-4 px-4 py-3.5 rounded-xl border-2 cursor-pointer transition-all text-left ${
              isSelected
                ? 'border-[#00cfff] bg-[#00cfff]/6'
                : 'border-gray-100 bg-white hover:border-gray-200'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                  isSelected ? 'border-[#00cfff] bg-[#00cfff]' : 'border-gray-300 bg-white'
                }`}
              >
                {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
              </div>
              <div>
                <span className={`text-sm font-black ${isSelected ? 'text-gray-900' : 'text-gray-700'}`}>
                  {plan.name}
                </span>
                {plan.id === 'confident' && (
                  <span className="ml-2 text-xs bg-[#00cfff] text-gray-900 font-black px-2 py-0.5 rounded-full whitespace-nowrap">
                    Popular
                  </span>
                )}
                <p className="text-xs text-gray-400 mt-0.5">{plan.tagline}</p>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <p className={`text-base font-black ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                {plan.priceDisplay}
              </p>
              <p className="text-xs text-gray-400">{plan.bnpl}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default PlanSelector;
