import { JOURNEY_STAGES, type JourneyStageRow, type StageName } from './client-journey';

/**
 * Genie Journey status model.
 *
 * A status IS a stage name. The same nine names are used in three places, and
 * that is deliberate:
 *   1. `journey_stages.stage` in Supabase — the append-only event log,
 *   2. the admin workbench chips, filters and action buttons,
 *   3. the client-facing timeline on /client/journey, which is where each
 *      stage is described in the client's language.
 * Keeping one vocabulary means a status can never drift from the copy that
 * explains it.
 *
 * There is no separate key like `link_sent`: staff record `Genie Discovery`,
 * and the client's Discovery step lights up from that same string.
 *
 * `journey_stages.stage` is free TEXT, so this needs no database migration.
 * Supabase stores only the status — questionnaire responses stay in Clio Draft.
 */

/** Every stage, in progression order. Index === how far along a matter is. */
export const JOURNEY_SEQUENCE: readonly StageName[] = JOURNEY_STAGES;

/** Preserve the historical progression used by v1 cases and their stage rows. */
export const LEGACY_JOURNEY_SEQUENCE: readonly StageName[] = [
  'Genie Welcome',
  'Genie Discovery',
  'Genie Received',
  'Genie Gold Review',
  'Genie Follow-Up',
  'Genie Workshop',
  'Genie Final Check',
  'Genie Portal',
  'Wish Granted',
];

/** Select the timeline order for a case without reinterpreting legacy history. */
export function journeySequenceForWorkflow(workflowVersion = 1): readonly StageName[] {
  return workflowVersion === 2 ? JOURNEY_SEQUENCE : LEGACY_JOURNEY_SEQUENCE;
}

/** Stages rejected by record_journey_stage() for department-workflow cases. */
export const DEPARTMENT_WORKFLOW_REJECTED_STAGES: readonly StageName[] = [
  'Genie Gold Review',
  'Genie Final Check',
  'Genie Portal',
  'Wish Granted',
];

/** Automatically recorded when a department-workflow case enters Preparation. */
const DEPARTMENT_WORKFLOW_AUTO_RECORDED_STAGES: readonly StageName[] = [
  'Genie Workshop',
];

/** Narrow an arbitrary `journey_stages.stage` value to a known stage name. */
export function asStageName(stage: string | null | undefined): StageName | null {
  if (!stage) return null;
  return JOURNEY_SEQUENCE.includes(stage as StageName) ? (stage as StageName) : null;
}

/** URL/i18n-safe slug per journey stage (stage names contain spaces). */
export const STAGE_SLUG: Record<StageName, string> = {
  'Genie Welcome': 'welcome',
  'Genie Discovery': 'discovery',
  'Genie Received': 'received',
  'Genie Gold Review': 'goldReview',
  'Genie Follow-Up': 'followUp',
  'Genie Workshop': 'workshop',
  'Genie Final Check': 'finalCheck',
  'Genie Portal': 'portal',
  'Wish Granted': 'wishGranted',
};

/** i18n key for a stage's translated name. Shared by admin and client. */
export function stageLabelKey(name: StageName): string {
  return `journey.stage.${STAGE_SLUG[name] ?? name}`;
}

/** i18n key for a stage's client-facing description. */
export function stageDescriptionKey(name: StageName): string {
  return `journey.stageDesc.${STAGE_SLUG[name] ?? name}`;
}

/**
 * The staff-only stretch between the client submitting the questionnaire and
 * the documents existing. PRESENTATION ONLY — these stages are recorded
 * individually and each gets its own date, so this grouping is just the
 * "we are working on your documents" header the client timeline draws above
 * them. It does not affect any step's status.
 */
export const PREPARATION_BAND: readonly StageName[] = [
  'Genie Gold Review',
  'Genie Follow-Up',
  'Genie Workshop',
  'Genie Final Check',
] as const;

/** i18n key for a stage's one-line staff summary. */
export function stageStaffHintKey(name: StageName): string {
  return `journey.staffHint.${STAGE_SLUG[name] ?? name}`;
}

/** Tailwind badge classes for a stage chip, darkening along the journey. */
export const STAGE_BADGE: Record<StageName, string> = {
  'Genie Welcome': 'bg-sky-50 text-sky-700',
  'Genie Discovery': 'bg-sky-100 text-sky-800',
  'Genie Received': 'bg-cyan-50 text-cyan-700',
  'Genie Gold Review': 'bg-amber-50 text-amber-700',
  'Genie Follow-Up': 'bg-orange-50 text-orange-700',
  'Genie Workshop': 'bg-violet-50 text-violet-700',
  'Genie Final Check': 'bg-fuchsia-50 text-fuchsia-700',
  'Genie Portal': 'bg-emerald-50 text-emerald-700',
  'Wish Granted': 'bg-emerald-100 text-emerald-800',
};

/**
 * Collapse the event log to the most recent row per stage.
 *
 * Re-recording a stage appends another row (the log is append-only), so the
 * newest wins. This is also how a Phase 2 email event will be recorded: a
 * second row for the same stage carrying `details.event`, leaving this map
 * pointing at the newest one.
 */
export function latestPerStage(
  rows: JourneyStageRow[] | null | undefined
): Map<StageName, JourneyStageRow> {
  const latest = new Map<StageName, JourneyStageRow>();
  for (const row of rows ?? []) {
    const stage = asStageName(row.stage);
    if (!stage) continue;
    const previous = latest.get(stage);
    if (!previous || (row.entered_at ?? '') > (previous.entered_at ?? '')) {
      latest.set(stage, row);
    }
  }
  return latest;
}

/** How many stages a matter has reached, counting implied passes. */
export function reachedCount(latest: Map<StageName, JourneyStageRow>, workflowVersion = 1): number {
  let count = 0;
  for (const stage of journeySequenceForWorkflow(workflowVersion)) {
    if (latest.has(stage)) count++;
  }
  return count;
}

/**
 * Stages staff have NOT yet recorded. Genie Welcome is established by the
 * purchased matter itself, so it is never a manual workbench action—even when
 * its historical stage row is missing.
 */
export function recordableStages(
  latest: Map<StageName, JourneyStageRow>,
  workflowVersion = 1
): StageName[] {
  const departmentWorkflowStages = workflowVersion === 2
    ? new Set<StageName>([
      ...DEPARTMENT_WORKFLOW_REJECTED_STAGES,
      ...DEPARTMENT_WORKFLOW_AUTO_RECORDED_STAGES,
    ])
    : null;

  return journeySequenceForWorkflow(workflowVersion).filter(
    (stage) => stage !== 'Genie Welcome'
      && !latest.has(stage)
      && !departmentWorkflowStages?.has(stage)
  );
}

/** The furthest stage recorded, or null if none. */
export function furthestReached(
  latest: Map<StageName, JourneyStageRow>,
  workflowVersion = 1,
): StageName | null {
  const sequence = journeySequenceForWorkflow(workflowVersion);
  for (let i = sequence.length - 1; i >= 0; i--) {
    const stage = sequence[i];
    if (latest.has(stage)) return stage;
  }
  return null;
}

export type TimelineStatus = 'completed' | 'current' | 'upcoming';

export interface TimelineStep {
  name: StageName;
  status: TimelineStatus;
  /** Timestamp the stage was recorded, when staff recorded it explicitly. */
  date?: string;
  /**
   * True when this stage counts as passed only because a later stage was
   * recorded — e.g. staff went straight to Genie Portal without touching
   * Gold Review. The step still reads as completed.
   */
  implied?: boolean;
  /** True when the matter has outstanding `missing_information` items. */
  awaitingInfo?: boolean;
  /**
   * The one step the client should act on next: the current step, or the
   * first not-yet-reached one when the matter exists but staff have not logged
   * anything yet. False once every stage is completed.
   */
  isNext?: boolean;
}

/** Count every completed step, including matter-implied and skipped steps. */
export function completedTimelineCount(timeline: TimelineStep[]): number {
  return timeline.filter((step) => step.status === 'completed').length;
}

export interface DeriveTimelineOptions {
  /** `matters.created_at` — a matter existing means Genie Welcome is passed. */
  matterCreatedAt?: string | null;
  /** True when the matter has outstanding `missing_information` items. */
  hasPendingMissingInfo?: boolean;
  /** v1 keeps its historical stage order; v2 uses the current workflow order. */
  workflowVersion?: number;
}

/**
 * Project the status log onto the nine-stage Genie Journey timeline.
 *
 * Derivation rules:
 *  • Genie Welcome passes the moment a matter exists, so a brand-new matter
 *    with no statuses still shows it completed.
 *  • A stage is completed when a row for it exists, or when any LATER stage
 *    has a row — the journey is monotonic, so you cannot reach Genie Portal
 *    without having passed Gold Review. Stages completed that way are flagged
 *    `implied` and carry no date.
 *  • The first stage that is not completed is `current`; everything after it
 *    is `upcoming`.
 *  • `hasPendingMissingInfo` does not move any step. It only annotates
 *    Genie Follow-Up, because outstanding items are what staff record that
 *    stage for.
 */
export function deriveTimeline(
  rows: JourneyStageRow[] | null | undefined,
  options: DeriveTimelineOptions = {}
): TimelineStep[] {
  const latest = latestPerStage(rows);
  const awaitingInfo = options.hasPendingMissingInfo ?? false;
  const sequence = journeySequenceForWorkflow(options.workflowVersion);

  // Index of the furthest stage recorded; -1 when nothing is recorded.
  let highest = -1;
  for (let i = 0; i < sequence.length; i++) {
    if (latest.has(sequence[i])) highest = i;
  }

  const currentIndex =
    highest >= 0 ? Math.min(highest + 1, sequence.length - 1) : 0;

  return withActionableStep(
    sequence.map((name, index) => {
      const row = latest.get(name);
      const implied = !row && index <= highest;
      const step: TimelineStep = {
        name,
        status: row || implied ? 'completed' : index === currentIndex ? 'current' : 'upcoming',
      };
      if (row) {
        step.date = row.entered_at ?? undefined;
      } else if (index === 0 && !row && options.matterCreatedAt) {
        // Genie Welcome is reached by the matter existing, not by a status row.
        // The `matterCreatedAt` guard is load-bearing: a client who has an
        // account but has not purchased anything has NO matter, and without this
        // check they were shown "Genie Welcome — completed" plus a
        // "current stage: Genie Discovery" banner for a case that does not exist.
        step.status = 'completed';
        step.implied = true;
        step.date = options.matterCreatedAt;
      }
      if (name === 'Genie Follow-Up' && awaitingInfo) {
        step.awaitingInfo = true;
      }
      return step;
    })
  );
}

/**
 * Flag the single actionable step with `isNext`.
 *
 * A matter existing completes Genie Welcome even with no logged statuses, which
 * can leave every step completed or upcoming with none marked `current` — that
 * is precisely the "client is on Welcome, next is Discovery" case. Resolving
 * the flag here keeps the admin directory, the client dashboard and the client
 * timeline agreeing on which step is next.
 */
function withActionableStep(timeline: TimelineStep[]): TimelineStep[] {
  const current = timeline.findIndex((step) => step.status === 'current');
  const upcoming = current >= 0 ? -1 : timeline.findIndex((step) => step.status === 'upcoming');
  const index = current >= 0 ? current : upcoming;
  if (index < 0) return timeline;
  return timeline.map((step, i) => (i === index ? { ...step, isNext: true } : step));
}

/**
 * The step to highlight in the client's "current stage" banner: the current
 * one, else the first not-yet-reached, else the last.
 */
export function currentTimelineStep(timeline: TimelineStep[]): TimelineStep | null {
  if (timeline.length === 0) return null;
  // Furthest COMPLETED step, not the next unfinished one. A client who has
  // purchased but not yet been sent the questionnaire has completed Genie
  // Welcome, so Welcome is what the banner must name — showing "Genie
  // Discovery" there read as though work had already started. The step to work
  // on next is carried separately by `isNext`.
  let furthest: TimelineStep | null = null;
  for (const step of timeline) {
    if (step.status === 'completed') furthest = step;
  }
  return furthest ?? timeline[0] ?? null;
}

/** i18n key describing what the client should expect next. */
export function clientNextStepKey(
  latest: Map<StageName, JourneyStageRow>,
  hasPendingMissingInfo = false
): string {
  if (latest.has('Genie Portal')) return 'journey.next.ready';
  if (hasPendingMissingInfo) return 'journey.next.waitingForInfo';
  if (latest.has('Genie Received')) return 'journey.next.preparing';
  if (latest.has('Genie Discovery')) return 'journey.next.completeQuestionnaire';
  if (latest.has('Genie Welcome')) return 'journey.next.awaitingLink';
  return 'journey.next.awaitingWelcome';
}

/**
 * The current stage for one matter, for any admin screen that shows a single
 * stage badge.
 *
 * Wraps `deriveTimeline` + `currentTimelineStep` so every admin surface answers
 * "where is this client now" identically. Passing `matterCreatedAt` is what
 * makes a purchased client with an empty `journey_stages` log read as
 * Genie Welcome instead of "none" — the matter's existence *is* the Welcome
 * event, so the log alone cannot be trusted to contain it.
 */
export function currentStageForMatter(
  rows: JourneyStageRow[] | null | undefined,
  matterCreatedAt: string | null | undefined,
  hasPendingMissingInfo = false,
  workflowVersion = 1,
): StageName | null {
  const timeline = deriveTimeline(rows, { matterCreatedAt, hasPendingMissingInfo, workflowVersion });
  return currentTimelineStep(timeline)?.name ?? null;
}

/** Whether the client still owes us the questionnaire (Clio Draft link CTA). */
export function needsQuestionnaire(
  latest: Map<StageName, JourneyStageRow>
): boolean {
  return latest.has('Genie Discovery') && !latest.has('Genie Received');
}

/** i18n key for the data-collection state shown on the client dashboard. */
export function intakeStatusKey(
  latest: Map<StageName, JourneyStageRow>,
  hasPendingMissingInfo = false
): string {
  if (latest.has('Genie Portal')) return 'journey.intake.completed';
  if (hasPendingMissingInfo) return 'journey.intake.waitingForInfo';
  if (latest.has('Genie Received')) return 'journey.intake.submitted';
  if (latest.has('Genie Discovery')) return 'journey.intake.questionnaire';
  return 'journey.intake.awaitingLink';
}

/**
 * Stages that need a Clio Draft link or an outstanding item before they make
 * sense, so the workbench can prompt for them rather than let staff record a
 * step with nothing behind it.
 */
export const STAGE_REQUIRES_LINK: readonly StageName[] = [
  'Genie Discovery',
  'Genie Received',
  'Genie Gold Review',
  'Genie Follow-Up',
  'Genie Workshop',
  'Genie Final Check',
  'Genie Portal',
] as const;
