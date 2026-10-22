import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  fetchClientProfile,
  fetchClientPurchaseStatus,
  fetchConsumerStatus,
  fetchJourneyStages,
  fetchMatters,
  fetchMissingInfo,
  type ClientProfile,
  type ClientPurchaseStatus,
  type ConsumerStatus,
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
 * Which purchased matter the portal is showing. Kept in localStorage rather
 * than React state only, because every client page mounts its own instance of
 * this hook — the choice has to survive navigation and reloads.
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
 * stored selection → consumer_status's matter → newest matter.
 *
 * The stored id only wins while it still matches one of the client's matters,
 * so a stale id (matter deleted, different account on the same browser) falls
 * back to the previous behavior instead of showing nothing.
 */
const resolveMatterId = (
  matters: Matter[],
  consumerStatus: ConsumerStatus | null,
  storedId: string | null
): string | null =>
  matters.find((m) => m.id === storedId)?.id ??
  matters.find((m) => m.id === consumerStatus?.matter_id)?.id ??
  matters[0]?.id ??
  null;

export interface ClientJourneyData {
  loading: boolean;
  error: string | null;
  profile: ClientProfile | null;
  consumerStatus: ConsumerStatus | null;
  matters: Matter[];
  activeMatter: Matter | null;
  /**
   * The matter the client has chosen to view (persisted across pages via
   * localStorage). Falls back to the consumer_status matter, then the newest
   * matter, so single-matter accounts behave exactly as before.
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
  refetch: () => Promise<void>;
}

export function useClientJourney(): ClientJourneyData {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [purchaseStatus, setPurchaseStatus] = useState<ClientPurchaseStatus>('unavailable');
  const [consumerStatus, setConsumerStatus] = useState<ConsumerStatus | null>(null);
  const [matters, setMatters] = useState<Matter[]>([]);
  const [journeyStages, setJourneyStages] = useState<JourneyStageRow[]>([]);
  const [missingInfo, setMissingInfo] = useState<MissingInfoRow[]>([]);
  const [selectedMatterId, setSelectedMatterId] = useState<string | null>(readStoredMatterId);
  /** The matter whose stage log / missing info is currently loaded. */
  const fetchedMatterRef = useRef<string | null>(null);

  const selectMatter = useCallback((matterId: string) => {
    setSelectedMatterId(matterId);
    try {
      localStorage.setItem(SELECTED_MATTER_KEY, matterId);
    } catch {
      /* storage unavailable — selection still applies for this page */
    }
  }, []);

  const loadData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      setPurchaseStatus('unavailable');
      return;
    }

    setLoading(true);
    setError(null);

    const [prof, status, ms, purchase] = await Promise.all([
      fetchClientProfile(),
      fetchConsumerStatus(),
      fetchMatters(),
      fetchClientPurchaseStatus(),
    ]);

    setPurchaseStatus(purchase.status);
    setError(purchase.error);

    const matterId = resolveMatterId(ms, status, readStoredMatterId());

    const [stages, missing] = await Promise.all([
      matterId ? fetchJourneyStages(matterId) : Promise.resolve([]),
      matterId ? fetchMissingInfo(matterId) : Promise.resolve([]),
    ]);

    setProfile(prof);
    setConsumerStatus(status);
    setMatters(ms);
    fetchedMatterRef.current = matterId;
    setJourneyStages(stages);
    setMissingInfo(missing);
    setLoading(false);
  }, [user]);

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
    () => resolveMatterId(matters, consumerStatus, selectedMatterId),
    [matters, consumerStatus, selectedMatterId]
  );

  // When the client picks a different matter, load that matter's stage log and
  // missing-info items. Skipped when loadData already fetched this matter, so
  // the initial mount still costs exactly one round trip per matter.
  useEffect(() => {
    if (!user || !resolvedMatterId || resolvedMatterId === fetchedMatterRef.current) return;
    let cancelled = false;
    (async () => {
      const [stages, missing] = await Promise.all([
        fetchJourneyStages(resolvedMatterId),
        fetchMissingInfo(resolvedMatterId),
      ]);
      if (cancelled) return;
      fetchedMatterRef.current = resolvedMatterId;
      setJourneyStages(stages);
      setMissingInfo(missing);
    })();
    return () => {
      cancelled = true;
    };
  }, [user, resolvedMatterId]);

  const activeMatter = matters.find((m) => m.id === resolvedMatterId) ?? null;

  const hasPendingMissingInfo = missingInfo.some((m) => m.status === 'pending');

  const statusLog = useMemo(() => latestPerStage(journeyStages), [journeyStages]);

  const timeline = useMemo(
    () =>
      deriveTimeline(journeyStages, {
        matterCreatedAt: activeMatter?.created_at,
        hasPendingMissingInfo,
      }),
    [journeyStages, activeMatter?.created_at, hasPendingMissingInfo]
  );

  const currentStep = useMemo(() => currentTimelineStep(timeline), [timeline]);

  const nextStepKey = useMemo(
    () => clientNextStepKey(statusLog, hasPendingMissingInfo),
    [statusLog, hasPendingMissingInfo]
  );

  return {
    loading,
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
    refetch: loadData,
  };
}
