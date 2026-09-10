import { useState } from 'react';
import { Phone, Clock } from 'lucide-react';

type Tier = 'Standard' | 'Mid-Tier' | 'Concierge';
type Lang = 'EN' | 'ES';
type Status = 'New' | 'In Progress' | 'Completed';

interface Callback {
  id: string;
  client: string;
  phone: string;
  reason: string;
  tier: Tier;
  lang: Lang;
  stage: string;
  status: Status;
  requested: string;
  assignedTo: string;
  notes?: string;
}

const MOCK: Callback[] = [
  {
    id: 'CB-042',
    client: 'Priya Patel',
    phone: '(555) 012-3456',
    reason: 'Missing info guidance',
    tier: 'Mid-Tier',
    lang: 'EN',
    stage: 'Genie Follow-Up',
    status: 'New',
    requested: '1 hr ago',
    assignedTo: 'Unassigned',
  },
  {
    id: 'CB-041',
    client: 'Maria Torres',
    phone: '(555) 013-7890',
    reason: 'Document ready confirmation',
    tier: 'Concierge',
    lang: 'ES',
    stage: 'Genie Workshop',
    status: 'In Progress',
    requested: '3 hrs ago',
    assignedTo: 'Sarah G.',
    notes: 'Call back after 3pm PT',
  },
  {
    id: 'CB-040',
    client: 'Angela Kim',
    phone: '(555) 014-2233',
    reason: 'Intake help request',
    tier: 'Standard',
    lang: 'EN',
    stage: 'Genie Welcome',
    status: 'New',
    requested: '5 hrs ago',
    assignedTo: 'Unassigned',
  },
  {
    id: 'CB-039',
    client: 'Carlos Mendez',
    phone: '(555) 015-7788',
    reason: 'Intake not started – outreach',
    tier: 'Concierge',
    lang: 'ES',
    stage: 'Genie Discovery',
    status: 'New',
    requested: 'Yesterday',
    assignedTo: 'Sarah G.',
  },
  {
    id: 'CB-038',
    client: 'Roberto Diaz',
    phone: '(555) 016-5566',
    reason: 'Document upload help',
    tier: 'Standard',
    lang: 'ES',
    stage: 'Genie Portal',
    status: 'Completed',
    requested: '2 days ago',
    assignedTo: 'David R.',
  },
];

const tierBadge: Record<Tier, string> = {
  Standard: 'bg-gray-100 text-gray-600',
  'Mid-Tier': 'bg-blue-50 text-blue-700',
  Concierge: 'bg-amber-50 text-amber-700',
};

const langBadge: Record<Lang, string> = {
  EN: 'bg-gray-100 text-gray-600',
  ES: 'bg-yellow-50 text-yellow-700',
};

const statusClass: Record<Status, string> = {
  New: 'bg-red-50 text-red-600',
  'In Progress': 'bg-amber-50 text-amber-700',
  Completed: 'bg-emerald-50 text-emerald-700',
};

const AdminCallbacks = () => {
  const [statusFilter, setStatusFilter] = useState<'all' | Status>('all');

  const filtered = MOCK.filter((cb) => statusFilter === 'all' || cb.status === statusFilter);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-gray-900">Callback Requests</h1>
          <p className="text-xs text-gray-500">Client-initiated callbacks and proactive outreach tasks.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {(['all', 'New', 'In Progress', 'Completed'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-2 rounded-lg text-xs font-black cursor-pointer transition-colors ${
                statusFilter === s
                  ? 'bg-gray-900 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="divide-y divide-gray-50">
          {filtered.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-gray-400">No callbacks in this status.</p>
          )}
          {filtered.map((cb) => (
            <div key={cb.id} className="flex flex-col md:flex-row md:items-center gap-3 px-5 py-4 hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <span className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black flex-shrink-0 ${
                  cb.tier === 'Concierge' ? 'bg-amber-100 text-amber-700' : 'bg-gray-900 text-white'
                }`}>
                  {cb.client.charAt(0)}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-gray-900">{cb.client}</p>
                    <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${tierBadge[cb.tier]}`}>{cb.tier}</span>
                    <span className={`text-[11px] font-black px-1.5 py-0.5 rounded ${langBadge[cb.lang]}`}>{cb.lang}</span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">{cb.reason}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {cb.phone}</span>
                  </p>
                  {cb.notes && (
                    <p className="text-xs text-amber-600 font-medium mt-1">Note: {cb.notes}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3 md:gap-5 md:justify-end flex-shrink-0">
                <div className="text-right hidden md:block">
                  <span className={`text-[11px] font-black px-2.5 py-1 rounded-full whitespace-nowrap ${statusClass[cb.status]}`}>
                    {cb.status}
                  </span>
                  <p className="text-[11px] text-gray-400 mt-1">{cb.stage}</p>
                </div>
                <div className="text-right hidden md:block">
                  <p className="text-xs text-gray-600 font-medium">{cb.assignedTo}</p>
                  <p className="text-[11px] text-gray-400 flex items-center gap-1 justify-end mt-0.5">
                    <Clock className="w-3 h-3" /> {cb.requested}
                  </p>
                </div>
                <span className="md:hidden">
                  <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${statusClass[cb.status]}`}>{cb.status}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminCallbacks;
