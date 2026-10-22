import type { User } from '@supabase/supabase-js';

export interface AdminUser {
  name: string;
  email: string;
  role: 'admin' | 'staff';
}

function titleCase(s: string) {
  return s.replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function isAdminUser(user: User | null): boolean {
  const role = user?.app_metadata?.role;
  return role === 'admin' || role === 'staff';
}

export function authUserToAdminUser(user: User): AdminUser {
  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  return {
    name:
      typeof meta.name === 'string' && meta.name
        ? meta.name
        : titleCase(user.email?.split('@')[0] || 'Admin'),
    email: user.email || '',
    role: user.app_metadata?.role === 'staff' ? 'staff' : 'admin',
  };
}