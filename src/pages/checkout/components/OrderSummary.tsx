import type { CheckoutPlan } from '../data';

interface OrderSummaryProps {
  plan: CheckoutPlan;
}

const OrderSummary = ({ plan }: OrderSummaryProps) => {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden sticky top-[108px]">
      {/* Header */}
      <div className="bg-gray-900 px-6 py-5">
        <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-1">Order Summary</p>
        <h3 className="text-xl font-black text-white">{plan.name} Plan</h3>
        <p className="text-sm text-white/60 mt-0.5">{plan.tagline}</p>
      </div>

      {/* Price */}
      <div className="px-6 py-5 border-b border-gray-100">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-gray-400 mb-1">Total (one-time, flat rate)</p>
            <p className="text-3xl font-black text-gray-900">{plan.priceDisplay}</p>
          </div>
          <div className="text-right">
            <div className="bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">
              <p className="text-xs font-black text-emerald-700">BNPL Available</p>
              <p className="text-sm font-black text-emerald-600">{plan.bnpl}</p>
            </div>
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-3 leading-relaxed">
          No hidden fees. No hourly billing. One flat rate covers everything in your plan.
        </p>
      </div>

      {/* Benefits */}
      <div className="px-6 py-5">
        <p className="text-xs font-black text-gray-500 uppercase tracking-wide mb-4">What&apos;s included</p>
        <ul className="flex flex-col gap-4">
          {plan.benefits.map((b) => (
            <li key={b.label} className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#00cfff]/10 flex items-center justify-center flex-shrink-0">
                <i className={`${b.icon} text-sm text-[#00cfff]`}></i>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800 leading-snug">{b.label}</p>
                <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{b.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Trust badges */}
      <div className="px-6 pb-6">
        <div className="bg-gray-50 rounded-xl p-4 flex flex-col gap-2.5">
          {[
            { icon: 'ri-shield-check-line', text: 'Licensed & Bonded LDA #2018007072' },
            { icon: 'ri-lock-2-line', text: 'Secure checkout — your data is protected' },
            { icon: 'ri-government-line', text: 'California Courts standard forms only' },
            { icon: 'ri-refund-2-line', text: '7-day money-back guarantee', highlight: true },
          ].map((badge) => (
            <div key={badge.text} className="flex items-center gap-2.5">
              <div className={`w-5 h-5 flex items-center justify-center flex-shrink-0 ${badge.highlight ? 'bg-emerald-100 rounded-full' : ''}`}>
                <i className={`${badge.icon} text-sm ${badge.highlight ? 'text-emerald-600' : 'text-[#00cfff]'}`}></i>
              </div>
              <p className={`text-xs leading-snug ${badge.highlight ? 'text-emerald-700 font-semibold' : 'text-gray-500'}`}>{badge.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OrderSummary;
