import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search, Bell } from 'lucide-react';
import type { AdminUser } from '../lib/session';

const TITLES: Record<string, string> = {
  '/admin/dashboard': 'Dashboard',
  '/admin/chat': 'Bot Chat',
  '/admin/conversations': 'Conversations',
  '/admin/analytics': 'Analytics',
  '/admin/escalations': 'Escalations',
  '/admin/manage/kb': 'Knowledge Base',
  '/admin/settings': 'Settings',
};

interface TopBarProps {
  user: AdminUser;
  onMenuClick: () => void;
}

const TopBar = ({ user, onMenuClick }: TopBarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const title = TITLES[location.pathname] ?? 'Admin';

  useEffect(() => {
    if (search.trim()) {
      navigate(`/admin/conversations?q=${encodeURIComponent(search.trim())}`);
    }
  }, [search, navigate]);

  return (
    <header className="h-16 bg-white border-b border-gray-100 flex items-center gap-3 px-4 lg:px-6 flex-shrink-0">
      <button
        onClick={onMenuClick}
        className="lg:hidden text-gray-700 hover:text-gray-900 cursor-pointer"
        aria-label="Open sidebar"
      >
        <Menu className="w-6 h-6" />
      </button>

      <h1 className="text-lg font-black text-gray-900 flex-shrink-0">{title}</h1>

      <div className="flex-1" />

      <div className="relative hidden sm:block">
        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search conversations..."
          className="w-64 bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
        />
      </div>

      <button
        className="relative w-9 h-9 flex items-center justify-center text-gray-600 hover:text-gray-900 cursor-pointer rounded-md hover:bg-gray-50 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#00cfff] rounded-full"></span>
      </button>

      <div className="flex items-center gap-2.5 pl-2 border-l border-gray-100">
        <span className="w-8 h-8 rounded-full bg-gray-900 flex items-center justify-center text-white font-black text-xs flex-shrink-0">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="hidden md:block text-sm font-bold text-gray-700">{user.name}</span>
      </div>
    </header>
  );
};

export default TopBar;
