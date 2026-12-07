import { describe, expect, it } from 'vitest';
import type { JourneyStageRow, StageName } from './client-journey';
import { recordableStages } from './journey-status';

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
});
