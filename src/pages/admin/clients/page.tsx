import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, RefreshCw, Search } from 'lucide-react';
import {
  loadAdminClientDirectory,
  type AdminClientDirectoryRow,
} from '@/lib/admin-journey-actions';
import { JOURNEY_SEQUENCE, STAGE_BADGE } from '@/lib/journey-status';

/**
 * Client directory. One row per `clients.user_id`, read live from Supabase.
 *
 * This page previously rendered a hardcoded array of eight invented people
 * (Maria Torres, James Wright, Priya Patel, Carlos Mendez, Angela Kim,
 * Roberto Diaz, Linda Johnson, Ana Garcia) with made-up matter numbers, Clio
 * ids, Shopify order ids and HubSpot ids. Staff could not tell real clients from
 * fabricated ones, which is the worst possible failure for a page whose whole
 * job is to tell you who needs chasing. There is no fallback data here on
 * purpose: an empty table means the database is empty, and anything else would
 * be a lie.
 */

type Tier = 'Standard' | 'Mid-Tier' | 'Concierge';
type Lang = 'EN' | 'ES';

const tierBadge: Record<Tier, string> = {
  Standard: 'bg-gray-100 text-gray-600',
  'Mid-Tier': 'bg-blue-50 text-blue-700',
  Concierge: 'bg-amber-50 text-amber-700',
};

const langBadge: Record<Lang, string> = {
  EN: 'bg-gray-100 text-gray-600',
  ES: 'bg-yellow-50 text-yellow-700',
};

const intakeBadge: Record<AdminClientDirectoryRow['intakeStatus'], string> = {
  'Not Started': 'bg-red-50 text-red-600',
  'In Progress': 'bg-amber-50 text-amber-700',
  Completed: 'bg-emerald-50 text-emerald-700',
};

const TIERS: Tier[] = ['Standard', 'Mid-Tier', 'Concierge'];
const LANGS: Lang[] = ['EN', 'ES'];

/** Relative time from an ISO timestamp. Returns null for missing/!Date input. */
function timeAgo(iso: string | null): string | null {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;
  const seconds = Math.floor((Date.now() - then) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} mo ago`;
  return `${Math.floor(months / 12)} yr ago`;
}

const asTier = (value: string | null): Tier | null =>
  value === 'Standard' || value === 'Mid-Tier' || value === 'Concierge' ? value : null;

const AdminClients = () => {
  const [rows, setRows] = useState<AdminClientDirectoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [tierFilter, setTierFilter] = useState<Tier | 'all'>('all');
  const [langFilter, setLangFilter] = useState<Lang | 'all'>('all');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    const result = await loadAdminClientDirectory();
    setRows(result.rows);
    setError(result.error);
    setWarning(result.warning);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      // Same value the Stage cell renders, so the filter cannot disagree with
      // what the admin sees on screen.
      const shown = row.currentStage ?? row.stage;
      const matchesStage =
        stageFilter === 'all'
          ? true
          : stageFilter === 'none'
            ? shown === null
            : stageFilter === 'no-matter'
              ? row.matterCount === 0
              : shown === stageFilter;
      const matchesTier =
        tierFilter === 'all' || (asTier(row.tier) ?? null) === tierFilter;
      const matchesLang = langFilter === 'all' || row.language === langFilter;
      if (!matchesStage || !matchesTier || !matchesLang) return false;
      if (!q) return true;
      return [row.name, row.email, row.service ?? '', row.userId, row.clioMatterId ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [rows, search, stageFilter, tierFilter, langFilter]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-gray-900">Client Directory</h1>
          <p className="text-xs text-gray-500">
            Every client in Supabase, and where they are in the journey.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-500">
            {rows.length} client{rows.length === 1 ? '' : 's'}
          </span>
          <button
            onClick={() => void load(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-black text-gray-600 bg-white border border-gray-200 hover:border-gray-300 disabled:opacity-40 transition-colors"
          >
            {refreshing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            Refresh
          </button>
        </div>
      </div>

      {warning && (
        <p role="status" className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
          Order and Clio links are temporarily unavailable: {warning}
        </p>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, service, or id..."
            className="w-full bg-white border border-gray-200 rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-bold text-gray-600 cursor-pointer focus:outline-none focus:border-[#00cfff]"
          >
            <option value="all">All Stages</option>
            <option value="none">No stage yet</option>
            <option value="no-matter">No purchase yet</option>
            {JOURNEY_SEQUENCE.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value as Tier | 'all')}
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-bold text-gray-600 cursor-pointer focus:outline-none focus:border-[#00cfff]"
          >
            <option value="all">All Tiers</option>
            {TIERS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value as Lang | 'all')}
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-bold text-gray-600 cursor-pointer focus:outline-none focus:border-[#00cfff]"
          >
            <option value="all">All Languages</option>
            {LANGS.map((l) => (
              <option key={l} value={l}>
                {l === 'EN' ? 'English' : 'Spanish'}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <p className="px-5 py-10 text-center text-sm text-gray-400">Loading clients…</p>
        ) : error ? (
          <p className="px-5 py-10 text-center text-sm text-red-500">{error}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-14px font-black uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">Stage</th>
                  <th className="px-5 py-3">Tier</th>
                  <th className="px-5 py-3 hidden lg:table-cell">Language</th>
                  <th className="px-5 py-3 hidden lg:table-cell">Intake</th>
                  <th className="px-5 py-3 hidden xl:table-cell">Missing Docs</th>
                  <th className="px-5 py-3 hidden xl:table-cell">Last Activity</th>
                  <th className="px-5 py-3 text-right">Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-5 py-10 text-center text-sm text-gray-400">
                      {rows.length === 0
                        ? 'No clients yet. They appear here as soon as someone signs up.'
                        : 'No clients match your filters.'}
                    </td>
                  </tr>
                )}
                {filtered.map((row) => {
                  const last = timeAgo(row.lastActivityAt);
                  return (
                    <tr key={row.userId} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0">
                            {row.name.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 truncate">{row.name}</p>
                            <p className="text-xs text-gray-400">{row.email}</p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {row.service ?? 'No matter yet'}
                              {row.matterCount > 1 ? ` · ${row.matterCount} matters` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        {row.currentStage ?? row.stage ? (
                          <span
                            className={`text-14px font-black px-2.5 py-1 rounded-full whitespace-nowrap ${STAGE_BADGE[(row.currentStage ?? row.stage)!]}`}
                          >
                            {row.currentStage ?? row.stage}
                          </span>
                        ) : (
                          <span className="text-14px font-black px-2.5 py-1 rounded-full bg-gray-100 text-gray-500 whitespace-nowrap">
                            —
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {asTier(row.tier) ? (
                          <span
                            className={`text-14px font-black px-2.5 py-1 rounded-full ${tierBadge[asTier(row.tier)!]}`}
                          >
                            {row.tier}
                          </span>
                        ) : (
                          <span className="text-14px text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 hidden lg:table-cell">
                        <span
                          className={`text-14px font-black px-2 py-0.5 rounded ${langBadge[row.language]}`}
                        >
                          {row.language}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 hidden lg:table-cell">
                        <span
                          className={`text-14px font-black px-2 py-0.5 rounded-full ${intakeBadge[row.intakeStatus]}`}
                        >
                          {row.intakeStatus}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 hidden xl:table-cell">
                        {row.missingDocs.length > 0 ? (
                          <div className="flex flex-col gap-0.5">
                            {row.missingDocs.map((doc, i) => (
                              <span key={i} className="text-14px text-red-600 font-medium">
                                {doc}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-14px text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 hidden xl:table-cell text-xs text-gray-400">
                        {last ?? '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {row.clioMatterId ? (
                            <a
                              href={`https://app.clio.com/matters/${encodeURIComponent(row.clioMatterId)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-13px font-bold bg-blue-50 text-blue-700 px-2 py-1 rounded hover:bg-blue-100 transition-colors"
                              title="Open in Clio"
                            >
                              Clio
                            </a>
                          ) : null}
                          {row.shopifyOrderId ? (
                            <a
                              href={`https://admin.shopify.com/orders/${encodeURIComponent(row.shopifyOrderId.replace(/^#?/, ''))}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-13px font-bold bg-green-50 text-green-700 px-2 py-1 rounded hover:bg-green-100 transition-colors"
                              title="Open in Shopify"
                            >
                              Shopify
                            </a>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminClients;
