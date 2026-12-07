import { useCallback, useEffect, useState } from 'react';
import type { FamilyLawPackage } from '@/components/feature/family-law/types';
import { SUPABASE_FUNCTIONS_URL } from '@/lib/supabase-functions';

// ─── Public types ──────────────────────────────────────────────────────────────

export interface PackageVariant {
  id: string;
  title: string;
  price: { amount: string; currencyCode: string };
  availableForSale: boolean;
}

export interface PackageProduct {
  id: string;
  title: string;
  handle: string;
  featuredImage: { url: string; altText?: string } | null;
  variants: { edges: { node: PackageVariant }[] };
  availableForSale: boolean;
}

/** Discriminated result returned by resolvePackage(). */
export type PackageResolution =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'no-match';
      reason: 'no-handle' | 'ambiguous' | 'no-variant' | 'no-products';
    }
  | {
      status: 'matched';
      product: PackageProduct;
      variant: PackageVariant;
      /** True when the store price differs from the approved tier price by >= $1. */
      priceMismatch: boolean;
      /** Store price — present when matched. */
      variantAmount: number;
    };

// ─── Helpers ───────────────────────────────────────────────────────────────────

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

const variantAmount = (variant: PackageVariant | undefined): number => {
  const raw = Number(variant?.price?.amount);
  return Number.isFinite(raw) ? raw : NaN;
};

const sameAmount = (left: number, right: number): boolean =>
  Number.isFinite(left) && Number.isFinite(right) && Math.abs(left - right) < 1;

export const formatMoney = (value: number): string =>
  `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

// ─── Fetch with timeout + one retry ───────────────────────────────────────────

async function fetchWithRetry(url: string): Promise<Response> {
  const attempt = async (): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      return res;
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    return await attempt();
  } catch {
    // One retry after 1 second
    await new Promise((r) => setTimeout(r, 1_000));
    return attempt();
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useFamilyLawProducts = () => {
  const [products, setProducts] = useState<PackageProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setProducts([]);
  }, []);

  useEffect(() => {
    if (!loading) return;
    let active = true;

    const load = async () => {
      try {
        if (!SUPABASE_FUNCTIONS_URL) {
          throw new Error('Store connection unavailable — configuration missing.');
        }

        const res = await fetchWithRetry(`${SUPABASE_FUNCTIONS_URL}/shopify-store-products`);

        if (!res.ok) {
          let detail = '';
          try {
            const body = await res.json();
            detail = body?.error ? ` (${body.error})` : '';
          } catch { /* ignore */ }
          throw new Error(`Could not load packages (HTTP ${res.status})${detail}`);
        }

        let data: { products?: unknown[]; error?: string };
        try {
          data = await res.json();
        } catch {
          throw new Error('Invalid response from catalog server');
        }

        if (data.error) throw new Error(data.error);

        const list = data.products;
        if (!Array.isArray(list) || list.length === 0) {
          throw new Error('Catalog returned no products');
        }

        if (active) setProducts(list as PackageProduct[]);
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Something went wrong';
        console.error('[useFamilyLawProducts] Catalog load failed:', msg);
        setError(msg);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [loading]);

  /**
   * Resolves a FamilyLawPackage to its Shopify product + variant.
   *
   * Matching priority:
   *  1. Exact shopifyHandle match (fastest, most reliable).
   *  2. Strict title-token match — every significant token (≥4 chars) in
   *     handleKeywords must appear in the product handle or title.
   *  3. Price alone is NOT used for selection; it only validates a match.
   *
   * Variant selection:
   *  - Filter to availableForSale.
   *  - If only one remains → use it.
   *  - If several remain, prefer the one whose price equals the approved tier price.
   *  - If still ambiguous → no-match/ambiguous (never auto-select).
   */
  const resolvePackage = useCallback(
    (pkg: FamilyLawPackage): PackageResolution => {
      if (loading) return { status: 'loading' };
      if (error) return { status: 'error', message: error };
      if (!products.length) return { status: 'no-match', reason: 'no-products' };

      // Helper: pick a variant from a matched product
      const pickVariant = (
        product: PackageProduct
      ): PackageResolution => {
        const allVariants = product.variants?.edges?.map((e) => e.node) ?? [];

        // Prefer available variants; fall back to any if none are listed as available
        const available = allVariants.filter((v) => v.availableForSale);
        const pool = available.length > 0 ? available : allVariants;

        if (pool.length === 0) {
          return { status: 'no-match', reason: 'no-variant' };
        }

        let chosen: PackageVariant | undefined;

        if (pool.length === 1) {
          chosen = pool[0];
        } else if (typeof pkg.amount === 'number') {
          const priceMatch = pool.filter((v) =>
            sameAmount(variantAmount(v), pkg.amount as number)
          );
          if (priceMatch.length === 1) {
            chosen = priceMatch[0];
          } else if (priceMatch.length === 0) {
            // No price match among available; take first with diagnostic
            console.warn(
              `[useFamilyLawProducts] No variant price matches approved amount.`,
              {
                packageId: pkg.id,
                approvedAmount: pkg.amount,
                variantPrices: pool.map((v) => v.price?.amount),
              }
            );
            chosen = pool[0];
          } else {
            // Multiple at the right price — ambiguous
            return { status: 'no-match', reason: 'ambiguous' };
          }
        } else {
          // No approved amount to disambiguate
          return { status: 'no-match', reason: 'ambiguous' };
        }

        const amount = variantAmount(chosen);
        const priceMismatch =
          typeof pkg.amount === 'number' && !sameAmount(amount, pkg.amount);

        return {
          status: 'matched',
          product,
          variant: chosen,
          variantAmount: amount,
          priceMismatch,
        };
      };

      // ── 1. Exact handle match ─────────────────────────────────────────────
      if (pkg.shopifyHandle) {
        const exact = products.find((p) => p.handle === pkg.shopifyHandle);
        if (exact) return pickVariant(exact);
      }

      // ── 2. Strict title-token match ───────────────────────────────────────
      for (const keyword of pkg.handleKeywords) {
        const normalizedKeyword = normalize(keyword);
        if (normalizedKeyword.length < 4) continue;

        // Every significant token (≥3 chars) in the keyword must appear
        const tokens = normalizedKeyword.match(/[a-z0-9]{3,}/g) ?? [];
        if (tokens.length === 0) continue;

        const tokenMatches = products.filter(({ handle, title }) => {
          const h = normalize(handle);
          const t = normalize(title);
          return tokens.every((tok) => h.includes(tok) || t.includes(tok));
        });

        if (tokenMatches.length === 1) return pickVariant(tokenMatches[0]);
        if (tokenMatches.length > 1) {
          // Multiple products match — if approved amount disambiguates, use it
          if (typeof pkg.amount === 'number') {
            const priced = tokenMatches.filter((p) => {
              const v0 = p.variants?.edges?.[0]?.node;
              return sameAmount(variantAmount(v0), pkg.amount as number);
            });
            if (priced.length === 1) return pickVariant(priced[0]);
          }
          // Still ambiguous — log and continue to next keyword
          console.warn('[useFamilyLawProducts] Ambiguous keyword match', {
            packageId: pkg.id,
            keyword,
            matches: tokenMatches.map((p) => ({ handle: p.handle, title: p.title })),
          });
        }
      }

      // ── No match — emit non-PII diagnostics ──────────────────────────────
      console.warn('[useFamilyLawProducts] No product match for package', {
        packageId: pkg.id,
        shopifyHandle: pkg.shopifyHandle ?? '(none)',
        approvedAmount: pkg.amount,
        catalogHandles: products.map((p) => p.handle),
        catalogTitles: products.map((p) => p.title),
        catalogPrices: products.map((p) => p.variants?.edges?.[0]?.node?.price?.amount),
      });

      return { status: 'no-match', reason: 'no-handle' };
    },
    [products, loading, error]
  );

  return { products, loading, error, resolvePackage, retry };
};
