import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X, Mail, Clock } from 'lucide-react';
import MessageContent from '../components/MessageContent';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  time: string;
}

interface Conv {
  id: string;
  user: string;
  email: string;
  topic: string;
  started: string;
  lastActive: string;
  messages: number;
  status: 'Active' | 'Resolved' | 'Escalated';
  lang: 'EN' | 'ES';
  transcript: Msg[];
}

const MOCK: Conv[] = [
  {
    id: '#4821',
    user: 'M.T.',
    email: 'mt@example.com',
    topic: 'Divorce pricing',
    started: 'Sep 3, 9:12 AM',
    lastActive: '2 min ago',
    messages: 8,
    status: 'Active',
    lang: 'EN',
    transcript: [
      { role: 'user', content: 'How much does a divorce cost?', time: '9:12 AM' },
      { role: 'assistant', content: 'Our **divorce document preparation** starts at **$1,299**. We offer three packages: **Starter** ($1,299), **Confident** ($1,799), and **VIP** ($2,499). See [/divorces] for details.', time: '9:12 AM' },
      { role: 'user', content: 'What\'s included in Confident?', time: '9:14 AM' },
      { role: 'assistant', content: 'The **Confident Divorce** package includes full support plus property division.', time: '9:14 AM' },
    ],
  },
  {
    id: '#4820',
    user: 'R.K.',
    email: 'rk@example.com',
    topic: 'Eviction timeline',
    started: 'Sep 3, 8:40 AM',
    lastActive: '14 min ago',
    messages: 5,
    status: 'Resolved',
    lang: 'EN',
    transcript: [
      { role: 'user', content: 'How fast do I get eviction documents?', time: '8:40 AM' },
      { role: 'assistant', content: 'Documents are prepared within **48 hours** of a completed intake.', time: '8:41 AM' },
    ],
  },
  {
    id: '#4819',
    user: 'A.V.',
    email: 'av@example.com',
    topic: 'LLC formation',
    started: 'Sep 3, 7:05 AM',
    lastActive: '38 min ago',
    messages: 12,
    status: 'Active',
    lang: 'ES',
    transcript: [
      { role: 'user', content: '¿Cuánto cuesta formar una LLC?', time: '7:05 AM' },
      { role: 'assistant', content: 'Los paquetes de **formación de LLC** comienzan en **$399**.', time: '7:06 AM' },
    ],
  },
  {
    id: '#4818',
    user: 'D.L.',
    email: 'dl@example.com',
    topic: 'Refund policy',
    started: 'Sep 2, 6:20 PM',
    lastActive: '1 hr ago',
    messages: 4,
    status: 'Escalated',
    lang: 'EN',
    transcript: [
      { role: 'user', content: 'I want a refund, contact me please', time: '6:20 PM' },
      { role: 'assistant', content: 'I can help with our refund policy. Please email info@thelegaldocumentgenie.com within the applicable window.', time: '6:21 PM' },
    ],
  },
  {
    id: '#4817',
    user: 'C.R.',
    email: 'cr@example.com',
    topic: 'Small claims process',
    started: 'Sep 2, 4:02 PM',
    lastActive: '2 hrs ago',
    messages: 7,
    status: 'Resolved',
    lang: 'EN',
    transcript: [
      { role: 'user', content: 'How does small claims work?', time: '4:02 PM' },
      { role: 'assistant', content: 'Small claims filing packages start at **$199**. Take the quick quiz on [/small-claims] if unsure which package fits.', time: '4:03 PM' },
    ],
  },
];

const statusClass: Record<Conv['status'], string> = {
  Active: 'bg-emerald-50 text-emerald-700',
  Resolved: 'bg-gray-100 text-gray-600',
  Escalated: 'bg-red-50 text-red-600',
};

const AdminConversations = () => {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const [selected, setSelected] = useState<Conv | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | Conv['status']>('all');

  const filtered = MOCK.filter((c) => {
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const q = query.toLowerCase();
    const matchesQuery =
      !q ||
      c.user.toLowerCase().includes(q) ||
      c.topic.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {})}
            placeholder="Search by name, topic, or ID..."
            className="w-full bg-white border border-gray-200 rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(['all', 'Active', 'Resolved', 'Escalated'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-2 rounded-lg text-xs font-black cursor-pointer transition-colors ${
                statusFilter === s ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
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
            <p className="px-5 py-10 text-center text-sm text-gray-400">No conversations match your filters.</p>
          )}
          {filtered.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelected(c)}
              className="w-full text-left flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-black flex-shrink-0">
                {c.user.charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-gray-900">{c.user}</p>
                  <span className="text-[10px] font-black bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">{c.lang}</span>
                </div>
                <p className="text-sm text-gray-500 truncate">{c.topic}</p>
                <p className="text-xs text-gray-400 mt-0.5">{c.messages} messages · {c.lastActive}</p>
              </div>
              <span className={`text-[11px] font-black px-2.5 py-1 rounded-full whitespace-nowrap ${statusClass[c.status]}`}>
                {c.status}
              </span>
              <span className="text-xs text-gray-400 whitespace-nowrap hidden md:block">{c.id}</span>
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" onClick={() => setSelected(null)}>
          <div
            className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-black">
                  {selected.user.charAt(0)}
                </span>
                <div>
                  <p className="text-sm font-black text-gray-900">{selected.user}</p>
                  <p className="text-xs text-gray-400">{selected.id} · {selected.topic}</p>
                </div>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4 px-5 py-3 bg-gray-50 border-b border-gray-100 text-xs text-gray-500 flex-shrink-0">
              <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> {selected.email}</span>
              <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {selected.started}</span>
            </div>

            <div className="flex items-center gap-2 px-5 py-2 border-b border-gray-100 flex-shrink-0">
              <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${statusClass[selected.status]}`}>
                {selected.status}
              </span>
              <span className="text-[11px] text-gray-400 ml-auto">{selected.messages} messages</span>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 bg-gray-50 space-y-3">
              {selected.transcript.map((m, idx) =>
                m.role === 'user' ? (
                  <div key={idx} className="flex justify-end">
                    <div className="max-w-[85%] bg-gray-900 text-white text-sm leading-relaxed px-4 py-2.5 rounded-2xl rounded-br-sm whitespace-pre-wrap break-words">
                      {m.content}
                      <p className="text-[10px] text-white/50 mt-1">{m.time}</p>
                    </div>
                  </div>
                ) : (
                  <div key={idx} className="flex justify-start gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#00cfff] flex items-center justify-center flex-shrink-0 mt-0.5 text-black font-black text-xs">G</div>
                    <div className="bg-white border border-gray-100 text-gray-900 text-sm leading-relaxed px-4 py-2.5 rounded-2xl rounded-bl-sm shadow-sm whitespace-pre-wrap break-words max-w-[85%]">
                      <MessageContent content={m.content} />
                      <p className="text-[10px] text-gray-400 mt-1">{m.time}</p>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminConversations;
