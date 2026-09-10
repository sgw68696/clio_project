const queues = [
  { id: '#4818', user: 'D.L.', topic: 'Refund policy dispute', assignee: 'Unassigned', status: 'New', time: '1 hr ago' },
  { id: '#4812', user: 'S.M.', topic: 'Complex custody case', assignee: 'Sarah', status: 'In Progress', time: '4 hrs ago' },
  { id: '#4807', user: 'J.P.', topic: 'Order modification request', assignee: 'Sarah', status: 'In Progress', time: 'Yesterday' },
  { id: '#4795', user: 'L.G.', topic: 'Payment issue', assignee: 'Unassigned', status: 'New', time: '2 days ago' },
];

const statusClass: Record<string, string> = {
  New: 'bg-red-50 text-red-600',
  'In Progress': 'bg-amber-50 text-amber-700',
  Resolved: 'bg-emerald-50 text-emerald-700',
};

const AdminEscalations = () => {
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100">
        <h2 className="text-base font-black text-gray-900">Escalation Queue</h2>
        <p className="text-xs text-gray-400">Conversations flagged as needing human support team review.</p>
      </div>
      <div className="divide-y divide-gray-50">
        {queues.map((q) => (
          <div key={q.id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors">
            <span className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-black flex-shrink-0">
              {q.user.charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900 truncate">{q.user}</p>
              <p className="text-sm text-gray-500 truncate">{q.topic}</p>
            </div>
            <span className={`text-[11px] font-black px-2.5 py-1 rounded-full whitespace-nowrap ${statusClass[q.status]}`}>
              {q.status}
            </span>
            <div className="hidden md:block w-28 text-xs text-gray-500">
              {q.assignee === 'Unassigned' ? <span className="text-gray-400">Unassigned</span> : q.assignee}
            </div>
            <span className="text-xs text-gray-400 whitespace-nowrap">{q.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminEscalations;
