import { describe, expect, it, vi } from 'vitest';

vi.mock('./supabase', () => ({ supabase: {} }));

import type { StaffProfile } from './department-actions';
import { isAdminPathAllowed, staffLandingPath } from './staff-routes';

const profile = (over: Partial<StaffProfile> = {}): StaffProfile => ({
  user_id: 'u', mfa_verified: true, access_level: null, ops_roles: [], ...over,
});

const owner = profile({ access_level: 'owner' });
const ops = profile({ access_level: 'ops_manager' });
const intake = profile({ ops_roles: ['intake_agent'] });
const preparer = profile({ ops_roles: ['preparer'] });
const qc = profile({ ops_roles: ['qc_reviewer'] });
const unmapped = profile();

describe('staffLandingPath', () => {
  it('sends each account to its own department', () => {
    expect(staffLandingPath(owner)).toBe('/admin/departments/gold_review');
    expect(staffLandingPath(ops)).toBe('/admin/departments/operations');
    expect(staffLandingPath(intake)).toBe('/admin/departments/intake');
    expect(staffLandingPath(preparer)).toBe('/admin/departments/preparation');
    expect(staffLandingPath(qc)).toBe('/admin/departments/qc');
  });

  it('falls back safely', () => {
    expect(staffLandingPath(null)).toBe('/admin/dashboard');
    expect(staffLandingPath(unmapped)).toBe('/admin/departments/operations');
    expect(staffLandingPath(profile({ ops_roles: ['preparer'], mfa_verified: false }))).toBe('/admin/departments/operations');
  });
});

describe('isAdminPathAllowed', () => {
  const general = ['/admin/dashboard', '/admin/clients', '/admin/clients/abc', '/admin/chat', '/admin/conversations',
    '/admin/callbacks', '/admin/meetings', '/admin/journey', '/admin/escalations'];

  it('keeps Owner and Operations Manager oversight of every page', () => {
    for (const p of [owner, ops]) {
      for (const path of [...general, '/admin/departments/gold_review', '/admin/departments/qc', '/admin/settings', '/admin/journey/m1']) {
        expect(isAdminPathAllowed(path, p)).toBe(true);
      }
      expect(isAdminPathAllowed('/admin', p)).toBe(false); // bare /admin goes to the landing page
    }
  });

  it('limits department staff to their own dashboard, cases and settings', () => {
    const own: [StaffProfile, string][] = [[intake, 'intake'], [preparer, 'preparation'], [qc, 'qc']];
    for (const [p, dept] of own) {
      expect(isAdminPathAllowed(`/admin/departments/${dept}`, p)).toBe(true);
      expect(isAdminPathAllowed(`/admin/departments/${dept}/`, p)).toBe(true);
      expect(isAdminPathAllowed('/admin/journey/m1', p)).toBe(true);
      expect(isAdminPathAllowed('/admin/settings', p)).toBe(true);
      for (const other of ['operations', 'intake', 'preparation', 'qc', 'gold_review'].filter((d) => d !== dept)) {
        expect(isAdminPathAllowed(`/admin/departments/${other}`, p)).toBe(false);
      }
      for (const path of [...general, '/admin', '/admin/unknown']) {
        expect(isAdminPathAllowed(path, p)).toBe(false);
      }
    }
  });

  it('gives Gold Review to the Owner only, never to a Case Manager', () => {
    const caseManager = profile({ ops_roles: ['approver'] });
    expect(isAdminPathAllowed('/admin/departments/gold_review', caseManager)).toBe(false);
    expect(isAdminPathAllowed('/admin/departments/gold_review', qc)).toBe(false);
    expect(isAdminPathAllowed('/admin/departments/gold_review', owner)).toBe(true);
  });

  it('shows an unmapped account only the no-access notice and settings', () => {
    expect(isAdminPathAllowed('/admin/departments/operations', unmapped)).toBe(true);
    expect(isAdminPathAllowed('/admin/departments/intake', unmapped)).toBe(false);
    expect(isAdminPathAllowed('/admin/journey/m1', unmapped)).toBe(false);
    expect(isAdminPathAllowed('/admin/dashboard', unmapped)).toBe(false);
    expect(isAdminPathAllowed('/admin/settings', unmapped)).toBe(true);
  });
});
