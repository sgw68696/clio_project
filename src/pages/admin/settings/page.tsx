import { useState } from 'react';
import { User, Bell, Bot, Save } from 'lucide-react';

const AdminSettings = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <ProfileCard />
      <div className="lg:col-span-2 flex flex-col gap-4">
        <NotificationsCard />
        <BotCard />
      </div>
    </div>
  );
};

const SaveBar = () => (
  <button className="flex items-center gap-2 bg-gray-900 text-white text-sm font-black px-4 py-2.5 rounded-lg hover:bg-gray-800 cursor-pointer transition-colors self-start">
    <Save className="w-4 h-4" /> Save Changes
  </button>
);

const ProfileCard = () => {
  const [name, setName] = useState('Admin');
  const [email, setEmail] = useState('admin@thelegaldocumentgenie.com');
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm flex flex-col gap-4">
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
      <SaveBar />
    </div>
  );
};

const NotificationsCard = () => {
  const [toggles, setToggles] = useState({ escalations: true, daily: false, weekly: true });
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#00cfff] text-black flex-shrink-0">
          <Bell className="w-4 h-4" />
        </span>
        <h2 className="text-sm font-black text-gray-900">Notifications</h2>
      </div>
      {(Object.keys(toggles) as (keyof typeof toggles)[]).map((k) => (
        <label key={k} className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-sm text-gray-700 font-medium capitalize">{k} alerts</span>
          <button
            onClick={() => setToggles((t) => ({ ...t, [k]: !t[k] }))}
            aria-pressed={toggles[k]}
            className={`w-11 h-6 rounded-full transition-colors flex items-center px-0.5 cursor-pointer ${
              toggles[k] ? 'bg-[#00cfff]' : 'bg-gray-300'
            }`}
          >
            <span className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${toggles[k] ? 'translate-x-5' : ''}`} />
          </button>
        </label>
      ))}
      <SaveBar />
    </div>
  );
};

const BotCard = () => (
  <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm flex flex-col gap-4">
    <div className="flex items-center gap-2.5">
      <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#00cfff] text-black flex-shrink-0">
        <Bot className="w-4 h-4" />
      </span>
      <h2 className="text-sm font-black text-gray-900">Bot Behaviour</h2>
    </div>
    <p className="text-xs text-gray-400">
      Default persona and safety rules are applied to every conversation. Behaviour preview and language
      defaults are configured here (updates coming soon).
    </p>
    <div className="flex flex-wrap gap-2">
      {['Grounding only on KB', 'No legal advice', 'Bilingual replies', 'Rate limited 20/10min'].map((b) => (
        <span key={b} className="px-2.5 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded-full">{b}</span>
      ))}
    </div>
    <SaveBar />
  </div>
);

export default AdminSettings;
