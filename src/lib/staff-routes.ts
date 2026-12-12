import { hasFullAccess, visibleDepartments, type DeptRole, type StaffProfile } from './department-actions';

// Which admin pages a staff member may open, and where they land after login.
// UI routing only: the database (RLS + RPCs) enforces the same rules.

/** Legacy landing, used when the department migrations are not deployed. */
export const LEGACY_ADMIN_HOME = '/admin/dashboard';

/** Active department roles require a verified staff MFA session. */
export function activeDepartmentRoles(profile: StaffProfile | null): DeptRole[] {
  return profile?.mfa_verified && !profile.is_disabled ? profile.ops_roles : [];
}

/**
 * Where a signed-in staff member lands after login.
 * Owner / Operations Manager keep full oversight landings.
 * Department staff → their first department dashboard.
 * No active role → the "No department access" notice.
 */
/**
 * Where a signed-in staff member lands after login.
 * Owner / Operations Manager keep full oversight landings.
 * Department staff → their first department dashboard.
 * No active role → the "No department access" notice.
 */
export function staffLandingPath(profile: StaffProfile | null): string {
  if (!profile) return LEGACY_ADMIN_HOME;
  if (profile.access_level === 'owner') return '/admin/departments/gold_review';
  if (profile.access_level === 'ops_manager') return '/admin/departments/operations';
  const departments = visibleDepartments(profile);
  if (departments.length > 0) return `/admin/departments/${departments[0]}`;
  return '/admin/departments/operations';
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
 * global Meetings, Journey list for non-approvers, Escalations, other departments) is refused.
 */
export function isAdminPathAllowed(pathname: string, profile: StaffProfile | null): boolean {
  const path = normalize(pathname);
  if (hasFullAccess(profile)) return path !== '/admin';
  if (path === '/admin/settings') return true;

  const departments = visibleDepartments(profile);
  const roles = activeDepartmentRoles(profile);
  if (path === '/admin/my-meetings') return roles.includes('intake_agent') || roles.includes('approver');
  const dept = /^\/admin\/departments\/([a-z_]+)$/.exec(path);
  if (dept) {
    // An unmapped person may open one page: the "No department access" notice.
    if (departments.length === 0) return roles.length === 0 && dept[1] === 'operations';
    return (departments as string[]).includes(dept[1]);
  }
  if (path === '/admin/journey') return roles.includes('approver');
  if (/^\/admin\/journey\/[^/]+$/.test(path)) return roles.length > 0;
  return false;
}
