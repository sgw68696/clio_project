import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useClientJourney } from '@/hooks/useClientJourney';
import { getServiceTierDisplayName } from '@/lib/service-tier';
import NotificationPreferences from '@/components/notifications/NotificationPreferences';

/* ── Component ───────────────────────────────────────────────────── */
const ClientSettings = () => {
  const navigate = useNavigate();
  const { updatePassword, signOut } = useAuth();
  const { initialLoading, profile, activeMatter } = useClientJourney();

  const [pw, setPw] = useState({ visible: false, password: '', confirm: '', busy: false, error: '', success: false });

  const displayName =
    profile?.display_name || [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || '—';

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.password.length < 8) {
      setPw((p) => ({ ...p, error: 'Password must be at least 8 characters.' }));
      return;
    }
    if (pw.password !== pw.confirm) {
      setPw((p) => ({ ...p, error: 'Passwords do not match.' }));
      return;
    }
    setPw((p) => ({ ...p, busy: true, error: '' }));
    const { error } = await updatePassword(pw.password);
    if (error) {
      setPw((p) => ({ ...p, busy: false, error }));
      return;
    }
    setPw((p) => ({ ...p, busy: false, success: true }));
    await signOut();
    navigate('/client/login');
  };

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-sm text-gray-500">Loading your settings...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 max-w-2xl">
      <div>
        <h1 className="text-lg font-black text-gray-900">Settings</h1>
        <p className="text-xs text-gray-500">Manage your account.</p>
      </div>

      {/* ── Profile ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="text-sm font-black text-gray-900">Profile</h2>
        </div>
        <div className="px-5 py-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Full Name</span>
            <input
              type="text"
              value={displayName}
              readOnly
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Email</span>
            <input
              type="email"
              value={profile?.email ?? '—'}
              readOnly
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Phone</span>
            <input
              type="tel"
              value={profile?.phone ?? '—'}
              readOnly
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>
          {/* Matter Number was here and was removed with its column: it is a
              Clio-side identifier the client never had a use for, and it was
              read straight from a `matters` column that no longer exists. */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Service Tier</span>
            <input
              type="text"
              value={getServiceTierDisplayName(activeMatter?.service_tier) ?? '—'}
              readOnly
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>
        </div>
      </div>

      <NotificationPreferences />

      {/* ── Security ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="text-sm font-black text-gray-900">Security</h2>
        </div>
        <div className="px-5 py-5">
          {pw.success && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-bold px-4 py-3 rounded-lg">
              Password updated. Signing you out to re-authenticate...
            </div>
          )}
          {!pw.visible ? (
            <button
              onClick={() => setPw((p) => ({ ...p, visible: true }))}
              className="flex items-center gap-2 border border-gray-200 text-gray-700 text-sm font-bold px-4 py-2.5 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Change Password
            </button>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-black uppercase tracking-wider text-gray-500">New Password</span>
                <input
                  type="password"
                  value={pw.password}
                  onChange={(e) => setPw((p) => ({ ...p, password: e.target.value, error: '' }))}
                  placeholder="At least 8 characters"
                  minLength={8}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-black uppercase tracking-wider text-gray-500">Confirm New Password</span>
                <input
                  type="password"
                  value={pw.confirm}
                  onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value, error: '' }))}
                  placeholder="Repeat new password"
                  minLength={8}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
                />
              </div>
              {pw.error && (
                <p className="text-xs font-bold text-red-600">{pw.error}</p>
              )}
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={pw.busy}
                  className="flex-1 bg-[#00cfff] text-black text-sm font-black px-4 py-2.5 rounded-lg cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-50"
                >
                  {pw.busy ? 'Saving...' : 'Update Password'}
                </button>
                <button
                  type="button"
                  onClick={() => setPw((p) => ({ ...p, visible: false, error: '' }))}
                  className="px-4 py-2.5 border border-gray-200 text-gray-700 text-sm font-bold rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClientSettings;