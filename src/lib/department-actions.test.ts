// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

vi.mock('./supabase', () => ({ supabase: {} }));

import {
  allowedTransitions,
  validateUploadFile,
  visibleDepartments,
  type CaseActor,
  type StaffProfile,
} from './department-actions';

const actor = (over: Partial<CaseActor> = {}): CaseActor => ({ isOwner: false, isOpsManager: false, caseRoles: [], ...over });
const profile = (over: Partial<StaffProfile> = {}): StaffProfile => ({
  user_id: 'u', mfa_verified: true, access_level: null, ops_roles: [], ...over,
});
const targets = (state: Parameters<typeof allowedTransitions>[0], a: CaseActor) => allowedTransitions(state, a).map((t) => t.to);

describe('allowedTransitions (mirrors advance_case)', () => {
  it('only offers the next step to the right person', () => {
    expect(targets('intake', actor({ caseRoles: ['intake_agent'] }))).toEqual(['preparation']);
    expect(targets('intake', actor({ caseRoles: ['preparer'] }))).toEqual([]);
    expect(targets('preparation', actor({ caseRoles: ['preparer'] }))).toEqual(['qc']);
    expect(targets('qc', actor({ caseRoles: ['qc_reviewer'] }))).toEqual(['gold_review', 'preparation']);
    expect(targets('qc', actor({ caseRoles: ['preparer'] }))).toEqual([]);
  });

  it('never offers release; Gold Review moves are Owner-only', () => {
    for (const state of ['intake', 'preparation', 'qc', 'gold_review', 'released', 'completed'] as const) {
      expect(targets(state, actor({ isOwner: true }))).not.toContain('released');
    }
    expect(targets('gold_review', actor({ isOpsManager: true }))).toEqual([]);
    expect(targets('gold_review', actor({ caseRoles: ['approver'] }))).toEqual([]);
    expect(targets('gold_review', actor({ isOwner: true }))).toEqual(['preparation']);
  });

  it('requires a note to send work back', () => {
    const back = allowedTransitions('qc', actor({ caseRoles: ['qc_reviewer'] })).find((t) => t.to === 'preparation');
    expect(back?.needsNote).toBe(true);
  });

  it('completion is Owner / Operations Manager only', () => {
    expect(targets('released', actor({ isOpsManager: true }))).toEqual(['completed']);
    expect(targets('released', actor({ caseRoles: ['approver'] }))).toEqual([]);
    expect(targets('completed', actor({ isOwner: true }))).toEqual([]);
  });
});

describe('visibleDepartments', () => {
  it('shows nothing without MFA or without a role', () => {
    expect(visibleDepartments(null)).toEqual([]);
    expect(visibleDepartments(profile({ mfa_verified: false, access_level: 'owner' }))).toEqual([]);
    expect(visibleDepartments(profile())).toEqual([]);
  });
  it('maps department roles; Gold Review reviewer can open Gold Review dashboard', () => {
    expect(visibleDepartments(profile({ ops_roles: ['preparer', 'qc_reviewer'] }))).toEqual(['preparation', 'qc']);
    expect(visibleDepartments(profile({ ops_roles: ['approver'] }))).toEqual(['gold_review']);
    expect(visibleDepartments(profile({ access_level: 'ops_manager' }))).toHaveLength(5);
  });
});

describe('validateUploadFile', () => {
  it('accepts PDF and DOCX within 25 MB only', () => {
    expect(validateUploadFile({ name: 'a.pdf', type: 'application/pdf', size: 10 })).toBeNull();
    expect(validateUploadFile({ name: 'a.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 10 })).toBeNull();
    expect(validateUploadFile({ name: 'a.exe', type: 'application/pdf', size: 10 })).not.toBeNull();
    expect(validateUploadFile({ name: 'a.pdf', type: 'text/html', size: 10 })).not.toBeNull();
    expect(validateUploadFile({ name: 'a.pdf', type: 'application/pdf', size: 26 * 1024 * 1024 })).not.toBeNull();
  });
});
