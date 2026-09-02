import { useNavigate } from 'react-router-dom';

interface MediationSuggestionProps {
  visible: boolean;
}

const MediationSuggestion = ({ visible }: MediationSuggestionProps) => {
  const navigate = useNavigate();

  if (!visible) return null;

  return (
    <div className="my-10 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 relative overflow-hidden">
      {/* Subtle background accent */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 to-teal-50/40 pointer-events-none" />

      <div className="relative">
        {/* Badge */}
        <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-700 text-xs font-black px-3 py-1 rounded-full mb-4 uppercase tracking-wide">
          <i className="ri-flashlight-line text-sm"></i>
          Faster Option
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
          <div className="flex-1">
            <h4 className="text-lg font-black text-gray-900 mb-2 leading-snug">
              Want to Avoid Court?
            </h4>
            <p className="text-sm text-gray-600 leading-relaxed max-w-md">
              Based on your answers, you may qualify for a faster, simpler mediation-based solution if both parties are willing to cooperate.
            </p>

            <ul className="mt-4 flex flex-col gap-2">
              {[
                'Structured agreement — both parties aligned',
                'Flat-fee pricing, no surprises',
                'Faster than a contested divorce',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 text-xs text-gray-600">
                  <div className="w-4 h-4 flex items-center justify-center flex-shrink-0">
                    <i className="ri-check-line text-emerald-500 font-black"></i>
                  </div>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-2 sm:items-end sm:flex-shrink-0">
            <button
              onClick={() => navigate('/mediations')}
              className="inline-flex items-center gap-2 border border-emerald-400 text-emerald-700 bg-white hover:bg-emerald-50 font-black text-sm px-5 py-3 rounded-xl whitespace-nowrap cursor-pointer transition-colors"
            >
              <i className="ri-scales-3-line text-base"></i>
              Explore Mediation Option
            </button>
            <p className="text-xs text-gray-400 text-center sm:text-right">
              Optional — your divorce path is still below
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MediationSuggestion;
