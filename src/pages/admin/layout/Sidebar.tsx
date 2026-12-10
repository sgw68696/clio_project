import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { DEPARTMENTS, hasFullAccess, visibleDepartments } from '@/lib/department-actions';
import {
  LayoutDashboard,
  MessageSquare,
  MessagesSquare,
  AlertTriangle,
  Settings,
  ExternalLink,
  LogOut,
  X,
  Users,
  Phone,
  Route,
  CalendarDays,
  Building2,
} from 'lucide-react';
import type { AdminUser } from '../lib/admin-user';
import { activeDepartmentRoles } from '@/lib/staff-routes';

// "Monitoring" stays a separate group: with eight destinations, splitting
// operational tools from casework genuinely helps staff scan. The third group,
// "Content", held nothing but Settings and was removed — Settings moved to the
// footer next to Sign Out, which is where a rarely-used preference belongs.
const MAIN = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/clients', label: 'Clients', icon: Users },
  { to: '/admin/callbacks', label: 'Callbacks', icon: Phone },
  { to: '/admin/meetings', label: 'Meetings', icon: CalendarDays },
  { to: '/admin/journey', label: 'Journey Workbench', icon: Route },
  { to: '/admin/chat', label: 'Bot Chat', icon: MessageSquare },
  { to: '/admin/conversations', label: 'Conversations', icon: MessagesSquare },
];

const MONITORING = [
  { to: '/admin/escalations', label: 'Escalations', icon: AlertTriangle },
];

interface SidebarProps {
  user: AdminUser;
  open: boolean;
  onClose: () => void;
  onNavigate: () => void;
}

const Sidebar = ({ user, open, onClose, onNavigate }: SidebarProps) => {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { profile, unavailable } = usePermissions();
  // Owner, Operations Manager, and every admin before the department
  // migrations: the full menu. Department staff: their departments only.
  const showGeneral = unavailable || hasFullAccess(profile);
  const showMyCases = !showGeneral && activeDepartmentRoles(profile).includes('approver');
  const showMyMeetings = !showGeneral && activeDepartmentRoles(profile).some((role) => role === 'intake_agent' || role === 'approver');
  const departmentItems = DEPARTMENTS
    .filter((d) => visibleDepartments(profile).includes(d.key))
    .map((d) => ({ to: `/admin/departments/${d.key}`, label: d.label, icon: Building2 }));

  const handleLogout = async () => {
    await signOut();
    onNavigate();
    navigate('/admin/login', { replace: true });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
      isActive
        ? 'bg-[#00cfff] text-black'
        : 'text-gray-300 hover:bg-white/10 hover:text-white'
    }`;

  const group = (title: string, items: typeof MAIN) => (
    <div className="flex flex-col gap-1">
      <p className="px-3 pt-3 pb-1 text-14px font-black uppercase tracking-widest text-gray-500">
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
          <item.icon className="w-4 h-4 flex-shrink-0" />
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
        className={`fixed lg:sticky top-0 z-50 h-full lg:h-screen w-60 bg-gray-900 flex flex-col flex-shrink-0 transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-4 h-14 border-b border-white/10 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#00cfff] flex items-center justify-center text-black font-black">
              G
            </span>
            {/* Was "Genie Admin" over "Control Center" — two lines saying the
                same thing. */}
            <p className="text-white font-black text-sm leading-none">Genie Admin</p>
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
        <nav className="sidebar-scrollbar flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-1">
          {departmentItems.length > 0 && group('Departments', departmentItems)}
          {showMyCases && group('Casework', [{ to: '/admin/journey', label: 'My cases', icon: Route }])}
          {showMyMeetings && group('Casework', [{ to: '/admin/my-meetings', label: 'My meetings', icon: CalendarDays }])}
          {showGeneral && group('Casework', MAIN)}
          {showGeneral && group('Monitoring', MONITORING)}
        </nav>

        {/* Bottom */}
        <div className="px-3 pb-3 flex flex-col gap-1 border-t border-white/10 pt-3 flex-shrink-0">
          <NavLink
            to="/admin/settings"
            onClick={() => {
              onClose();
              onNavigate();
            }}
            className={navLinkClass}
          >
            <Settings className="w-4 h-4 flex-shrink-0" />
            Settings
          </NavLink>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold text-gray-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4 flex-shrink-0" />
            View Live Site
          </a>

          <div className="flex items-center gap-2.5 px-3 py-2.5 mt-1 rounded-lg bg-white/5">
            <span className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-white font-black text-sm flex-shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-white text-sm font-bold truncate leading-tight">{user.name}</p>
              <p className="text-14px text-gray-500 leading-tight">
                {profile?.access_level === 'owner' ? 'Owner' : profile?.access_level === 'ops_manager' ? 'Operations Manager' : 'Staff'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer whitespace-nowrap text-left"
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
