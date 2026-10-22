import { useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import type { ClientUser } from '../lib/client-user';

const TITLES: Record<string, string> = {
  '/client/dashboard': 'Dashboard',
  '/client/journey': 'My Journey',
  '/client/matters': 'My Services',
  '/client/documents': 'Documents',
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
  const title =
    TITLES[location.pathname] ??
    // The service detail page is a child of /client/matters with its own id
    // in the path, so it never matches TITLES exactly.
    (location.pathname.startsWith('/client/matters/') ? 'My Services' : 'Client Portal');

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

      {/* The service-tier pill was removed from here: the sidebar identity block
          already shows it, and the dashboard had a third copy as a stat card.
          Two was redundant, three was noise. Same reasoning for the bell — it
          was a hardcoded button with a permanent unread dot and no data behind
          it, so it never once told a client anything true. */}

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
