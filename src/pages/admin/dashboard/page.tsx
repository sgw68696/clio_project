import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  AlertTriangle,
  Phone,
  FileText,
  ArrowRight,
  Star,
  Loader2,
  ClipboardList,
  Clock3,
  ShieldCheck,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import { STAGE_BADGE } from '@/lib/journey-status';
import { getServiceTierDisplayName, normalizeServiceTier } from '@/lib/service-tier';
import { useAdminData } from '../context/AdminDataContext';
import type { AdminClientDirectoryRow, AdminConversationRow } from '@/lib/admin-journey-actions';
import { useAuth } from '@/hooks/useAuth';
import { useOpsRoles } from '@/hooks/useOpsRoles';
import { fetchMyOpsWork, type MyWorkRole, type MyWorkRow, type MyWorkScope } from '@/lib/my-work-actions';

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

const EMPTY_CLIENT_ROWS: AdminClientDirectoryRow[] = [];
const EMPTY_CONVERSATION_ROWS: AdminConversationRow[] = [];

const OPS_ROLE_LABEL: Record<MyWorkRole, string> = {
  preparer: 'Preparer',
  qc_reviewer: 'QC Reviewer',
  approver: 'Approver',
};

function MyWorkCard() {
  const { user } = useAuth();
  const { roles, loading: rolesLoading } = useOpsRoles();
  const hasOpsRole = Boolean(user?.id && !rolesLoading && roles.length > 0);
  const isApprover = roles.includes('approver');
  const [scope, setScope] = useState<MyWorkScope>('mine');
  const [rows, setRows] = useState<MyWorkRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const effectiveScope: MyWorkScope = isApprover ? scope : 'mine';

  useEffect(() => {
    let cancelled = false;
    if (!hasOpsRole) {
      setRows([]);
      setError(null);
      setLoading(false);
      return () => { cancelled = true; };
    }
    setLoading(true);
    setError(null);
    void fetchMyOpsWork(effectiveScope)
      .then((result) => { if (!cancelled) setRows(result); })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load your operational work queue.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [effectiveScope, hasOpsRole]);

  if (!hasOpsRole) return null;

  return (
    <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b border-gray-100 px-4 py-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-base font-black text-gray-900">
            <ClipboardList className="h-4 w-4 text-[#009ab8]" /> My Work
          </h2>
          <p className="mt-0.5 text-xs text-gray-500">Cases and checklist work assigned to you.</p>
        </div>
        {isApprover && (
          <div className="flex gap-1 rounded-lg bg-gray-100 p-1" aria-label="My Work scope">
            {(['mine', 'all'] as const).map((option) => (
              <button key={option} type="button" onClick={() => setScope(option)} aria-pressed={scope === option}
                className={`rounded-md px-3 py-1.5 text-xs font-bold ${scope === option ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}>
                {option === 'mine' ? 'My cases' : 'All cases'}
              </button>
            ))}
          </div>
        )}
      </div>
      {error ? (
        <p role="alert" className="px-4 py-4 text-sm text-red-700">{error}</p>
      ) : loading ? (
        <p className="flex items-center gap-2 px-4 py-5 text-sm text-gray-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading your work…</p>
      ) : rows.length === 0 ? (
        <p className="px-4 py-5 text-sm text-gray-500">No cases are assigned to you yet.</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {rows.map((row) => (
            <li key={row.matter_id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-gray-900">{row.client_display_name || row.client_email || 'Client'}</p>
                {row.client_email && <p className="truncate text-xs text-gray-500">{row.client_email}</p>}
                <p className="mt-0.5 text-xs text-gray-500">{row.service_name || 'Service not specified'}{row.service_tier ? ` · ${getServiceTierDisplayName(normalizeServiceTier(row.service_tier)) ?? row.service_tier}` : ''}</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {row.my_roles.map((role) => <span key={role} className="rounded-full bg-cyan-50 px-2 py-0.5 text-[11px] font-bold text-cyan-800">{OPS_ROLE_LABEL[role]}</span>)}
                  {isApprover && effectiveScope === 'all' && !row.has_checklist && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">No checklist yet</span>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-gray-100 px-2.5 py-1 font-semibold text-gray-700">Open tasks: {row.open_task_count} · Mine: {row.my_open_task_count}</span>
                {row.my_overdue_count > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 font-bold text-red-700"><Clock3 className="h-3.5 w-3.5" />Overdue: {row.my_overdue_count}</span>}
                {row.qc_waiting_count > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 font-bold text-sky-700"><ShieldCheck className="h-3.5 w-3.5" />QC waiting: {row.qc_waiting_count}</span>}
                <Link to={`/admin/journey/${row.matter_id}`} className="rounded-lg bg-[#009ab8]/10 px-2.5 py-1.5 font-bold text-[#009ab8] hover:bg-[#009ab8]/20">Open case</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const AdminDashboard = () => {
  const { clients: clientData, conversations } = useAdminData();
  const clients = clientData.data?.rows ?? EMPTY_CLIENT_ROWS;
  const callbacks = (conversations.data ?? EMPTY_CONVERSATION_ROWS).filter(
    (row) => row.title === 'Callback request' && row.status === 'open'
  );
  const loading = clientData.loading || conversations.loading;
  const error = clientData.data?.error ?? conversations.error;
  const warning = clientData.data?.warning ?? null;

  const active = useMemo(() => clients.filter((c) => c.matterCount > 0), [clients]);
  const needsAttention = useMemo(
    () => clients.filter((c) => c.missingDocs.length > 0),
    [clients]
  );
  const pendingMissing = useMemo(
    () => needsAttention.reduce((sum, c) => sum + c.missingDocs.length, 0),
    [needsAttention]
  );
  const signature = useMemo(
    () => active.filter((c) => normalizeServiceTier(c.tier) === 'Signature').length,
    [active]
  );

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-6 pb-8">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0086a0]">Operations overview</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-gray-950 sm:text-3xl">Operations overview</h1>
          <p className="mt-1 text-sm text-gray-500">A clear view of active client work and items that need a response.</p>
        </div>
        <Link to="/admin/clients" className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-gray-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-gray-800 sm:self-auto">
          Browse clients <ArrowRight className="h-4 w-4" />
        </Link>
      </header>
      {error && (
        <p className="rounded-lg border border-red-100 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}
      {warning && (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          Order links are temporarily unavailable: {warning}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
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
          label="Genie VIP Clients"
          value={String(signature)}
          icon={Star}
          accent="bg-yellow-100"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-3">
        <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm 2xl:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
            <div>
              <h2 className="text-base font-black text-gray-950">Active client journeys</h2>
              <p className="mt-0.5 text-xs text-gray-500">Clients with an open matter · {active.length} total</p>
            </div>
            <Link
              to="/admin/clients"
              className="inline-flex flex-shrink-0 items-center gap-1 text-sm font-bold text-[#0086a0] transition-colors hover:text-[#006d80]"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div
            role="region"
            aria-label="Active client journeys. Scroll to see more clients."
            tabIndex={0}
            className="max-h-[380px] overflow-auto overscroll-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#009ab8]/40"
          >
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 bg-gray-50 shadow-[0_1px_0_0_#e5e7eb]">
                <tr className="border-b border-gray-100 text-left text-14px font-black uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-3">Client</th>
                  <th className="px-4 py-3">Current stage</th>
                  <th className="hidden px-4 py-3 lg:table-cell">Plan</th>
                  <th className="hidden px-4 py-3 xl:table-cell">Last activity</th>
                  <th className="px-5 py-3 text-right">Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading && (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-gray-400">
                      <Loader2 className="w-4 h-4 animate-spin inline" />
                    </td>
                  </tr>
                )}
                {!loading && active.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-gray-500">
                      No active client journeys yet.
                    </td>
                  </tr>
                )}
                {active.map((c) => {
                  const tier = normalizeServiceTier(c.tier);
                  // The derived current stage, so this table names the same
                  // stage the client sees. `stage` (furthest logged) is the
                  // fallback for rows predating the derived value.
                  const displayStage = c.currentStage ?? c.stage;
                  return (
                    <tr key={c.userId} className="transition-colors hover:bg-gray-50/80">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-xs font-black text-[#007a91]">
                            {c.name.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-gray-950">{c.name}</p>
                            <p className="truncate text-xs text-gray-500">{c.service ?? 'Service not specified'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {displayStage ? (
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${STAGE_BADGE[displayStage]}`}
                          >
                            {displayStage}
                          </span>
                        ) : (
                          <span className="text-14px text-gray-400">—</span>
                        )}
                      </td>
                      <td className="hidden px-4 py-3.5 lg:table-cell">
                        {tier ? (
                          <span className="text-14px font-black px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                            {getServiceTierDisplayName(tier)}
                          </span>
                        ) : (
                          <span className="text-14px text-gray-400">—</span>
                        )}
                      </td>
                      <td className="hidden px-4 py-3.5 text-xs text-gray-500 xl:table-cell">
                        {timeAgo(c.lastActivityAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {c.shopifyOrderId && (
                            <a
                              href={`https://admin.shopify.com/orders/${c.shopifyOrderId.replace(/^#?/, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100"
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
        </section>

        <aside className="flex flex-col gap-4">
          <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-4">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-black text-gray-950">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><Phone className="h-4 w-4" /></span>
                  Callback requests <span className="text-xs font-bold text-gray-400">{callbacks.length}</span>
                </h2>
                <p className="mt-1 pl-10 text-xs text-gray-500">Waiting for a staff response</p>
              </div>
              <Link
                to="/admin/callbacks"
                className="flex-shrink-0 text-xs font-bold text-[#0086a0] hover:text-[#006d80]"
              >
                View all
              </Link>
            </div>
            <div className="p-4">
            {loading ? (
              <p className="text-xs text-gray-400">Loading requests…</p>
            ) : callbacks.length === 0 ? (
              <p className="rounded-lg bg-gray-50 px-3 py-4 text-center text-xs text-gray-500">No open callback requests.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {callbacks.slice(0, 3).map((cb) => (
                  <div key={cb.id} className="rounded-xl border border-gray-100 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-gray-900">{cb.clientName}</p>
                      <span className="flex-shrink-0 text-[11px] text-gray-400">{timeAgo(cb.updatedAt)}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500">{cb.lastMessage ?? 'Callback requested'}</p>
                  </div>
                ))}
              </div>
            )}
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
            <div className="border-b border-gray-100 px-4 py-4">
              <h2 className="flex items-center gap-2 text-sm font-black text-gray-950">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-700"><FileText className="h-4 w-4" /></span>
                Missing information <span className="text-xs font-bold text-gray-400">{pendingMissing}</span>
              </h2>
              <p className="mt-1 pl-10 text-xs text-gray-500">Documents requested from clients</p>
            </div>
            <div className="p-4">
            {loading ? (
              <p className="text-xs text-gray-400">Loading documents…</p>
            ) : needsAttention.length === 0 ? (
              <p className="rounded-lg bg-gray-50 px-3 py-4 text-center text-xs text-gray-500">Nothing outstanding from clients.</p>
            ) : (
              <div className="flex flex-col gap-1">
                {needsAttention.slice(0, 4).map((c) => (
                  <div key={c.userId} className="flex items-start justify-between gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-gray-50">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-gray-900">{c.name}</p>
                      <p className="mt-0.5 truncate text-xs text-gray-500">{c.missingDocs.slice(0, 2).join(', ')}{c.missingDocs.length > 2 ? ` +${c.missingDocs.length - 2} more` : ''}</p>
                    </div>
                    <span className="flex-shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">{c.missingDocs.length}</span>
                  </div>
                ))}
              </div>
            )}
            </div>
          </section>
        </aside>
      </div>

      <MyWorkCard />
    </div>
  );
};

export default AdminDashboard;
