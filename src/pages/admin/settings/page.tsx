import { useState } from 'react';
import { User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { authUserToAdminUser } from '../lib/admin-user';

const AdminSettings = () => {
  return (
    <div className="max-w-md">
      <ProfileCard />
    </div>
  );
};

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
