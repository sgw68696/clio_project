import { hasFullAccess, visibleDepartments, type StaffProfile } from './department-actions';

// Which admin pages a staff member may open, and where they land after login.
// UI routing only: the database (RLS + RPCs) enforces the same rules.

/** Legacy landing, used when the department migrations are not deployed. */
export const LEGACY_ADMIN_HOME = '/admin/dashboard';

/**
 * Where a signed-in staff member lands after login.
 * Owner → Genie Gold Review (only the Owner approves there).
 * Operations Manager → Operations.
 * Department staff → their first department.
 * No access level and no department role → the "No department access" notice.
 */
export function staffLandingPath(profile: StaffProfile | null): string {
  if (!profile) return LEGACY_ADMIN_HOME;
  if (profile.access_level === 'owner') return '/admin/departments/gold_review';
  if (profile.access_level === 'ops_manager') return '/admin/departments/operations';
  const departments = visibleDepartments(profile);
  return departments.length > 0 ? `/admin/departments/${departments[0]}` : '/admin/departments/operations';
}

function normalize(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

/**
 * Whether the person may open this admin path.
 * Owner and Operations Manager: every admin page.
 * Department staff: their own department dashboards, the case pages (the
 * database shows only cases they are assigned to), and Settings (own profile).
 * Everything else (Dashboard, Clients, Chat, Conversations, Callbacks,
 * Meetings, Journey list, Escalations, other departments) is refused.
 */
export function isAdminPathAllowed(pathname: string, profile: StaffProfile | null): boolean {
  const path = normalize(pathname);
  if (hasFullAccess(profile)) return path !== '/admin';
  if (path === '/admin/settings') return true;

  const departments = visibleDepartments(profile);
  const dept = /^\/admin\/departments\/([a-z_]+)$/.exec(path);
  if (dept) {
    // An unmapped person may open one page: the "No department access" notice.
    if (departments.length === 0) return dept[1] === 'operations';
    return (departments as string[]).includes(dept[1]);
  }
  if (/^\/admin\/journey\/[^/]+$/.test(path)) return departments.length > 0;
  return false;
}
