import { useState } from 'react';
import { Lock } from 'lucide-react';

/* ── Mock data ───────────────────────────────────────────────────── */
const profileData = {
  name: 'Maria Torres',
  email: 'maria.t@email.com',
  matterNumber: 'M-4421',
  service: 'Divorce – Confident',
  serviceTier: 'Concierge',
};

/* ── Component ───────────────────────────────────────────────────── */
const ClientSettings = () => {
  const [language, setLanguage] = useState<'en' | 'es'>('en');
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const handlePasswordClick = () => {
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h1 className="text-lg font-black text-gray-900">Settings</h1>
        <p className="text-xs text-gray-500">Manage your account preferences.</p>
      </div>

      {/* Toast */}
      {showToast && (
        <div className="bg-gray-900 text-white text-sm font-bold px-4 py-3 rounded-lg">
          Coming soon with Supabase auth.
        </div>
      )}

      {/* ── Profile ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-black text-gray-900">Profile</h2>
        </div>
        <div className="px-5 py-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Full Name</span>
            <input
              type="text"
              value={profileData.name}
              readOnly
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Email</span>
            <input
              type="email"
              value={profileData.email}
              readOnly
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Matter Number</span>
              <input
                type="text"
                value={profileData.matterNumber}
                readOnly
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Service Tier</span>
              <input
                type="text"
                value={profileData.serviceTier}
                readOnly
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Preferences ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-black text-gray-900">Preferences</h2>
        </div>
        <div className="px-5 py-5 flex flex-col gap-5">
          {/* Language */}
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-gray-500 mb-2">Preferred Language</p>
            <div className="flex gap-3">
              <button
                onClick={() => setLanguage('en')}
                className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-bold border transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'bg-[#00cfff]/10 border-[#00cfff]/40 text-cyan-700'
                    : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                }`}
              >
                English
              </button>
              <button
                onClick={() => setLanguage('es')}
                className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-bold border transition-colors cursor-pointer ${
                  language === 'es'
                    ? 'bg-[#00cfff]/10 border-[#00cfff]/40 text-cyan-700'
                    : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                }`}
              >
                Español
              </button>
            </div>
          </div>

          {/* Notifications */}
          <div className="flex flex-col gap-3">
            <p className="text-xs font-black uppercase tracking-wider text-gray-500">Notifications</p>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm font-semibold text-gray-700">Email Updates</span>
              <div
                onClick={() => setEmailUpdates(!emailUpdates)}
                className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative ${
                  emailUpdates ? 'bg-[#00cfff]' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    emailUpdates ? 'left-5.5 translate-x-0' : 'left-0.5'
                  }`}
                ></span>
              </div>
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm font-semibold text-gray-700">SMS Alerts</span>
              <div
                onClick={() => setSmsAlerts(!smsAlerts)}
                className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative ${
                  smsAlerts ? 'bg-[#00cfff]' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    smsAlerts ? 'left-5.5 translate-x-0' : 'left-0.5'
                  }`}
                ></span>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* ── Security ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-black text-gray-900">Security</h2>
        </div>
        <div className="px-5 py-5">
          <button
            onClick={handlePasswordClick}
            className="flex items-center gap-2 border border-gray-200 text-gray-700 text-sm font-bold px-4 py-2.5 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            Change Password
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClientSettings;
