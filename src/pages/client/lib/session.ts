/** Mirrors `client-user.ts`; `matterNumber`/`assignedTo` are gone. */
import type { ServiceTier } from './client-user';

export interface ClientUser {
  name: string;
  email: string;
  service: string;
  serviceTier: ServiceTier | null;
}

const KEY = 'genie_client_session';

export function getClientSession(): ClientUser | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ClientUser;
    if (!parsed || !parsed.email || !parsed.name) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setClientSession(user: ClientUser): void {
  localStorage.setItem(KEY, JSON.stringify(user));
}

export function clearClientSession(): void {
  localStorage.removeItem(KEY);
}
