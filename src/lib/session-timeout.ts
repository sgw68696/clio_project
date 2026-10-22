export const CLIENT_SESSION_TTL_MS = 2 * 60 * 60 * 1000;
export const ADMIN_SESSION_TTL_MS = 5 * 60 * 60 * 1000;
export const SESSION_CHECK_INTERVAL_MS = 30 * 1000;

// Tolerate a small amount of clock skew so a timestamp that is only marginally
// in the future (e.g. a device clock slightly ahead) is not treated as valid.
const CLOCK_SKEW_TOLERANCE_MS = 60 * 1000;

const STORAGE_KEY_PREFIX = 'clio_session_start';

interface SessionStartRecord {
  signedInAt: number;
  role: string;
}

export function getSessionTimeoutMs(role: string | null | undefined): number {
  return role === 'admin' || role === 'staff'
    ? ADMIN_SESSION_TTL_MS
    : CLIENT_SESSION_TTL_MS;
}

export function getSessionKey(userId: string): string {
  return `${STORAGE_KEY_PREFIX}:${userId}`;
}

export function recordSessionStart(
  userId: string,
  role: string | null | undefined
): void {
  const record: SessionStartRecord = {
    signedInAt: Date.now(),
    role: role || 'client',
  };
  localStorage.setItem(getSessionKey(userId), JSON.stringify(record));
}

export function getSessionStart(userId: string): SessionStartRecord | null {
  try {
    const raw = localStorage.getItem(getSessionKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SessionStartRecord>;
    if (typeof parsed.signedInAt !== 'number') return null;
    return {
      signedInAt: parsed.signedInAt,
      role: typeof parsed.role === 'string' ? parsed.role : 'client',
    };
  } catch {
    return null;
  }
}

/**
 * A stored timestamp is only trustworthy when it is a finite number and not
 * implausibly far in the future. Anything else is invalid so the caller can
 * fail closed instead of trusting a corrupt value.
 */
function isValidSignedInAt(signedInAt: number): boolean {
  if (!Number.isFinite(signedInAt)) return false;
  return signedInAt <= Date.now() + CLOCK_SKEW_TOLERANCE_MS;
}

export type SessionAgeStatus = 'valid' | 'expired' | 'invalid';

/**
 * Classify the session-age record without failing open. A missing or invalid
 * record is reported as 'invalid' — never 'valid' — so callers must not treat
 * the absence of a timestamp as proof that the session is still young.
 */
export function getSessionAgeStatus(userId: string): SessionAgeStatus {
  const start = getSessionStart(userId);
  if (!start || !isValidSignedInAt(start.signedInAt)) return 'invalid';
  return Date.now() - start.signedInAt >= getSessionTimeoutMs(start.role)
    ? 'expired'
    : 'valid';
}

/**
 * Fail closed: a session counts as expired when the stored timestamp is
 * missing, malformed, in the future, or older than the role's TTL.
 */
export function isSessionExpired(userId: string): boolean {
  return getSessionAgeStatus(userId) !== 'valid';
}

export function clearSessionStart(userId: string): void {
  localStorage.removeItem(getSessionKey(userId));
}
