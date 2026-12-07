import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon: LucideIcon;
  accent?: string;
}

const StatCard = ({ label, value, change, trend = 'neutral', icon: Icon, accent = 'bg-[#00cfff]' }: StatCardProps) => {
  // Shared by the admin dashboard and the client dashboard. Density was reduced
  // (p-5 -> p-4, gap-3 -> gap-2) because the client portal reads five of these
  // in a row and the taller card pushed real content below the fold.
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className={`w-8 h-8 flex items-center justify-center rounded-lg ${accent} text-black flex-shrink-0`}>
          <Icon className="w-4 h-4" />
        </span>
        {change && (
          <span
            className={`text-xs font-black ${
              trend === 'up' ? 'text-emerald-600' : trend === 'down' ? 'text-red-600' : 'text-gray-400'
            }`}
          >
            {change}
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-black text-gray-900 leading-none">{value}</p>
        <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mt-1">{label}</p>
      </div>
    </div>
  );
};

export default StatCard;
