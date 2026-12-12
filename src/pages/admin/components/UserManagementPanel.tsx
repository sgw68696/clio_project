import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, RefreshCw, UserCog, UserMinus, UserPlus, UserX } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import {
  MANAGED_ROLE_LABELS,
  createManagedUser,
  listManagedStaffAccounts,
  roleFromAccount,
  setManagedUserDisabled,
  updateManagedUser,
  type ManagedRole,
  type ManagedStaffAccount,
} from '@/lib/admin-user-management';

const ROLE_OPTIONS: { value: ManagedRole; label: string }[] = [
  { value: 'operations', label: MANAGED_ROLE_LABELS.operations },
  { value: 'intake', label: MANAGED_ROLE_LABELS.intake },
  { value: 'preparation', label: MANAGED_ROLE_LABELS.preparation },
  { value: 'qc', label: MANAGED_ROLE_LABELS.qc },
  { value: 'gold_review', label: MANAGED_ROLE_LABELS.gold_review },
];

function statusLabel(a: ManagedStaffAccount) {
  if (a.access_level === 'owner') return { text: 'Active (Owner)', cls: 'bg-emerald-50 text-emerald-700' };
  return a.is_disabled
    ? { text: 'Deactivated', cls: 'bg-gray-100 text-gray-600' }
    : { text: 'Active', cls: 'bg-emerald-50 text-emerald-700' };
}

export default function UserManagementPanel() {
  const { user } = useAuth();
  const [rows, setRows] = useState<ManagedStaffAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<ManagedRole>('intake');

  const [editing, setEditing] = useState<ManagedStaffAccount | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<ManagedRole>('intake');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await listManagedStaffAccounts());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load users.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const onCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true); setError(null); setNotice(null);
    try {
      await createManagedUser({ name: name.trim(), email: email.trim(), password, role });
      setName(''); setEmail(''); setPassword(''); setRole('intake');
      setNotice('User created.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create user.');
    } finally { setSaving(false); }
  };

  const openEdit = (a: ManagedStaffAccount) => {
    const r = roleFromAccount(a);
    setEditing(a);
    setEditName(a.display_name || '');
    setEditEmail(a.email || '');
    setEditRole((r && r !== 'owner' ? r : 'intake') as ManagedRole);
    setNotice(null); setError(null);
  };

  const onSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true); setError(null); setNotice(null);
    try {
      await updateManagedUser({ user_id: editing.user_id, name: editName.trim(), email: editEmail.trim(), role: editRole });
      setEditing(null);
      setNotice('User updated.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update user.');
    } finally { setSaving(false); }
  };

  const toggleStatus = async (a: ManagedStaffAccount) => {
    const nextDisabled = !a.is_disabled;
    const label = nextDisabled ? 'deactivate' : 'reactivate';
    if (!window.confirm(`${label[0].toUpperCase() + label.slice(1)} ${a.email}?${nextDisabled ? ' They will be signed out and blocked from access.' : ''}`)) return;
    setBusyId(a.user_id); setError(null); setNotice(null);
    try {
      await setManagedUserDisabled(a.user_id, nextDisabled);
      setNotice(`User ${nextDisabled ? 'deactivated' : 'reactivated'}.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update status.');
    } finally { setBusyId(null); }
  };

  return (
    <section className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#00cfff] text-black flex-shrink-0">
            <UserCog className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-sm font-black text-gray-900">User Management</h2>
            <p className="text-xs text-gray-500">Owner only. Create department users, assign roles, edit, or deactivate access.</p>
          </div>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <form onSubmit={onCreate} className="grid gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3 sm:grid-cols-2 lg:grid-cols-5 sm:items-end">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider text-gray-500">Name</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Full name" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider text-gray-500">Email</span>
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="staff@example.com" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider text-gray-500">Temporary password</span>
          <input required type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Min 8 characters" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider text-gray-500">Department role</span>
          <select value={role} onChange={(e) => setRole(e.target.value as ManagedRole)} className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm">
            {ROLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-50">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Create user
        </button>
      </form>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}

      <div className="overflow-x-auto rounded-lg border border-gray-100">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-gray-50 text-xs font-black uppercase tracking-wider text-gray-500">
            <tr>
              <th className="px-3 py-3">Name</th>
              <th className="px-3 py-3">Email</th>
              <th className="px-3 py-3">Department role</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={5} className="px-3 py-8 text-center text-gray-500">Loading users…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={5} className="px-3 py-8 text-center text-gray-500">No staff users found.</td></tr>
            ) : rows.map((a) => {
              const r = roleFromAccount(a);
              const status = statusLabel(a);
              const isOwner = r === 'owner' || a.user_id === user?.id;
              return (
                <tr key={a.user_id}>
                  <td className="px-3 py-3 font-semibold text-gray-900">{a.display_name || '—'}</td>
                  <td className="px-3 py-3 text-gray-700">{a.email}</td>
                  <td className="px-3 py-3 text-gray-700">{r === 'owner' ? 'Owner' : r ? MANAGED_ROLE_LABELS[r] : <span className="text-amber-700">No role assigned</span>}</td>
                  <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${status.cls}`}>{status.text}</span></td>
                  <td className="px-3 py-3 text-right">
                    {r === 'owner' ? (
                      <span className="text-xs text-gray-400">Managed outside this panel</span>
                    ) : (
                      <div className="inline-flex items-center gap-2">
                        <button type="button" onClick={() => openEdit(a)} disabled={isOwner} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                          <Plus className="hidden" />Edit
                        </button>
                        <button type="button" onClick={() => void toggleStatus(a)} disabled={isOwner || busyId === a.user_id} className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold disabled:opacity-50 ${a.is_disabled ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50' : 'border-red-200 text-red-700 hover:bg-red-50'}`}>
                          {busyId === a.user_id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : a.is_disabled ? <UserPlus className="h-3.5 w-3.5" /> : <UserMinus className="h-3.5 w-3.5" />}
                          {a.is_disabled ? 'Reactivate' : 'Deactivate'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={onSaveEdit} className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <UserX className="hidden" />
              <h3 className="text-base font-black text-gray-900">Edit user</h3>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Name</span>
              <input required value={editName} onChange={(e) => setEditName(e.target.value)} className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Email</span>
              <input required type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Department role</span>
              <select value={editRole} onChange={(e) => setEditRole(e.target.value as ManagedRole)} className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm">
                {ROLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-50">{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
