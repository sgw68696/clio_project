import { describe, expect, it } from 'vitest';
import type { JourneyStageRow, StageName } from './client-journey';
import {
  DEPARTMENT_WORKFLOW_REJECTED_STAGES,
  JOURNEY_SEQUENCE,
  LEGACY_JOURNEY_SEQUENCE,
  completedTimelineCount,
  deriveTimeline,
  journeySequenceForWorkflow,
  recordableStages,
} from './journey-status';

describe('workflow-specific Journey order', () => {
  it('uses the target order for v2 and preserves historical order for v1', () => {
    expect(JOURNEY_SEQUENCE).toEqual([
      'Genie Welcome',
      'Genie Discovery',
      'Genie Received',
      'Genie Follow-Up',
      'Genie Workshop',
      'Genie Final Check',
      'Genie Gold Review',
      'Genie Portal',
      'Wish Granted',
    ]);
    expect(journeySequenceForWorkflow(2)).toBe(JOURNEY_SEQUENCE);
    expect(journeySequenceForWorkflow(1)).toBe(LEGACY_JOURNEY_SEQUENCE);
    expect(LEGACY_JOURNEY_SEQUENCE.indexOf('Genie Gold Review'))
      .toBeLessThan(LEGACY_JOURNEY_SEQUENCE.indexOf('Genie Follow-Up'));
  });

  it('does not reinterpret a v1 Gold Review row as later work being complete', () => {
    const goldReview: JourneyStageRow = {
      id: 'stage-gold-review',
      matter_id: 'matter-1',
      stage: 'Genie Gold Review',
      status: 'completed',
      details: {},
      entered_at: '2026-11-12T10:00:00.000Z',
      exited_at: null,
      notes: null,
      updated_by: null,
    };

    const v1 = deriveTimeline([goldReview], { matterCreatedAt: '2026-11-01T00:00:00.000Z', workflowVersion: 1 });
    const v2 = deriveTimeline([goldReview], { matterCreatedAt: '2026-11-01T00:00:00.000Z', workflowVersion: 2 });

    expect(v1.find((step) => step.name === 'Genie Gold Review')?.status).toBe('completed');
    expect(v1.find((step) => step.name === 'Genie Follow-Up')?.status).toBe('current');
    expect(v1.find((step) => step.name === 'Genie Workshop')?.status).toBe('upcoming');
    expect(v2.find((step) => step.name === 'Genie Final Check')?.status).toBe('completed');
    expect(v2.find((step) => step.name === 'Genie Portal')?.status).toBe('current');
  });

  it('counts a completed v2 timeline as 9 of 9 including implied stages', () => {
    const wishGranted: JourneyStageRow = {
      id: 'stage-wish-granted',
      matter_id: 'matter-2',
      stage: 'Wish Granted',
      status: 'completed',
      details: {},
      entered_at: '2026-11-12T10:00:00.000Z',
      exited_at: null,
      notes: null,
      updated_by: null,
    };
    const timeline = deriveTimeline([wishGranted], {
      matterCreatedAt: '2026-11-01T00:00:00.000Z',
      workflowVersion: 2,
    });

    expect(completedTimelineCount(timeline)).toBe(9);
  });
});

describe('recordableStages', () => {
  it('does not offer Genie Welcome when no stages are recorded', () => {
    expect(recordableStages(new Map())).not.toContain('Genie Welcome');
    expect(recordableStages(new Map())[0]).toBe('Genie Discovery');
  });

  it('continues to omit Genie Welcome when its historical row is missing', () => {
    const discovery: JourneyStageRow = {
      id: 'stage-discovery',
      matter_id: 'matter-1',
      stage: 'Genie Discovery',
      status: 'completed',
      details: {},
      entered_at: '2026-11-12T10:00:00.000Z',
      exited_at: null,
      notes: null,
      updated_by: null,
    };
    const latest = new Map<StageName, JourneyStageRow>([
      ['Genie Discovery', discovery],
    ]);

    expect(recordableStages(latest)).not.toContain('Genie Welcome');
    expect(recordableStages(latest)).not.toContain('Genie Discovery');
    expect(recordableStages(latest)[0]).toBe('Genie Received');
  });

  it('hides department-workflow rejected and automatically recorded stages on v2', () => {
    const recordable = recordableStages(new Map(), 2);

    for (const stage of DEPARTMENT_WORKFLOW_REJECTED_STAGES) {
      expect(recordable).not.toContain(stage);
    }
    expect(recordable).not.toContain('Genie Workshop');
  });

  it('keeps v1 stage options unchanged', () => {
    const recordable = recordableStages(new Map(), 1);

    for (const stage of DEPARTMENT_WORKFLOW_REJECTED_STAGES) {
      expect(recordable).toContain(stage);
    }
    expect(recordable).toContain('Genie Workshop');
  });

  it('still filters stages already in history, including Genie Discovery', () => {
    const discovery: JourneyStageRow = {
      id: 'stage-discovery',
      matter_id: 'matter-1',
      stage: 'Genie Discovery',
      status: 'completed',
      details: {},
      entered_at: '2026-11-12T10:00:00.000Z',
      exited_at: null,
      notes: null,
      updated_by: null,
    };
    const received: JourneyStageRow = {
      ...discovery,
      id: 'stage-received',
      stage: 'Genie Received',
    };
    const latest = new Map<StageName, JourneyStageRow>([
      ['Genie Discovery', discovery],
      ['Genie Received', received],
    ]);

    expect(recordableStages(latest, 2)).not.toContain('Genie Discovery');
    expect(recordableStages(latest, 2)).not.toContain('Genie Received');
    expect(recordableStages(latest, 2)).toContain('Genie Follow-Up');
  });
});
