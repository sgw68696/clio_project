import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, NavLink, useParams } from 'react-router-dom';
import { BadgeCheck, CheckCircle2, ClipboardCheck, FilePen, Inbox, Loader2, Lock, RefreshCw, Send, type LucideIcon } from 'lucide-react';
import { usePermissions } from '@/hooks/usePermissions';
import {
  DEPARTMENTS,
  OPS_STATE_LABELS,
  fetchDepartmentQueue,
  visibleDepartments,
  type Department,
  type QueueRow,
} from '@/lib/department-actions';
import StatCard from '../components/StatCard';

/**
 * Department dashboards: Operations, Intake, Preparation, QC, Genie Gold Review.
 *
 * Rows come from department_queue(), which decides what each person may see:
 * the Owner and Operations Manager see every department-workflow case; other
 * staff see their own assigned cases, plus unassigned cases in their
 * department as a reference only (no client name, no link).
 */

const STATE_ORDER = ['intake', 'preparation', 'qc', 'gold_review', 'released', 'completed'] as const;
const STATE_ICON: Record<(typeof STATE_ORDER)[number], LucideIcon> = {
  intake: Inbox, preparation: FilePen, qc: ClipboardCheck, gold_review: BadgeCheck, released: Send, completed: CheckCircle2,
};

function since(value: string | null): string {
  if (!value) return '—';
  const hours = Math.floor((Date.now() - new Date(value).getTime()) / 3_600_000);
  if (Number.isNaN(hours)) return '—';
  if (hours < 1) return 'under 1 hr';
  if (hours < 24) return `${hours} hr`;
  return `${Math.floor(hours / 24)} d`;
}

function progressLabel(row: QueueRow, department: Department): string {
  if (row.required_docs === 0) return 'No required documents yet';
  if (department === 'gold_review') return `${row.docs_approved}/${row.required_docs} approved`;
  if (department === 'qc') return `${row.docs_qc_passed}/${row.required_docs} QC passed`;
  return `${row.docs_ready}/${row.required_docs} ready for QC`;
}

export default function DepartmentDashboard() {
  const { department: param } = useParams<{ department: string }>();
  const { profile, loading: permsLoading, error: permsError } = usePermissions();
  const [rows, setRows] = useState<QueueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);

  const allowed = useMemo(() => visibleDepartments(profile), [profile]);
  const department = DEPARTMENTS.find((d) => d.key === param);

  const load = useCallback(async () => {
    if (!department || !allowed.includes(department.key)) return;
    setLoading(true);
    try {
      setRows(await fetchDepartmentQueue(department.key));
      setError(null);
    } catch (err) {
      setRows([]);
      setError(err instanceof Error ? err.message : 'Could not load this queue.');
    } finally {
      setLoading(false);
    }
  }, [department, allowed]);

  useEffect(() => {
    void load();
  }, [load]);

  if (permsLoading) {
    return <div className="flex items-center gap-2 py-16 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading permissions…</div>;
  }
  if (!department) return <Navigate to="/admin/departments/operations" replace />;
  if (!allowed.includes(department.key)) {
    if (allowed.length > 0 && allowed[0] !== department.key) {
      return <Navigate to={`/admin/departments/${allowed[0]}`} replace />;
    }
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <Lock className="mx-auto h-8 w-8 text-gray-400" />
        <h1 className="mt-3 text-base font-black text-gray-900">No department access</h1>
        <p className="mt-2 text-sm text-gray-500">
          {permsError
            ?? (profile && !profile.mfa_verified
              ? 'Staff data needs two-factor verification. Sign in again with your authenticator code, or on dev/staging turn the database switch off (supabase/manual/20261208140000_staff_mfa_switch.sql).'
              : 'Your account has not been given a department role yet. Ask the Owner or the Operations Manager.')}
        </p>
      </div>
    );
  }

  const visibleRows = onlyMine ? rows.filter((row) => row.is_mine) : rows;
  const countBy = (state: string) => rows.filter((row) => row.ops_state === state).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-lg font-black text-gray-900">{department.label}</h1>
          <p className="text-xs text-gray-500">
            Department-workflow cases only. Legacy cases stay in the{' '}
            <Link to="/admin/journey" className="font-semibold text-[#007f9a] underline">Journey Workbench</Link>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-gray-600">
            <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
            Only my cases
          </label>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {allowed.length > 1 && (
        <nav className="flex flex-wrap gap-1.5" aria-label="Departments">
          {DEPARTMENTS.filter((d) => allowed.includes(d.key)).map((d) => (
            <NavLink
              key={d.key}
              to={`/admin/departments/${d.key}`}
              className={({ isActive }) => `rounded-full px-3 py-1 text-xs font-bold ${isActive ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}
            >
              {d.label}
            </NavLink>
          ))}
        </nav>
      )}

      {department.key === 'operations' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {STATE_ORDER.map((state) => (
            <StatCard key={state} label={OPS_STATE_LABELS[state]} value={String(countBy(state))} icon={STATE_ICON[state]} />
          ))}
        </div>
      )}

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-gray-50 text-xs font-black uppercase tracking-wider text-gray-500">
            <tr>
              <th className="px-3 py-3">Case</th>
              <th className="px-3 py-3">Client</th>
              <th className="px-3 py-3">Package</th>
              {department.key === 'operations' && <th className="px-3 py-3">Stage</th>}
              <th className="px-3 py-3">In stage</th>
              <th className="px-3 py-3">Team</th>
              <th className="px-3 py-3">Documents</th>
              <th className="px-3 py-3 text-right">Open</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-gray-500">Loading queue…</td></tr>
            ) : visibleRows.length === 0 ? (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-gray-500">No cases in this queue.</td></tr>
            ) : visibleRows.map((row) => (
              <tr key={row.matter_id} className={row.is_mine ? 'bg-cyan-50/40' : undefined}>
                <td className="px-3 py-3 font-mono text-xs text-gray-700">
                  {row.case_ref}
                  {row.is_mine && <span className="ml-2 rounded-full bg-[#00cfff] px-2 py-0.5 font-sans text-[11px] font-bold text-black">Mine</span>}
                </td>
                <td className="px-3 py-3 text-gray-900">
                  {row.client_label ?? <span className="text-xs text-gray-400">Unassigned — hidden</span>}
                </td>
                <td className="px-3 py-3 text-gray-700">{row.service_name ?? '—'}</td>
                {department.key === 'operations' && <td className="px-3 py-3 text-gray-700">{OPS_STATE_LABELS[row.ops_state]}</td>}
                <td className="px-3 py-3 text-gray-700">{since(row.state_since)}</td>
                <td className="px-3 py-3 text-xs text-gray-600">
                  <span className="block">Intake: {row.intake_agent_name ?? '—'}</span>
                  <span className="block">Prep: {row.preparer_name ?? '—'}</span>
                  <span className="block">QC: {row.qc_reviewer_name ?? '—'}</span>
                </td>
                <td className="px-3 py-3 text-xs text-gray-700">{progressLabel(row, department.key)}</td>
                <td className="px-3 py-3 text-right">
                  {row.can_open ? (
                    <Link to={`/admin/journey/${row.matter_id}`} className="rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-gray-800">Open</Link>
                  ) : (
                    <span className="text-xs text-gray-400">Not assigned</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
