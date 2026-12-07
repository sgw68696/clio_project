import type { User } from '@supabase/supabase-js';
import { normalizeServiceTier, type ServiceTier } from '@/lib/service-tier';

export { normalizeServiceTier, type ServiceTier } from '@/lib/service-tier';

/**
 * A reduced view of the auth session for the client shell.
 *
 * `matterNumber` and `assignedTo` were removed: both were read from
 * `user_metadata`, where nothing ever wrote them, and both sourced from
 * `matters` columns that no longer exist. Nothing renders from them.
 */
export interface ClientUser {
  name: string;
  email: string;
  service: string;
  serviceTier: ServiceTier | null;
}

const TITLE_CASE = (s: string) =>
  s.replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function authUserToClientUser(user: User): ClientUser {
  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  return {
    name:
      typeof meta.name === 'string' && meta.name
        ? meta.name
        : TITLE_CASE(user.email?.split('@')[0] || 'Client'),
    email: user.email || '',
    service: typeof meta.service === 'string' ? meta.service : '',
    serviceTier: normalizeServiceTier(meta.service_tier),
  };
}

/**
 * The display name is authored by staff on the `clients` row, not by the user
 * at signup — nothing ever writes `user_metadata.name`. So the portal shell
 * reads the real name from `clients.display_name`, falling back to
 * `first_name` + `last_name`, and only then to the auth-derived name.
 */
export function resolveClientName(
  profile: {
    display_name: string | null;
    first_name: string | null;
    last_name: string | null;
  } | null,
  fallback: string,
): string {
  if (!profile) return fallback;
  const fromProfile =
    profile.display_name?.trim() ||
    [profile.first_name, profile.last_name]
      .filter((part) => !!part && !!part.trim())
      .join(' ')
      .trim();
  return fromProfile || fallback;
}