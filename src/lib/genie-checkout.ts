import { supabase } from './supabase';
import { getMFAGateState } from './auth';
import { siteLanguage } from '@/config/site';

const PENDING_KEY = 'genie_pending_checkout';
const PENDING_TTL_MS = 4 * 60 * 60 * 1000;
const CART_KEY = 'genie_cart';

export type PendingCheckoutKind = 'page' | 'cart';

interface PendingCheckout {
  url: string;
  ts: number;
  kind?: PendingCheckoutKind;
}

/**
 * Result of the checkout gate. `ok: false` reasons:
 * - 'login'        → no authenticated session → send to signup.
 * - 'mfa-required' → session exists but MFA is not complete (aal1) → send to
 *                    the MFA verify/setup gate (`gate` says which).
 * - 'no-genie-id'  → account exists but the genie_id schema was not applied →
 *                    caller shows an error (no redirect).
 */
export type CheckoutGuardResult =
  | { ok: true; genieId: string }
  | { ok: false; reason: 'login' }
  | { ok: false; reason: 'mfa-required'; gate: 'verify' | 'setup' }
  | { ok: false; reason: 'no-genie-id' };

/**
 * Common handling for an unsuccessful guard result — mirrors the MFA routing
 * the login/signup pages already perform (login/page.tsx:32-50).
 * Returns true when the caller should stop (redirect dispatched); returns
 * false for 'no-genie-id' so the caller can render its own error message.
 */
export function handleCheckoutGuard(
  guard: CheckoutGuardResult,
  currentUrl: string,
  navigate: (to: string, opts?: { replace?: boolean }) => void
): boolean {
  if (guard.ok === true) return false;
  if (guard.reason === 'login') {
    navigate('/client/signup', { replace: true });
    return true;
  }
  if (guard.reason === 'mfa-required') {
    const mfaPath = guard.gate === 'setup' ? 'setup' : 'verify';
    navigate(`/client/mfa/${mfaPath}?next=${encodeURIComponent(currentUrl)}`, { replace: true });
    return true;
  }
  return false;
}

/**
 * Remember what an anonymous visitor was about to buy so the auth flow can
 * drop them back onto the exact checkout after signup/login + MFA.
 * localStorage (not sessionStorage) so it survives the email-confirmation
 * link landing in a new tab.
 *
 * `kind`:
 * - `page`  — resume by navigating back to the saved URL (one more Buy click).
 * - `cart`  — resume by re-running the Shopify checkout with the persisted
 *             cart items and redirecting straight to the checkout page.
 */
export function setPendingCheckout(url: string, kind: PendingCheckoutKind = 'page'): void {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify({ url, ts: Date.now(), kind }));
  } catch {
    /* storage unavailable — non-blocking */
  }
}

export function getPendingCheckout(): { url: string; kind: PendingCheckoutKind } | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingCheckout;
    if (!parsed.url || Date.now() - parsed.ts > PENDING_TTL_MS) {
      localStorage.removeItem(PENDING_KEY);
      return null;
    }
    return { url: parsed.url, kind: parsed.kind === 'cart' ? 'cart' : 'page' };
  } catch {
    return null;
  }
}

/** Read the pending checkout target and clear it (one-shot hand-off). */
export function takePendingCheckout(): string | null {
  const pending = getPendingCheckout();
  if (pending) clearPendingCheckout();
  return pending ? pending.url : null;
}

export function clearPendingCheckout(): void {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Where an authenticated client should land after signup/login/MFA.
 * Prefers a saved pending checkout, otherwise the usual dashboard.
 * A `cart`-kind pending is left in storage so the global resume handler
 * can run the actual checkout instead of merely navigating to a URL.
 */
export function postAuthTarget(isAdmin = false): string {
  const pending = getPendingCheckout();
  if (pending) {
    if (pending.kind !== 'cart') clearPendingCheckout();
    return pending.url;
  }
  return isAdmin ? '/admin/dashboard' : '/client/dashboard';
}

/** Cart line payload persisted alongside a `cart`-kind pending checkout. */
export function getPersistedCartLines(): Array<{ variantId: string; quantity: number }> {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{ variantId?: unknown; quantity?: unknown }> | null;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.variantId === 'string')
      .map((item) => ({
        variantId: item.variantId as string,
        quantity:
          typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1,
      }));
  } catch {
    return [];
  }
}

export function clearPersistedCart(): void {
  try {
    localStorage.removeItem(CART_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Get the authenticated client's Genie ID — the non-guessable identifier
 * that rides through the Shopify purchase (cart attribute `genie_id`).
 */
export async function currentUserGenieId(): Promise<string | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('clients')
    .select('genie_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error || !data) return null;
  return (data as { genie_id: string | null }).genie_id;
}

/**
 * Gate used right before a Shopify `createCart` call.
 * - Anonymous visitor             → save the current page, send to signup.
 * - Authenticated at aal1         → MFA not complete → save the current page,
 *                                   send to /client/mfa/verify or /setup.
 * - Authenticated without a genie_id → fail loudly (schema not applied).
 * - Authenticated at aal2 with a genie_id → returns it for the cart attribute.
 *
 * MFA is checked against the centralized getMFAGateState() (auth.ts:192) —
 * the same logic the login/signup pages and AALUGuard use. A session alone
 * (aal1) or a present genie_id must never be enough to reach the register.
 */
export async function checkoutGenieIdGuard(
  user: { id: string } | null,
  currentUrl: string,
  kind: PendingCheckoutKind = 'page'
): Promise<CheckoutGuardResult> {
  let resolvedUser = user;

  // Avoid a false redirect on a freshly loaded page where auth has not
  // finished hydrating yet — confirm against the session before deciding.
  if (!resolvedUser) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    resolvedUser = session ? { id: session.user.id } : null;
  }

  if (!resolvedUser) {
    setPendingCheckout(currentUrl, kind);
    return { ok: false, reason: 'login' };
  }

  // MFA gate: the user is signed in, but if they have not completed a second
  // factor (gate !== 'ok') we must halt checkout before looking at genie_id.
  const gate = await getMFAGateState();
  if (gate !== 'ok') {
    setPendingCheckout(currentUrl, kind);
    return {
      ok: false,
      reason: 'mfa-required',
      gate: gate === 'setup' ? 'setup' : 'verify',
    };
  }

  const genieId = await currentUserGenieId();
  if (!genieId) {
    return { ok: false, reason: 'no-genie-id' };
  }

  return { ok: true, genieId };
}

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL as string;

export interface GenieCartAttr {
  key: string;
  value: string;
}

export interface GenieCartLine {
  merchandiseId: string;
  quantity?: number;
  attributes?: GenieCartAttr[];
}

export interface CreateGenieCartSuccess {
  ok: true;
  checkoutUrl: string;
  genieId: string;
}

export interface CreateGenieCartFailure {
  ok: false;
  reason: 'login' | 'mfa-required' | 'no-genie-id' | 'error';
  message: string;
  genieId?: string;
  gate?: 'verify' | 'setup';
}

export type CreateGenieCartResult = CreateGenieCartSuccess | CreateGenieCartFailure;

/**
 * Best-effort fallback: open the Shopify product page with the genie_id as a
 * query param so a human support rep can still tie the order to the account.
 */
export function openShopifyProductWithGenie(productUrl: string, genieId: string): void {
  try {
    const url = new URL(productUrl);
    url.searchParams.set('genie_id', genieId);
    url.searchParams.set('preferred_language', siteLanguage());
    window.open(url.toString(), '_blank');
  } catch {
    window.open(productUrl, '_blank');
  }
}

/** Resolve the first purchasable variant GID for a product by its handle. */
export async function findShopifyVariantByHandle(handle: string): Promise<string | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/shopify-store-products`);
    const data = await res.json();
    const products = (data?.products ?? []) as Array<{
      handle: string;
      variants: { edges: { node: { id: string } }[] };
    }>;
    const product = products.find((p) => p.handle === handle);
    return product?.variants?.edges?.[0]?.node?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Gate + createCart in one call. Appends `genie_id` and `preferred_language` to
 * every line attribute and to the cart attributes, so the order is trackable
 * back to the client account and carries which site they bought from.
 *
 * `preferred_language` is what the journey spec means by "the website version
 * they used": Make.com reads it off the order and stores it on the client, so
 * the language follows the purchase rather than whatever the browser asks for
 * later. It is set as a cart attribute only — a single line attribute on the
 * variant would otherwise show up as a line item property in Shopify.
 *
 * `kind` is forwarded to the internal guard so a pendurable checkout keeps its
 * resume kind ('cart' vs 'page') when the gate sends the user to MFA.
 */
export async function createGenieCart(options: {
  user: { id: string } | null;
  currentUrl: string;
  lines: GenieCartLine[];
  attributes?: GenieCartAttr[];
  kind?: PendingCheckoutKind;
}): Promise<CreateGenieCartResult> {
  const guard = await checkoutGenieIdGuard(
    options.user,
    options.currentUrl,
    options.kind ?? 'page'
  );
  if (guard.ok === false) {
    return {
      ok: false,
      reason: guard.reason,
      ...(guard.reason === 'mfa-required' ? { gate: guard.gate } : {}),
      message:
        guard.reason === 'login'
          ? 'Sign in required.'
          : guard.reason === 'mfa-required'
            ? 'Two-factor verification is required before checkout.'
            : 'Your account is not fully set up yet. Please contact us before completing checkout.',
    };
  }

  const lineAttr: GenieCartAttr[] = [
    { key: 'genie_id', value: guard.genieId },
    { key: 'preferred_language', value: siteLanguage() },
  ];
  const cartAttributes = [...(options.attributes ?? []), ...lineAttr];
  const lines = options.lines.map((line) => ({
    merchandiseId: line.merchandiseId,
    quantity: line.quantity ?? 1,
    attributes: [...(line.attributes ?? []), ...lineAttr],
  }));

  try {
    const res = await fetch(
      `${SUPABASE_URL}/functions/v1/shopify-store-products?action=createCart`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...await shopifyAuthHeaders() },
        body: JSON.stringify({ lines, attributes: cartAttributes }),
      }
    );
    const data = await res.json();

    if (data?.userErrors?.length) {
      return {
        ok: false,
        reason: 'error',
        message: String(data.userErrors[0].message),
        genieId: guard.genieId,
      };
    }

    const checkoutUrl = data?.cart?.checkoutUrl;
    if (!checkoutUrl) {
      return {
        ok: false,
        reason: 'error',
        message: 'Could not create Shopify checkout. Please try again.',
        genieId: guard.genieId,
      };
    }

    return { ok: true, checkoutUrl, genieId: guard.genieId };
  } catch {
    return {
      ok: false,
      reason: 'error',
      message: 'Could not reach the checkout service. Please try again.',
      genieId: guard.genieId,
    };
  }
}

export async function shopifyAuthHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) return {};
  return { Authorization: `Bearer ${session.access_token}` };
}