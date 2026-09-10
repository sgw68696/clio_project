import { useState } from 'react';
import { Search, ExternalLink, Filter } from 'lucide-react';

/* ── Types ───────────────────────────────────────────────────────── */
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
  intakeStatus: 'Not Started' | 'In Progress' | 'Completed';
  missingDocs: string[];
}

/* ── Mock data ───────────────────────────────────────────────────── */
const allClients: Client[] = [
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
    intakeStatus: 'Completed',
    missingDocs: [],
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
    intakeStatus: 'Completed',
    missingDocs: ['Operating agreement draft'],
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
    intakeStatus: 'Completed',
    missingDocs: ['Proof of residence'],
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
    intakeStatus: 'Completed',
    missingDocs: [],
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
    intakeStatus: 'Not Started',
    missingDocs: [],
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
    intakeStatus: 'Completed',
    missingDocs: ['Government-issued ID'],
  },
  {
    id: 'C-1015',
    name: 'Linda Johnson',
    email: 'linda.j@email.com',
    service: 'Divorce – Starter',
    stage: 'Genie Final Check',
    tier: 'Mid-Tier',
    lang: 'EN',
    assignedTo: 'David R.',
    lastContact: '6 hrs ago',
    nextAction: 'Final QA before delivery',
    clioMatterId: 'M-4415',
    shopifyOrderId: '#SO-9065',
    hubspotContactId: 'HS-320',
    intakeStatus: 'Completed',
    missingDocs: [],
  },
  {
    id: 'C-1014',
    name: 'Ana Garcia',
    email: 'ana.g@email.com',
    service: 'LLC Formation – Confident',
    stage: 'Wish Granted',
    tier: 'Standard',
    lang: 'ES',
    assignedTo: '—',
    lastContact: '3 days ago',
    nextAction: 'Matter completed',
    clioMatterId: 'M-4414',
    shopifyOrderId: '#SO-9062',
    hubspotContactId: 'HS-318',
    intakeStatus: 'Completed',
    missingDocs: [],
  },
];

/* ── Badge colors ────────────────────────────────────────────────── */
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

const intakeBadge: Record<Client['intakeStatus'], string> = {
  'Not Started': 'bg-red-50 text-red-600',
  'In Progress': 'bg-amber-50 text-amber-700',
  Completed: 'bg-emerald-50 text-emerald-700',
};

/* ── Component ───────────────────────────────────────────────────── */
const AdminClients = () => {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<Stage | 'all'>('all');
  const [tierFilter, setTierFilter] = useState<Tier | 'all'>('all');
  const [langFilter, setLangFilter] = useState<Lang | 'all'>('all');

  const filtered = allClients.filter((c) => {
    const matchesStage = stageFilter === 'all' || c.stage === stageFilter;
    const matchesTier = tierFilter === 'all' || c.tier === tierFilter;
    const matchesLang = langFilter === 'all' || c.lang === langFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.service.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q);
    return matchesStage && matchesTier && matchesLang && matchesSearch;
  });

  return (
    <div className="flex flex-col gap-4">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-gray-900">Journey Tracking</h1>
          <p className="text-xs text-gray-500">All clients across every stage of the Genie Journey.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-500">{filtered.length} clients</span>
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, service, or ID..."
            className="w-full bg-white border border-gray-200 rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as Stage | 'all')}
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-bold text-gray-600 cursor-pointer focus:outline-none focus:border-[#00cfff]"
          >
            <option value="all">All Stages</option>
            {JOURNEY_STAGES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value as Tier | 'all')}
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-bold text-gray-600 cursor-pointer focus:outline-none focus:border-[#00cfff]"
          >
            <option value="all">All Tiers</option>
            <option value="Standard">Standard</option>
            <option value="Mid-Tier">Mid-Tier</option>
            <option value="Concierge">Concierge</option>
          </select>
          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value as Lang | 'all')}
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-bold text-gray-600 cursor-pointer focus:outline-none focus:border-[#00cfff]"
          >
            <option value="all">All Languages</option>
            <option value="EN">English</option>
            <option value="ES">Spanish</option>
          </select>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-[11px] font-black uppercase tracking-wider text-gray-500">
                <th className="px-5 py-3">Client</th>
                <th className="px-5 py-3">Stage</th>
                <th className="px-5 py-3">Tier</th>
                <th className="px-5 py-3 hidden lg:table-cell">Language</th>
                <th className="px-5 py-3 hidden lg:table-cell">Intake</th>
                <th className="px-5 py-3 hidden xl:table-cell">Assigned To</th>
                <th className="px-5 py-3 hidden xl:table-cell">Missing Docs</th>
                <th className="px-5 py-3 hidden xl:table-cell">Last Contact</th>
                <th className="px-5 py-3 text-right">Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-5 py-10 text-center text-sm text-gray-400">
                    No clients match your filters.
                  </td>
                </tr>
              )}
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0">
                        {c.name.charAt(0)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 truncate">{c.name}</p>
                        <p className="text-xs text-gray-400">{c.email}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{c.service}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`text-[11px] font-black px-2.5 py-1 rounded-full whitespace-nowrap ${stageBadge[c.stage]}`}>
                      {c.stage}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${tierBadge[c.tier]}`}>
                      {c.tier}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 hidden lg:table-cell">
                    <span className={`text-[11px] font-black px-2 py-0.5 rounded ${langBadge[c.lang]}`}>{c.lang}</span>
                  </td>
                  <td className="px-5 py-3.5 hidden lg:table-cell">
                    <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${intakeBadge[c.intakeStatus]}`}>
                      {c.intakeStatus}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 hidden xl:table-cell text-xs text-gray-600 font-medium">{c.assignedTo}</td>
                  <td className="px-5 py-3.5 hidden xl:table-cell">
                    {c.missingDocs.length > 0 ? (
                      <div className="flex flex-col gap-0.5">
                        {c.missingDocs.map((d, i) => (
                          <span key={i} className="text-[11px] text-red-600 font-medium">{d}</span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[11px] text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 hidden xl:table-cell text-xs text-gray-400">{c.lastContact}</td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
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
    </div>
  );
};

export default AdminClients;
