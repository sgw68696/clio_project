import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquare,
  MessagesSquare,
  BarChart3,
  AlertTriangle,
  BookOpen,
  Settings,
  ExternalLink,
  LogOut,
  X,
  Users,
  Phone,
} from 'lucide-react';
import { clearSession, type AdminUser } from '../lib/session';

const MAIN = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/clients', label: 'Journey Tracking', icon: Users },
  { to: '/admin/callbacks', label: 'Callbacks', icon: Phone },
  { to: '/admin/chat', label: 'Bot Chat', icon: MessageSquare },
  { to: '/admin/conversations', label: 'Conversations', icon: MessagesSquare },
];

const MONITORING = [
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/escalations', label: 'Escalations', icon: AlertTriangle },
];

const CONTENT = [
  { to: '/admin/manage/kb', label: 'Knowledge Base', icon: BookOpen },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  user: AdminUser;
  open: boolean;
  onClose: () => void;
  onNavigate: () => void;
}

const Sidebar = ({ user, open, onClose, onNavigate }: SidebarProps) => {
  const handleLogout = () => {
    clearSession();
    onNavigate();
    window.location.href = '/admin/login';
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
      isActive
        ? 'bg-[#00cfff] text-black'
        : 'text-gray-300 hover:bg-white/10 hover:text-white'
    }`;

  const group = (title: string, items: typeof MAIN) => (
    <div className="flex flex-col gap-1">
      <p className="px-3 pt-4 pb-1 text-[11px] font-black uppercase tracking-widest text-gray-500">
        {title}
      </p>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={() => {
            onClose();
            onNavigate();
          }}
          className={navLinkClass}
        >
          <item.icon className="w-[18px] h-[18px] flex-shrink-0" />
          {item.label}
        </NavLink>
      ))}
    </div>
  );

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 z-50 h-full lg:h-screen w-64 bg-gray-900 flex flex-col flex-shrink-0 transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-white/10 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#00cfff] flex items-center justify-center text-black font-black text-lg">
              G
            </span>
            <div>
              <p className="text-white font-black text-sm leading-none">Genie Admin</p>
              <p className="text-gray-500 text-[11px] leading-tight mt-0.5">Control Center</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-gray-400 hover:text-white cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-2">
          {group('Main', MAIN)}
          {group('Monitoring', MONITORING)}
          {group('Content', CONTENT)}
        </nav>

        {/* Bottom */}
        <div className="px-3 pb-4 flex flex-col gap-1 border-t border-white/10 pt-3 flex-shrink-0">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-[18px] h-[18px] flex-shrink-0" />
            View Live Site
          </a>

          <div className="flex items-center gap-3 px-3 py-3 mt-1 rounded-lg bg-white/5">
            <span className="w-9 h-9 rounded-full bg-gray-700 flex items-center justify-center text-white font-black text-sm flex-shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-white text-sm font-bold truncate leading-tight">{user.name}</p>
              <p className="text-gray-500 text-[11px] leading-tight">
                {user.role === 'admin' ? 'Administrator' : 'Staff'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer whitespace-nowrap text-left"
          >
            <LogOut className="w-[18px] h-[18px] flex-shrink-0" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
