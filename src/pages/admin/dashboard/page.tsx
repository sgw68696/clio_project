import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  AlertTriangle,
  Phone,
  FileText,
  ArrowRight,
  Star,
  Loader2,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import {
  loadAdminClientDirectory,
  loadAdminConversations,
  type AdminClientDirectoryRow,
  type AdminConversationRow,
} from '@/lib/admin-journey-actions';
import { STAGE_BADGE } from '@/lib/journey-status';

/**
 * Admin dashboard.
 *
 * Every number here is counted from the database at render time. The previous
 * version hardcoded all six stat cards ("6" active clients, "3" callbacks,
 * "2" overdue tasks) and three invented queues, so the landing screen for staff
 * was fiction — a staff member could act on "Priya Patel needs proof of
 * residence" for a person who does not exist.
 *
 * Two cards were removed rather than re-invented:
 *   • "Overdue Tasks" — the `tasks` table exists but is deny-all and no code
 *     writes it, so there is no source to count. It will come back with the
 *     Make.com scenario that populates it.
 *   • The `change`/"+2 this week" trend — needs a created_at history that
 *     `clients` does not have until matters exist per client.
 */

const timeAgo = (iso: string | null): string => {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return `${Math.floor(days / 30)} mo ago`;
};

const asTier = (v: string | null) =>
  v === 'Standard' || v === 'Mid-Tier' || v === 'Concierge' ? v : null;

const AdminDashboard = () => {
  const [clients, setClients] = useState<AdminClientDirectoryRow[]>([]);
  const [callbacks, setCallbacks] = useState<AdminConversationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [dir, conv] = await Promise.all([
      loadAdminClientDirectory(),
      loadAdminConversations({ onlyCallbacks: true }),
    ]);
    setClients(dir.rows);
    setCallbacks(conv.rows);
    setError(dir.error ?? conv.error);
    setWarning(dir.warning);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const active = useMemo(() => clients.filter((c) => c.matterCount > 0), [clients]);
  const needsAttention = useMemo(
    () => clients.filter((c) => c.missingDocs.length > 0),
    [clients]
  );
  const pendingMissing = useMemo(
    () => needsAttention.reduce((sum, c) => sum + c.missingDocs.length, 0),
    [needsAttention]
  );
  const concierge = useMemo(
    () => active.filter((c) => asTier(c.tier) === 'Concierge').length,
    [active]
  );

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg px-4 py-2.5">
          {error}
        </p>
      )}
      {warning && (
        <p role="status" className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
          Order and Clio links are temporarily unavailable: {warning}
        </p>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
        <StatCard
          label="Active Clients"
          value={String(active.length)}
          icon={Users}
          change={`${clients.length} total`}
          trend="neutral"
        />
        <StatCard
          label="Needs Attention"
          value={String(needsAttention.length)}
          icon={AlertTriangle}
          accent="bg-red-100"
        />
        <StatCard
          label="Callback Queue"
          value={String(callbacks.length)}
          icon={Phone}
          accent="bg-amber-100"
        />
        <StatCard
          label="Missing Info"
          value={String(pendingMissing)}
          icon={FileText}
          accent="bg-orange-100"
        />
        <StatCard
          label="Concierge Clients"
          value={String(concierge)}
          icon={Star}
          accent="bg-yellow-100"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <h2 className="text-base font-black text-gray-900">
              Active Clients – Journey Tracker
            </h2>
            <Link
              to="/admin/clients"
              className="flex items-center gap-1 text-sm font-bold text-[#009ab8] hover:text-[#007a94] cursor-pointer transition-colors"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-14px font-black uppercase tracking-wider text-gray-500">
                  <th className="px-4 py-2.5">Client</th>
                  <th className="px-4 py-2.5">Stage</th>
                  <th className="px-4 py-2.5 hidden lg:table-cell">Tier</th>
                  <th className="px-4 py-2.5 hidden xl:table-cell">Last Activity</th>
                  <th className="px-4 py-2.5 text-right">Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                      <Loader2 className="w-4 h-4 animate-spin inline" />
                    </td>
                  </tr>
                )}
                {!loading && active.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-400">
                      No clients have a matter yet.
                    </td>
                  </tr>
                )}
                {active.map((c) => {
                  const tier = asTier(c.tier);
                  // The derived current stage, so this table names the same
                  // stage the client sees. `stage` (furthest logged) is the
                  // fallback for rows predating the derived value.
                  const displayStage = c.currentStage ?? c.stage;
                  return (
                    <tr key={c.userId} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0">
                            {c.name.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 truncate">{c.name}</p>
                            <p className="text-xs text-gray-400">{c.service ?? '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        {displayStage ? (
                          <span
                            className={`text-14px font-black px-2 py-0.5 rounded-full whitespace-nowrap ${STAGE_BADGE[displayStage]}`}
                          >
                            {displayStage}
                          </span>
                        ) : (
                          <span className="text-14px text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 hidden lg:table-cell">
                        {tier ? (
                          <span className="text-14px font-black px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                            {tier}
                          </span>
                        ) : (
                          <span className="text-14px text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 hidden xl:table-cell text-xs text-gray-400">
                        {timeAgo(c.lastActivityAt)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {c.clioMatterId && (
                            <a
                              href={`https://app.clio.com/matters/${encodeURIComponent(c.clioMatterId)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-13px font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded hover:bg-blue-100 transition-colors"
                            >
                              Clio
                            </a>
                          )}
                          {c.shopifyOrderId && (
                            <a
                              href={`https://admin.shopify.com/orders/${c.shopifyOrderId.replace(/^#?/, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-13px font-bold bg-green-50 text-green-700 px-2 py-0.5 rounded hover:bg-green-100 transition-colors"
                            >
                              Shopify
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {/* The heading and its "View all" link are now one flex row. They were
              sibling blocks, so the link rendered on its own line underneath the
              title while the table header beside it put them side by side. */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-4">
            <div className="flex items-center justify-between gap-2 mb-1">
              <h2 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-amber-500" /> Callback Requests
                <span className="text-xs font-bold text-gray-400">({callbacks.length})</span>
              </h2>
              <Link
                to="/admin/callbacks"
                className="text-xs font-bold text-[#009ab8] hover:text-[#007a94] cursor-pointer flex-shrink-0"
              >
                View all
              </Link>
            </div>
            {loading ? (
              <p className="text-xs text-gray-400 mt-3">Loading…</p>
            ) : callbacks.length === 0 ? (
              <p className="text-xs text-gray-400 mt-3">No open callback requests.</p>
            ) : (
              <div className="flex flex-col gap-2 mt-3">
                {callbacks.slice(0, 4).map((cb) => (
                  <div key={cb.id} className="border border-gray-100 rounded-lg p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-black text-gray-900 truncate">{cb.clientName}</p>
                      <span className="text-13px text-gray-400 flex-shrink-0">
                        {timeAgo(cb.updatedAt)}
                      </span>
                    </div>
                    <p className="text-14px text-gray-500 mt-1 line-clamp-2">
                      {cb.lastMessage ?? '—'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-4">
            <h2 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-orange-500" /> Missing Information
              <span className="text-xs font-bold text-gray-400">({pendingMissing})</span>
            </h2>
            {loading ? (
              <p className="text-xs text-gray-400 mt-3">Loading…</p>
            ) : needsAttention.length === 0 ? (
              <p className="text-xs text-gray-400 mt-3">Nothing outstanding from clients.</p>
            ) : (
              <div className="flex flex-col gap-2 mt-3">
                {needsAttention.slice(0, 4).map((c) => (
                  <div key={c.userId} className="border border-gray-100 rounded-lg p-2.5">
                    <p className="text-xs font-black text-gray-900 truncate">{c.name}</p>
                    <div className="flex flex-col gap-0.5 mt-1">
                      {c.missingDocs.map((doc, i) => (
                        <span key={i} className="text-14px text-red-600">
                          {doc}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
