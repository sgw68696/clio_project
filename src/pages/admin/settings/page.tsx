import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, ShieldCheck, User, UserMinus } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { authUserToAdminUser } from '../lib/admin-user';
import { usePermissions } from '@/hooks/usePermissions';
import { hasFullAccess, setOpsManagerAccess } from '@/lib/department-actions';

type OpsRole = 'intake_agent' | 'preparer' | 'qc_reviewer' | 'approver';

interface OpsRoleAssignment {
  id: string;
  user_id: string;
  email: string;
  display_name: string;
  role: OpsRole;
  is_active: boolean;
  created_at: string;
}

const ROLE_LABELS: Record<OpsRole, string> = {
  intake_agent: 'Intake Agent',
  preparer: 'Preparer',
  qc_reviewer: 'QC reviewer',
  approver: 'Case Manager',
};

const AdminSettings = () => {
  const { profile, unavailable } = usePermissions();
  // Department staff manage only their own profile; role management is for
  // the Owner and Operations Manager (and every admin before the migrations).
  const canManageStaff = unavailable || hasFullAccess(profile);
  return (
    <div className="max-w-4xl flex flex-col gap-4">
      <ProfileCard />
      <OpsManagerCard />
      {canManageStaff && <StaffRolesCard />}
    </div>
  );
};

function errorMessage(error: { code?: string; message?: string } | null, fallback: string) {
  const message = error?.message ?? '';
  if (message.toLowerCase().includes('user not found')) {
    return 'No account was found for that email. Check the address and try again.';
  }
  if (message.toLowerCase().includes('not an admin')) {
    return 'This account is not an admin staff account. Operational roles can only be assigned to an existing admin account.';
  }
  if (error?.code === '42501' && message) return message;
  if (error?.code === '42501' || message.toLowerCase().includes('admin access')) {
    return 'Only the Owner or the Operations Manager (with verified MFA) can manage staff roles.';
  }
  return message || fallback;
}

function StaffRolesCard() {
  const [rows, setRows] = useState<OpsRoleAssignment[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<OpsRole>('preparer');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadRows = useCallback(async () => {
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from('staff_ops_roles')
      .select('id,user_id,email,display_name,role,is_active,created_at')
      .order('created_at', { ascending: false });

    if (queryError) {
      setError(errorMessage(queryError, 'Could not load staff roles.'));
      setRows([]);
    } else {
      setError(null);
      setRows((data ?? []) as OpsRoleAssignment[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const addRole = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    const { error: rpcError } = await supabase.rpc('admin_assign_ops_role', {
      p_email: email.trim(),
      p_role: role,
    });
    setSaving(false);

    if (rpcError) {
      setError(errorMessage(rpcError, 'Could not assign this operational role.'));
      return;
    }

    setEmail('');
    setNotice(`${ROLE_LABELS[role]} role assigned.`);
    await loadRows();
  };

  const deactivate = async (assignment: OpsRoleAssignment) => {
    const confirmed = window.confirm(
      `Deactivate ${ROLE_LABELS[assignment.role]} for ${assignment.email}?`,
    );
    if (!confirmed) return;

    setBusyId(assignment.id);
    setError(null);
    setNotice(null);
    const { error: rpcError } = await supabase.rpc('admin_deactivate_ops_role', {
      p_user_id: assignment.user_id,
      p_role: assignment.role,
    });
    setBusyId(null);

    if (rpcError) {
      setError(errorMessage(rpcError, 'Could not deactivate this operational role.'));
      return;
    }

    setNotice(`${ROLE_LABELS[assignment.role]} role deactivated for ${assignment.email}.`);
    await loadRows();
  };

  return (
    <section className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#00cfff] text-black flex-shrink-0">
          <ShieldCheck className="w-4 h-4" />
        </span>
        <div>
          <h2 className="text-sm font-black text-gray-900">Staff Roles</h2>
          <p className="text-xs text-gray-500">Department roles for existing admin accounts. A role alone shows no cases: staff see only cases they are assigned to. Only the Owner can grant Case Manager.</p>
        </div>
      </div>

      <form onSubmit={addRole} className="grid gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3 sm:grid-cols-[minmax(0,1fr)_180px_auto] sm:items-end">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider text-gray-500">Staff email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="staff@example.com"
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-[#00cfff]"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider text-gray-500">Operational role</span>
          <select
            value={role}
            onChange={(event) => setRole(event.target.value as OpsRole)}
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-[#00cfff]"
          >
            {Object.entries(ROLE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={saving || !email.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add role
        </button>
      </form>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}

      <div className="overflow-x-auto rounded-lg border border-gray-100">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-gray-50 text-xs font-black uppercase tracking-wider text-gray-500">
            <tr>
              <th className="px-3 py-3">Email</th>
              <th className="px-3 py-3">Role</th>
              <th className="px-3 py-3">Active</th>
              <th className="px-3 py-3">Assigned date</th>
              <th className="px-3 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={5} className="px-3 py-8 text-center text-gray-500">Loading staff roles…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={5} className="px-3 py-8 text-center text-gray-500">No operational roles assigned yet.</td></tr>
            ) : rows.map((assignment) => (
              <tr key={assignment.id}>
                <td className="px-3 py-3">
                  <span className="block font-semibold text-gray-900">{assignment.email}</span>
                  <span className="block text-xs text-gray-500">{assignment.display_name}</span>
                </td>
                <td className="px-3 py-3 text-gray-700">{ROLE_LABELS[assignment.role] ?? assignment.role}</td>
                <td className="px-3 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${assignment.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                    {assignment.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-3 py-3 text-gray-600">
                  {new Date(assignment.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </td>
                <td className="px-3 py-3 text-right">
                  {assignment.is_active && (
                    <button
                      type="button"
                      onClick={() => void deactivate(assignment)}
                      disabled={busyId === assignment.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {busyId === assignment.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserMinus className="h-3.5 w-3.5" />}
                      Deactivate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Owner only: grant or remove the Operations Manager access level. */
function OpsManagerCard() {
  const { isOwner } = usePermissions();
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  if (!isOwner) return null;

  const submit = async (active: boolean) => {
    if (!email.trim()) return;
    if (!window.confirm(`${active ? 'Grant' : 'Remove'} Operations Manager access for ${email.trim()}?`)) return;
    setSaving(true);
    setMessage(null);
    try {
      await setOpsManagerAccess(email, active);
      setMessage({ ok: true, text: `Operations Manager access ${active ? 'granted' : 'removed'}.` });
      setEmail('');
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'Could not change access.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex flex-col gap-3">
      <div>
        <h2 className="text-sm font-black text-gray-900">Operations Manager access (Owner only)</h2>
        <p className="text-xs text-gray-500">Sees every case and manages assignments and checklists. Cannot give final approval or release documents.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="staff@example.com"
          className="flex-1 min-w-[220px] bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#00cfff]" />
        <button type="button" disabled={saving || !email.trim()} onClick={() => void submit(true)}
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-50">Grant</button>
        <button type="button" disabled={saving || !email.trim()} onClick={() => void submit(false)}
          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">Remove</button>
      </div>
      {message && <p role={message.ok ? 'status' : 'alert'} className={`rounded-lg border px-3 py-2 text-sm ${message.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>{message.text}</p>}
    </section>
  );
}

const ProfileCard = () => {
  const { user } = useAuth();
  const [name, setName] = useState('Admin');
  const [email, setEmail] = useState(() =>
    user ? authUserToAdminUser(user).email : ''
  );
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#00cfff] text-black flex-shrink-0">
          <User className="w-4 h-4" />
        </span>
        <h2 className="text-sm font-black text-gray-900">Profile</h2>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-black uppercase tracking-wider text-gray-500">Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-[#00cfff]" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-black uppercase tracking-wider text-gray-500">Email</span>
        <input value={email} onChange={(e) => setEmail(e.target.value)} className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-[#00cfff]" />
      </label>
      <h2 className="text-xs font-black uppercase tracking-wider text-gray-500">Role</h2>
      <span className="px-2.5 py-1 bg-[#00cfff]/15 text-[#009ab8] text-xs font-black rounded-full self-start">Administrator</span>
    </div>
  );
};

export default AdminSettings;
