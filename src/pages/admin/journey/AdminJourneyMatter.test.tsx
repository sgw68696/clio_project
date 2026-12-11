import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminDataProvider } from '../context/AdminDataContext';
import type { AdminJourneyData } from '@/lib/admin-journey-actions';
import AdminJourneyMatter from './[matterId]';

const mocks = vi.hoisted(() => ({
  advanceCase: vi.fn(),
  fetchCaseWorkflow: vi.fn(),
  fetchCaseWorkflowDetail: vi.fn(),
  loadAdminClientDirectory: vi.fn(),
  loadAdminConversations: vi.fn(),
  loadAdminJourneyData: vi.fn(),
  fetchAdminCallbackRequests: vi.fn(),
}));

vi.mock('@/lib/admin-journey-actions', () => ({
  loadAdminClientDirectory: mocks.loadAdminClientDirectory,
  loadAdminConversations: mocks.loadAdminConversations,
  loadAdminJourneyData: mocks.loadAdminJourneyData,
}));

vi.mock('@/lib/admin-requests', () => ({
  fetchAdminCallbackRequests: mocks.fetchAdminCallbackRequests,
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'owner-1' } }),
}));

vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({
    profile: { access_level: 'owner' },
    isOwner: true,
    isOpsManager: false,
    loading: false,
  }),
}));

vi.mock('@/lib/case-docs-actions', () => ({
  addCaseDocument: vi.fn(),
  markVersionReadyForQc: vi.fn(),
}));

vi.mock('@/lib/department-actions', () => ({
  OPS_STATE_LABELS: { released: 'Released to client', completed: 'Completed' },
  addInternalNote: vi.fn(),
  advanceCase: mocks.advanceCase,
  allowedTransitions: () => [
    { to: 'completed', label: 'Mark completed', needsNote: false, tone: 'forward' },
  ],
  fetchCaseWorkflow: mocks.fetchCaseWorkflow,
  fetchCaseWorkflowDetail: mocks.fetchCaseWorkflowDetail,
  openVersionFile: vi.fn(),
  releaseCase: vi.fn(),
  revokeRelease: vi.fn(),
  setDocumentRequired: vi.fn(),
  startCaseWorkflow: vi.fn(),
  submitGoldReview: vi.fn(),
  uploadDocumentVersion: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => ({
      'adminJourney.refresh': 'Refresh Journey',
      'journey.stage.wishGranted': 'Wish Granted',
    }[key] ?? key),
    i18n: { language: 'en' },
  }),
}));

vi.mock('./JourneyActions', () => ({ default: () => null }));
vi.mock('./CaseAssignmentSection', () => ({ default: () => null }));
vi.mock('./IntakeTranscripts', () => ({ default: () => null }));

const matter = {
  id: 'matter-1',
  workflow_version: 2,
  matter_type: 'trust',
  service_name: 'Living Trust',
  service_tier: null,
  intake_url: null,
  intake_submitted_at: null,
  fw001_requested: null,
  shopify_order_id: null,
  clio_matter_id: null,
  created_at: '2026-12-01T10:00:00.000Z',
  clients: {
    user_id: 'client-1',
    email: 'client@example.test',
    display_name: 'Client',
    first_name: 'Client',
    last_name: 'Example',
    phone: null,
    preferred_language: 'en',
  },
};

function journeyData(stages: AdminJourneyData['stages']): AdminJourneyData {
  return {
    matters: [matter],
    stages,
    missing: [],
    error: null,
    warning: null,
  };
}

describe('AdminJourneyMatter workflow refresh', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.loadAdminClientDirectory.mockResolvedValue({ rows: [], error: null, warning: null });
    mocks.loadAdminConversations.mockResolvedValue({ rows: [], error: null });
    mocks.fetchAdminCallbackRequests.mockResolvedValue([]);
    mocks.fetchCaseWorkflow.mockResolvedValue({
      workflow_version: 2,
      ops_state: 'released',
      ops_state_changed_at: null,
    });
    mocks.fetchCaseWorkflowDetail.mockResolvedValue({
      documents: [],
      versions: {},
      releases: [],
      notes: [],
      caseRoles: [],
    });
    mocks.advanceCase.mockResolvedValue(undefined);
  });

  it('fetches again after a workflow action and renders the new stage', async () => {
    const initialData = journeyData([]);
    const updatedData = journeyData([{
      id: 'stage-wish-granted',
      matter_id: matter.id,
      stage: 'Wish Granted',
      status: 'completed',
      details: {},
      entered_at: '2026-12-10T10:00:00.000Z',
      exited_at: null,
      notes: null,
      updated_by: 'owner-1',
    }]);
    let resolveConcurrentRefresh!: (data: AdminJourneyData) => void;
    mocks.loadAdminJourneyData
      .mockResolvedValueOnce(initialData)
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolveConcurrentRefresh = resolve;
      }))
      .mockResolvedValueOnce(updatedData);

    render(
      <MemoryRouter initialEntries={['/admin/journey/matter-1']}>
        <AdminDataProvider>
          <Routes>
            <Route path="/admin/journey/:matterId" element={<AdminJourneyMatter />} />
          </Routes>
        </AdminDataProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('1 of 9 stages complete')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh Journey' }));
    await waitFor(() => expect(mocks.loadAdminJourneyData).toHaveBeenCalledTimes(2));

    fireEvent.click(screen.getByRole('tab', { name: 'Internal Operations' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Mark completed' }));
    await waitFor(() => expect(mocks.advanceCase).toHaveBeenCalledWith(matter.id, 'completed', ''));
    await waitFor(() => expect(mocks.fetchCaseWorkflow).toHaveBeenCalledTimes(2));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Mark completed' }).hasAttribute('disabled')).toBe(true);
    });

    await act(async () => {
      resolveConcurrentRefresh(initialData);
    });

    await waitFor(() => expect(mocks.loadAdminJourneyData).toHaveBeenCalledTimes(3));
    fireEvent.click(screen.getByRole('tab', { name: 'Journey Detail' }));
    expect(await screen.findByText('9 of 9 stages complete')).toBeTruthy();

    const recordedWishGranted = screen.getAllByText('Wish Granted').find((element) =>
      element.closest('li')?.querySelector('svg')
    );
    expect(recordedWishGranted).toBeTruthy();
  });
});
