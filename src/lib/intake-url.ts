/**
 * One validator for `matters.intake_url` — the intake or meeting link that
 * staff paste in the workbench and the client opens from the portal.
 *
 * It exists because that value is rendered as a trusted call to action. Without
 * validation, anything pasted into a plain text input (a `javascript:` URL, an
 * attacker-controlled host, a 20kB payload) is stored in the database and then
 * shown to the client as an intake or meeting link. The staff input is the only
 * place it enters, but a staff session is a session, and one careless paste is
 * all it takes.
 *
 * Three rules, applied in order:
 *   1. trim, and reject anything over MAX_LENGTH characters
 *   2. parse with the URL constructor (throws on anything malformed)
 *   3. protocol must be exactly `https:`, and the hostname must be in the
 *      allowlist (exact match)
 *
 * The allowlist comes from one place: `VITE_CLIO_DRAFT_HOSTS`, a comma-separated
 * build-time variable. Matching is exact — a configured host does not implicitly
 * allow its subdomains. When the variable is unset the validator degrades to
 * https-only rather than accepting everything or rejecting everything, and says
 * so once at startup so a misconfigured build is visible rather than silent.
 */

const MAX_LENGTH = 2048;

/** Build-time allowlist of hosts permitted for intake and meeting links. */
const CONFIGURED_HOSTS = (import.meta.env.VITE_CLIO_DRAFT_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim().toLowerCase())
  .filter(Boolean);

const allowlistIsEmpty = CONFIGURED_HOSTS.length === 0;

if (allowlistIsEmpty) {
  // TODO(config): set VITE_CLIO_DRAFT_HOSTS in every deployment (comma-separated,
  // e.g. "app.clio.com,calendly.com"). Until then links are accepted on
  // https:// alone, so any https host can be stored as an intake or meeting link.
  // This is intentional and loud rather than silent, because the build is
  // insecure in that state and the console is where a misconfigured deploy gets
  // noticed. It is not gated on DEV: a production bundle is exactly the case
  // that needs saying.
  console.warn(
    '[intake-url] VITE_CLIO_DRAFT_HOSTS is not set. Intake and meeting links are ' +
      'accepted on https:// with no host allowlist. Set it before production.'
  );
}

/** Why a link was rejected, or null when it is acceptable. */
export type IntakeUrlRejection = 'empty' | 'too-long' | 'malformed' | 'not-https' | 'host-not-allowed';

export interface IntakeUrlResult {
  ok: boolean;
  /** The trimmed, normalised URL. Only set when `ok` is true. */
  value: string;
  reason?: IntakeUrlRejection;
  /** A message safe to show a staff member in the workbench. */
  message?: string;
}

const fail = (reason: IntakeUrlRejection, message: string): IntakeUrlResult => ({
  ok: false,
  value: '',
  reason,
  message,
});

/**
 * Validate an intake or meeting link.
 *
 * Returns a result object rather than throwing, because there are three call
 * sites with three different reactions: the workbench shows the message, the
 * RPC-adjacent code path short-circuits a stage record, and the client
 * dashboard silently renders nothing.
 */
export function validateIntakeUrl(input: string | null | undefined): IntakeUrlResult {
  const raw = (input ?? '').trim();

  if (!raw) {
    return fail('empty', 'Paste the intake or meeting link first.');
  }

  if (raw.length > MAX_LENGTH) {
    return fail('too-long', `That link is ${raw.length} characters. The limit is ${MAX_LENGTH}.`);
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return fail('malformed', 'That is not a valid URL. Paste the full link, starting with https://.');
  }

  if (parsed.protocol !== 'https:') {
    return fail('not-https', 'Intake and meeting links must use https://.');
  }

  if (allowlistIsEmpty) {
    // https-only floor. Deliberately still returns ok so a misconfigured build
    // degrades instead of breaking the workbench entirely.
    return { ok: true, value: raw };
  }

  const host = parsed.hostname.toLowerCase();
  // Exact match only, deliberately. Subdomain matching (`host.endsWith('.' + h)`)
  // would silently widen the allowlist to every subdomain of whatever is
  // configured, and the hosts this guard exists to police are tenant
  // subdomains themselves (app.clio.com, forms.clio.com). If a deployment
  // needs several hosts, it lists several hosts in VITE_CLIO_DRAFT_HOSTS.
  if (!CONFIGURED_HOSTS.includes(host)) {
    return fail(
      'host-not-allowed',
      `Intake and meeting links must be hosted on ${CONFIGURED_HOSTS.join(', ')}.`
    );
  }

  return { ok: true, value: raw };
}

/** Convenience for the client portal: the link, or null when it must not render. */
export function safeIntakeUrl(input: string | null | undefined): string | null {
  const result = validateIntakeUrl(input);
  return result.ok ? result.value : null;
}
