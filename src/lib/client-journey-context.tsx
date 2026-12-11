import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  fetchClientProfile,
  fetchClientPurchaseStatus,
  fetchConsumerStatus,
  fetchDocuments,
  fetchJourneyStages,
  fetchMatters,
  fetchMissingInfo,
  type ClientProfile,
  type ClientPurchaseStatus,
  type ConsumerStatus,
  type DocumentRow,
  type JourneyStageRow,
  type Matter,
  type MissingInfoRow,
} from '@/lib/client-journey';
import {
  clientNextStepKey,
  currentTimelineStep,
  deriveTimeline,
  latestPerStage,
  needsQuestionnaire,
  type TimelineStep,
} from '@/lib/journey-status';
import type { StageName } from '@/lib/client-journey';

/**
 * Which purchased matter the portal is showing. Kept in localStorage so the
 * choice survives navigation and reloads across all pages sharing this context.
 */
const SELECTED_MATTER_KEY = 'genie_selected_matter_id';

const readStoredMatterId = (): string | null => {
  try {
    return localStorage.getItem(SELECTED_MATTER_KEY);
  } catch {
    return null;
  }
};

/**
 * stored selection → newest matter.
 *
 * The stored id only wins while it still matches one of the client's matters,
 * so a stale id (matter deleted, different account on the same browser) falls
 * back to the newest matter instead of showing nothing.
 */
const resolveMatterId = (
  matters: Matter[],
  storedId: string | null
): string | null =>
  matters.find((m) => m.id === storedId)?.id ?? matters[0]?.id ?? null;

export interface ClientJourneyData {
  loading: boolean;
  /** True only before data is fetched for the first time for this user.
   *  Subsequent navigations show stale content instantly while refreshing. */
  initialLoading: boolean;
  error: string | null;
  profile: ClientProfile | null;
  consumerStatus: ConsumerStatus | null;
  matters: Matter[];
  activeMatter: Matter | null;
  /**
   * The matter the client has chosen to view (persisted across pages via
   * localStorage). Falls back to the newest matter, so single-matter accounts
   * behave exactly as before.
   */
  selectedMatterId: string | null;
  /** Switch the portal to a different purchased matter. */
  selectMatter: (matterId: string) => void;
  /** Raw journey status event log, append-only, newest last. */
  journeyStages: JourneyStageRow[];
  /** Most recent row per journey stage. */
  statusLog: Map<StageName, JourneyStageRow>;
  /** The 9-step Genie Journey, derived from the status log. */
  timeline: TimelineStep[];
  currentStep: TimelineStep | null;
  /** i18n key describing what happens next for this client. */
  nextStepKey: string;
  /**
    * True only when the reconciled portal matter exists. Purchase existence is
    * reported separately because Make may have written the order before its
    * matter has been linked.
   */
  hasMatter: boolean;
  /** Purchase existence comes from make_order_tracking, not matters. */
  purchaseStatus: ClientPurchaseStatus;
  /** True while the client still owes us the Clio Draft questionnaire. */
  needsQuestionnaire: boolean;
  missingInfo: MissingInfoRow[];
  documents: DocumentRow[];
  refetch: () => Promise<void>;
}

const ClientJourneyContext = createContext<ClientJourneyData | undefined>(undefined);

/**
 * Provides journey data to all client portal pages.
 *
 * Place this inside `ClientLayout` (or any ancestor that stays mounted for the
 * entire client session). Data is fetched once and shared across pages, so
 * navigation no longer triggers a loading screen.
 *
 * Security: all data is fetched through the same RLS-scoped Supabase calls as
 * before — no data bypasses row-level security. The cache is tied to `userId`
 * (the Supabase auth UID), so switching accounts (sign-out → sign-in as
 * someone else) resets the cache completely before fetching new data.
 */
export function ClientJourneyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  // ── Use primitive userId string, not the user object, to avoid object-identity
  //    churn that would re-create loadData on every auth context re-render.
  const userId = user?.id ?? null;

  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [purchaseStatus, setPurchaseStatus] = useState<ClientPurchaseStatus>('unavailable');
  const [consumerStatus, setConsumerStatus] = useState<ConsumerStatus | null>(null);
  const [matters, setMatters] = useState<Matter[]>([]);
  const [journeyStages, setJourneyStages] = useState<JourneyStageRow[]>([]);
  const [missingInfo, setMissingInfo] = useState<MissingInfoRow[]>([]);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [selectedMatterId, setSelectedMatterId] = useState<string | null>(readStoredMatterId);

  /** The matter whose stage log / missing info is currently loaded. */
  const fetchedMatterRef = useRef<string | null>(null);
  /** Tracks whether we have ever successfully loaded data for the current userId. */
  const hasDataRef = useRef(false);

  const selectMatter = useCallback((matterId: string) => {
    setSelectedMatterId(matterId);
    try {
      localStorage.setItem(SELECTED_MATTER_KEY, matterId);
    } catch {
      /* storage unavailable — selection still applies for this session */
    }
  }, []);

  const loadData = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setInitialLoading(false);
      setPurchaseStatus('unavailable');
      return;
    }

    // Only block the UI with a spinner on the very first fetch for this user.
    // Subsequent calls (e.g. explicit refetch) update silently in the background.
    if (!hasDataRef.current) {
      setLoading(true);
    }
    setError(null);

    const [prof, ms, purchase] = await Promise.all([
      fetchClientProfile(),
      fetchMatters(),
      fetchClientPurchaseStatus(),
    ]);

    setPurchaseStatus(purchase.status);
    setError(purchase.error);

    const matterId = resolveMatterId(ms, readStoredMatterId());

    const [status, stages, missing, docs] = await Promise.all([
      matterId ? fetchConsumerStatus(matterId) : Promise.resolve(null),
      matterId ? fetchJourneyStages(matterId) : Promise.resolve([]),
      matterId ? fetchMissingInfo(matterId) : Promise.resolve([]),
      matterId ? fetchDocuments(matterId) : Promise.resolve([]),
    ]);

    setProfile(prof);
    setConsumerStatus(status);
    setMatters(ms);
    fetchedMatterRef.current = matterId;
    setJourneyStages(stages);
    setMissingInfo(missing);
    setDocuments(docs);
    hasDataRef.current = true;
    setLoading(false);
    setInitialLoading(false);
  }, [userId]);

  // Reset the cache when the user identity changes (sign-out / sign-in as a
  // different account). This ensures stale data from the previous user is never
  // shown to a new user — even briefly.
  useEffect(() => {
    hasDataRef.current = false;
    fetchedMatterRef.current = null;
    setInitialLoading(true);
    // Clear previously-loaded data to avoid flashing another user's info
    setProfile(null);
    setMatters([]);
    setJourneyStages([]);
    setMissingInfo([]);
    setDocuments([]);
    setConsumerStatus(null);
    setPurchaseStatus('unavailable');
    setError(null);
  }, [userId]);

  useEffect(() => {
    let cancelled = false;
    loadData().catch((err) => {
      if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load journey');
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const resolvedMatterId = useMemo(
    () => resolveMatterId(matters, selectedMatterId),
    [matters, selectedMatterId]
  );

  // When the client picks a different matter, load that matter's status, stage
  // log, and missing-info items. Skipped when loadData already fetched it, so
  // the initial mount still costs exactly one round trip per matter.
  useEffect(() => {
    if (!userId || !resolvedMatterId || resolvedMatterId === fetchedMatterRef.current) return;
    let cancelled = false;
    (async () => {
      const [status, stages, missing, docs] = await Promise.all([
        fetchConsumerStatus(resolvedMatterId),
        fetchJourneyStages(resolvedMatterId),
        fetchMissingInfo(resolvedMatterId),
        fetchDocuments(resolvedMatterId),
      ]);
      if (cancelled) return;
      fetchedMatterRef.current = resolvedMatterId;
      setConsumerStatus(status);
      setJourneyStages(stages);
      setMissingInfo(missing);
      setDocuments(docs);
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, resolvedMatterId]);

  const activeMatter = matters.find((m) => m.id === resolvedMatterId) ?? null;

  const hasPendingMissingInfo = missingInfo.some((m) => m.status === 'pending');

  const statusLog = useMemo(() => latestPerStage(journeyStages), [journeyStages]);

  const timeline = useMemo(
    () =>
      deriveTimeline(journeyStages, {
        matterCreatedAt: activeMatter?.created_at,
        hasPendingMissingInfo,
        workflowVersion: activeMatter?.workflow_version,
      }),
    [journeyStages, activeMatter?.created_at, activeMatter?.workflow_version, hasPendingMissingInfo]
  );

  const currentStep = useMemo(() => currentTimelineStep(timeline), [timeline]);

  const nextStepKey = useMemo(
    () => clientNextStepKey(statusLog, hasPendingMissingInfo),
    [statusLog, hasPendingMissingInfo]
  );

  const value: ClientJourneyData = {
    loading,
    initialLoading,
    error,
    profile,
    consumerStatus,
    matters,
    activeMatter,
    selectedMatterId: resolvedMatterId,
    selectMatter,
    journeyStages,
    statusLog,
    timeline,
    currentStep,
    nextStepKey,
    hasMatter: activeMatter !== null,
    purchaseStatus,
    needsQuestionnaire: needsQuestionnaire(statusLog),
    missingInfo,
    documents,
    refetch: loadData,
  };

  return (
    <ClientJourneyContext.Provider value={value}>
      {children}
    </ClientJourneyContext.Provider>
  );
}

/**
 * Consume journey data from the nearest `ClientJourneyProvider`.
 *
 * Must be called inside a component rendered under `ClientLayout` (which
 * renders `ClientJourneyProvider`). Throws if called outside the provider so
 * missing-provider bugs surface immediately during development.
 */
export function useClientJourneyContext(): ClientJourneyData {
  const ctx = useContext(ClientJourneyContext);
  if (!ctx) {
    throw new Error('useClientJourneyContext must be used inside <ClientJourneyProvider>');
  }
  return ctx;
}
