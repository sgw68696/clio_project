/**
 * useClientJourney — backward-compatible re-export.
 *
 * The actual data-fetching logic now lives in ClientJourneyProvider
 * (src/lib/client-journey-context.tsx), which is mounted once at the
 * ClientLayout level and shared across all client portal pages.
 *
 * This file re-exports the context hook under the original name so that every
 * page that already calls `useClientJourney()` continues to work without any
 * import changes. The hook now reads from the shared context rather than
 * issuing its own set of Supabase fetches, which eliminates the loading screen
 * that appeared on every navigation.
 */
export {
  useClientJourneyContext as useClientJourney,
  type ClientJourneyData,
} from '@/lib/client-journey-context';

