import { useLocation } from 'react-router-dom';
import { Menu, Bell } from 'lucide-react';
import type { ClientUser } from '../lib/session';

const TITLES: Record<string, string> = {
  '/client/dashboard': 'Dashboard',
  '/client/journey': 'My Journey',
  '/client/documents': 'Documents',
  '/client/care-team': 'Care Team',
  '/client/genie': 'Ask the Genie',
  '/client/messages': 'Messages',
  '/client/callback': 'Callback Requests',
  '/client/settings': 'Settings',
};

interface TopBarProps {
  user: ClientUser;
  onMenuClick: () => void;
}

const TopBar = ({ user, onMenuClick }: TopBarProps) => {
  const location = useLocation();
  const title = TITLES[location.pathname] ?? 'Client Portal';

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

      <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
        {user.serviceTier}
      </span>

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
