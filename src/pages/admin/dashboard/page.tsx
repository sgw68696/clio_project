import { Link } from 'react-router-dom';
import {
  Users,
  AlertTriangle,
  Phone,
  FileText,
  Clock,
  ArrowRight,
  Globe,
  Star,
  TrendingUp,
  CalendarDays,
  ExternalLink,
} from 'lucide-react';
import StatCard from '../components/StatCard';

/* ── Mock data: active clients ───────────────────────────────────── */
const JOURNEY_STAGES = [
  'Genie Welcome',
  'Genie Discovery',
  'Genie Received',
  'Genie Gold Review',
  'Genie Follow-Up',
  'Genie Workshop',
  'Genie Final Check',
  'Genie Portal',
  'Wish Granted',
] as const;

type Stage = (typeof JOURNEY_STAGES)[number];
type Tier = 'Standard' | 'Mid-Tier' | 'Concierge';
type Lang = 'EN' | 'ES';

interface Client {
  id: string;
  name: string;
  email: string;
  service: string;
  stage: Stage;
  tier: Tier;
  lang: Lang;
  assignedTo: string;
  lastContact: string;
  nextAction: string;
  clioMatterId: string;
  shopifyOrderId: string;
  hubspotContactId: string;
}

const activeClients: Client[] = [
  {
    id: 'C-1021',
    name: 'Maria Torres',
    email: 'maria.t@email.com',
    service: 'Divorce – Confident',
    stage: 'Genie Workshop',
    tier: 'Concierge',
    lang: 'ES',
    assignedTo: 'Sarah G.',
    lastContact: '2 hrs ago',
    nextAction: 'Documents being prepared',
    clioMatterId: 'M-4421',
    shopifyOrderId: '#SO-9081',
    hubspotContactId: 'HS-332',
  },
  {
    id: 'C-1020',
    name: 'James Wright',
    email: 'j.wright@email.com',
    service: 'LLC Formation – Starter',
    stage: 'Genie Received',
    tier: 'Standard',
    lang: 'EN',
    assignedTo: '—',
    lastContact: '1 day ago',
    nextAction: 'Awaiting Gold Review',
    clioMatterId: 'M-4420',
    shopifyOrderId: '#SO-9078',
    hubspotContactId: 'HS-330',
  },
  {
    id: 'C-1019',
    name: 'Priya Patel',
    email: 'priya.p@email.com',
    service: 'Eviction – Starter',
    stage: 'Genie Follow-Up',
    tier: 'Mid-Tier',
    lang: 'EN',
    assignedTo: 'David R.',
    lastContact: '3 days ago',
    nextAction: 'Missing: proof of residence',
    clioMatterId: 'M-4419',
    shopifyOrderId: '#SO-9075',
    hubspotContactId: 'HS-328',
  },
  {
    id: 'C-1018',
    name: 'Carlos Mendez',
    email: 'carlos.m@email.com',
    service: 'Divorce – VIP',
    stage: 'Genie Gold Review',
    tier: 'Concierge',
    lang: 'ES',
    assignedTo: 'Sarah G.',
    lastContact: '5 hrs ago',
    nextAction: 'QA review in progress',
    clioMatterId: 'M-4418',
    shopifyOrderId: '#SO-9072',
    hubspotContactId: 'HS-326',
  },
  {
    id: 'C-1017',
    name: 'Angela Kim',
    email: 'a.kim@email.com',
    service: 'Small Claims – Starter',
    stage: 'Genie Welcome',
    tier: 'Standard',
    lang: 'EN',
    assignedTo: '—',
    lastContact: 'Just now',
    nextAction: 'Complete intake form',
    clioMatterId: '—',
    shopifyOrderId: '#SO-9070',
    hubspotContactId: 'HS-324',
  },
  {
    id: 'C-1016',
    name: 'Roberto Diaz',
    email: 'r.diaz@email.com',
    service: 'Name Change – Starter',
    stage: 'Genie Portal',
    tier: 'Standard',
    lang: 'ES',
    assignedTo: '—',
    lastContact: '2 days ago',
    nextAction: 'Upload docs to portal',
    clioMatterId: 'M-4416',
    shopifyOrderId: '#SO-9068',
    hubspotContactId: 'HS-322',
  },
];

/* ── Callback requests ───────────────────────────────────────────── */
interface Callback {
  id: string;
  client: string;
  reason: string;
  tier: Tier;
  lang: Lang;
  requested: string;
  assignedTo: string;
}

const callbackQueue: Callback[] = [
  { id: 'CB-042', client: 'Priya Patel', reason: 'Missing info guidance', tier: 'Mid-Tier', lang: 'EN', requested: '1 hr ago', assignedTo: 'David R.' },
  { id: 'CB-041', client: 'Maria Torres', reason: 'Document ready confirmation', tier: 'Concierge', lang: 'ES', requested: '3 hrs ago', assignedTo: 'Sarah G.' },
  { id: 'CB-040', client: 'New client', reason: 'Intake help request', tier: 'Standard', lang: 'EN', requested: '5 hrs ago', assignedTo: 'Unassigned' },
];

/* ── Missing information ─────────────────────────────────────────── */
interface MissingInfo {
  client: string;
  service: string;
  missing: string;
  stage: Stage;
  daysWaiting: number;
}

const missingInfoQueue: MissingInfo[] = [
  { client: 'Priya Patel', service: 'Eviction – Starter', missing: 'Proof of residence', stage: 'Genie Follow-Up', daysWaiting: 3 },
  { client: 'James Wright', service: 'LLC Formation – Starter', missing: 'Operating agreement draft', stage: 'Genie Received', daysWaiting: 2 },
  { client: 'Roberto Diaz', service: 'Name Change – Starter', missing: 'Government-issued ID', stage: 'Genie Portal', daysWaiting: 1 },
];

/* ── Overdue tasks ───────────────────────────────────────────────── */
interface OverdueTask {
  client: string;
  task: string;
  dueDate: string;
  daysOverdue: number;
  assignedTo: string;
}

const overdueTasks: OverdueTask[] = [
  { client: 'Priya Patel', task: 'Follow up on missing proof of residence', dueDate: 'Sep 1', daysOverdue: 2, assignedTo: 'David R.' },
  { client: 'James Wright', task: 'Gold Review – intake completeness check', dueDate: 'Sep 2', daysOverdue: 1, assignedTo: 'Unassigned' },
];

/* ── Helper: tier badge colors ───────────────────────────────────── */
const tierBadge: Record<Tier, string> = {
  Standard: 'bg-gray-100 text-gray-600',
  'Mid-Tier': 'bg-blue-50 text-blue-700',
  Concierge: 'bg-amber-50 text-amber-700',
};

const stageBadge: Record<Stage, string> = {
  'Genie Welcome': 'bg-purple-50 text-purple-700',
  'Genie Discovery': 'bg-indigo-50 text-indigo-700',
  'Genie Received': 'bg-blue-50 text-blue-700',
  'Genie Gold Review': 'bg-amber-50 text-amber-700',
  'Genie Follow-Up': 'bg-red-50 text-red-600',
  'Genie Workshop': 'bg-cyan-50 text-cyan-700',
  'Genie Final Check': 'bg-teal-50 text-teal-700',
  'Genie Portal': 'bg-emerald-50 text-emerald-700',
  'Wish Granted': 'bg-green-50 text-green-700',
};

const langBadge: Record<Lang, string> = {
  EN: 'bg-gray-100 text-gray-600',
  ES: 'bg-yellow-50 text-yellow-700',
};

/* ── Dashboard ───────────────────────────────────────────────────── */
const AdminDashboard = () => {
  return (
    <div className="flex flex-col gap-6">
      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard label="Active Clients" value="6" change="+2 this week" trend="up" icon={Users} />
        <StatCard label="Needs Attention" value="3" icon={AlertTriangle} accent="bg-red-100" />
        <StatCard label="Callback Queue" value="3" icon={Phone} accent="bg-amber-100" />
        <StatCard label="Missing Info" value="3" icon={FileText} accent="bg-orange-100" />
        <StatCard label="Concierge Clients" value="2" icon={Star} accent="bg-yellow-100" />
        <StatCard label="Overdue Tasks" value="2" icon={Clock} accent="bg-red-100" />
      </div>

      {/* ── Two-column layout: Active Clients + Queues ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* ── Active clients table (2 cols wide) ── */}
        <div className="xl:col-span-2 bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="text-base font-black text-gray-900">Active Clients – Journey Tracker</h2>
            <Link
              to="/admin/clients"
              className="flex items-center gap-1.5 text-sm font-bold text-[#009ab8] hover:text-[#007a94] cursor-pointer transition-colors"
            >
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-[11px] font-black uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">Stage</th>
                  <th className="px-5 py-3 hidden lg:table-cell">Tier</th>
                  <th className="px-5 py-3 hidden xl:table-cell">Assigned To</th>
                  <th className="px-5 py-3 hidden xl:table-cell">Next Action</th>
                  <th className="px-5 py-3 text-right">Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {activeClients.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0">
                          {c.name.charAt(0)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 truncate">{c.name}</p>
                          <p className="text-xs text-gray-400">{c.service}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`text-[11px] font-black px-2.5 py-1 rounded-full whitespace-nowrap ${stageBadge[c.stage]}`}>
                        {c.stage}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 hidden lg:table-cell">
                      <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${tierBadge[c.tier]}`}>
                        {c.tier}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 hidden xl:table-cell text-xs text-gray-600 font-medium">{c.assignedTo}</td>
                    <td className="px-5 py-3.5 hidden xl:table-cell text-xs text-gray-500 max-w-[200px] truncate">{c.nextAction}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={`https://app.clio.com/matters/${c.clioMatterId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-1 rounded hover:bg-blue-100 transition-colors"
                          title="Open in Clio"
                        >
                          Clio
                        </a>
                        <a
                          href={`https://admin.shopify.com/orders/${c.shopifyOrderId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold bg-green-50 text-green-700 px-2 py-1 rounded hover:bg-green-100 transition-colors"
                          title="Open in Shopify"
                        >
                          Shopify
                        </a>
                        <a
                          href={`https://app.hubspot.com/contacts/${c.hubspotContactId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold bg-orange-50 text-orange-700 px-2 py-1 rounded hover:bg-orange-100 transition-colors"
                          title="Open in HubSpot"
                        >
                          HubSpot
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Right column: queues ── */}
        <div className="flex flex-col gap-6">
          {/* Callback requests */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="text-sm font-black text-gray-900 flex items-center gap-2">
                <Phone className="w-4 h-4 text-amber-500" /> Callback Requests
              </h2>
              <Link to="/admin/callbacks" className="text-xs font-bold text-[#009ab8] hover:text-[#007a94] cursor-pointer">
                View all
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {callbackQueue.map((cb) => (
                <div key={cb.id} className="px-5 py-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-gray-900">{cb.client}</p>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${tierBadge[cb.tier]}`}>{cb.tier}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{cb.reason}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${langBadge[cb.lang]}`}>{cb.lang}</span>
                    <span className="text-[11px] text-gray-400">{cb.requested}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Missing information */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="text-sm font-black text-gray-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-orange-500" /> Missing Information
              </h2>
              <Link to="/admin/clients?filter=missing-info" className="text-xs font-bold text-[#009ab8] hover:text-[#007a94] cursor-pointer">
                View all
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {missingInfoQueue.map((mi, i) => (
                <div key={i} className="px-5 py-3 hover:bg-gray-50 transition-colors">
                  <p className="text-sm font-bold text-gray-900">{mi.client}</p>
                  <p className="text-xs text-red-600 font-medium mt-0.5">Missing: {mi.missing}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${stageBadge[mi.stage]}`}>{mi.stage}</span>
                    <span className="text-[11px] text-gray-400">{mi.daysWaiting}d waiting</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Overdue tasks */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="text-sm font-black text-gray-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-red-500" /> Overdue Tasks
              </h2>
            </div>
            <div className="divide-y divide-gray-50">
              {overdueTasks.map((t, i) => (
                <div key={i} className="px-5 py-3 hover:bg-gray-50 transition-colors">
                  <p className="text-sm font-bold text-gray-900">{t.client}</p>
                  <p className="text-xs text-gray-600 mt-0.5">{t.task}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[11px] text-red-600 font-bold">{t.daysOverdue}d overdue</span>
                    <span className="text-[11px] text-gray-400">{t.assignedTo}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Concierge & Spanish Support Queues ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Concierge queue */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-black text-gray-900 flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" /> Concierge Queue
            </h2>
            <span className="text-[11px] font-bold bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full">2 active</span>
          </div>
          <div className="divide-y divide-gray-50">
            {activeClients
              .filter((c) => c.tier === 'Concierge')
              .map((c) => (
                <div key={c.id} className="px-5 py-3.5 hover:bg-gray-50 transition-colors flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-black flex-shrink-0">
                    {c.name.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-900">{c.name}</p>
                    <p className="text-xs text-gray-500">{c.service}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${stageBadge[c.stage]}`}>{c.stage}</span>
                    <p className="text-[11px] text-gray-400 mt-1">Assigned: {c.assignedTo}</p>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Spanish support queue */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-black text-gray-900 flex items-center gap-2">
              <Globe className="w-4 h-4 text-yellow-600" /> Spanish Support Queue
            </h2>
            <span className="text-[11px] font-bold bg-yellow-50 text-yellow-700 px-2.5 py-1 rounded-full">2 active</span>
          </div>
          <div className="divide-y divide-gray-50">
            {activeClients
              .filter((c) => c.lang === 'ES')
              .map((c) => (
                <div key={c.id} className="px-5 py-3.5 hover:bg-gray-50 transition-colors flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-yellow-100 text-yellow-700 flex items-center justify-center text-xs font-black flex-shrink-0">
                    {c.name.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-900">{c.name}</p>
                    <p className="text-xs text-gray-500">{c.service}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${stageBadge[c.stage]}`}>{c.stage}</span>
                    <p className="text-[11px] text-gray-400 mt-1">Assigned: {c.assignedTo}</p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
