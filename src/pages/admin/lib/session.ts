export interface AdminUser {
  name: string;
  email: string;
  role: 'admin' | 'staff';
}

const KEY = 'genie_admin_session';

export function getSession(): AdminUser | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminUser;
    if (!parsed || !parsed.email || !parsed.name) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setSession(user: AdminUser): void {
  localStorage.setItem(KEY, JSON.stringify(user));
}

export function clearSession(): void {
  localStorage.removeItem(KEY);
}
