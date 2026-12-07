/**
 * Single source of truth for the Supabase Edge Functions base URL.
 * Uses the same VITE_PUBLIC_SUPABASE_URL that the Supabase client uses,
 * so the two can never diverge.
 *
 * Usage:
 *   import { SUPABASE_FUNCTIONS_URL } from '@/lib/supabase-functions';
 *   fetch(`${SUPABASE_FUNCTIONS_URL}/shopify-store-products`)
 */

const rawUrl = import.meta.env.VITE_PUBLIC_SUPABASE_URL as string | undefined;

if (!rawUrl && import.meta.env.DEV) {
  console.error(
    '[supabase-functions] VITE_PUBLIC_SUPABASE_URL is not set. ' +
      'Edge Function calls will fail. ' +
      'Expected hostname: <your-project>.supabase.co — ' +
      'check your .env file.'
  );
}

/** Base URL for Supabase Edge Functions, e.g. https://xyz.supabase.co/functions/v1 */
export const SUPABASE_FUNCTIONS_URL = rawUrl
  ? `${rawUrl}/functions/v1`
  : '';
