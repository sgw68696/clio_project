import { BarChart3, LineChart, PieChart } from 'lucide-react';

const AdminAnalytics = () => {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[
          { icon: LineChart, title: 'Conversations Over Time', desc: 'Chart coming soon' },
          { icon: PieChart, title: 'Topic Distribution', desc: 'Chart coming soon' },
          { icon: BarChart3, title: 'Language Split', desc: 'Chart coming soon' },
        ].map((c) => (
          <div key={c.title} className="bg-white border border-gray-100 rounded-xl p-6 shadow-sm flex flex-col items-center justify-center text-center gap-3 min-h-[220px]">
            <c.icon className="w-8 h-8 text-gray-300" />
            <p className="text-sm font-black text-gray-900">{c.title}</p>
            <p className="text-xs text-gray-400">{c.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminAnalytics;
