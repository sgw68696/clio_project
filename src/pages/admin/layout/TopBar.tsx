import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import type { AdminUser } from '../lib/admin-user';

// Every admin route must appear here. This map used to omit /admin/clients,
// /admin/callbacks and /admin/journey, so those three pages silently rendered
// the `?? 'Admin'` fallback as their heading.
const TITLES: Record<string, string> = {
  '/admin/dashboard': 'Dashboard',
  '/admin/clients': 'Clients',
  '/admin/callbacks': 'Callbacks',
  '/admin/journey': 'Journey Workbench',
  '/admin/chat': 'Bot Chat',
  '/admin/conversations': 'Conversations',
  '/admin/escalations': 'Escalations',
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

  // Submit-on-enter / submit-on-click, not navigate-on-keystroke. The previous
  // version ran this in a useEffect, so the first character typed fired a
  // navigation that unmounted the input and dropped focus mid-word.
  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    navigate(`/admin/conversations?q=${encodeURIComponent(q)}`);
    setSearch('');
  };

  return (
    <header className="h-14 bg-white border-b border-gray-100 flex items-center gap-3 px-4 lg:px-5 flex-shrink-0">
      <button
        onClick={onMenuClick}
        className="lg:hidden text-gray-700 hover:text-gray-900 cursor-pointer"
        aria-label="Open sidebar"
      >
        <Menu className="w-5 h-5" />
      </button>

      <h1 className="text-lg font-black text-gray-900 flex-shrink-0">{title}</h1>

      <div className="flex-1" />

      <form onSubmit={submitSearch} className="relative hidden sm:block">
        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search conversations..."
          aria-label="Search conversations"
          className="w-64 bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-3 py-1.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
        />
      </form>

      {/* The notification bell and its permanent unread dot were removed. The
          dot was hardcoded markup, so it showed on every screen forever
          regardless of whether any notification existed, which trains staff to
          ignore the one indicator that matters. Re-add the bell once there is a
          real notifications source to drive it. */}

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
