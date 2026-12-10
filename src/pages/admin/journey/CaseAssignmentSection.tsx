import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ClipboardCheck,
  CirclePlus,
  Clock3,
  Loader2,
  Pencil,
  Save,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { useOpsRoles } from '@/hooks/useOpsRoles';
import { normalizeServiceTier } from '@/lib/service-tier';
import CaseDocumentsQc from './CaseDocumentsQc';
import {
  addCaseTask,
  assignCaseRole,
  CASE_TASK_CATEGORIES,
  fetchCaseAssignments,
  fetchCaseChecklist,
  generateCaseTasks,
  listOpsStaff,
  updateCaseTask,
  unassignCaseRole,
  type CaseChecklistData,
  type CaseAssignmentHistoryRow,
  type CaseOpsRole,
  type CaseTaskCategory,
  type CaseTaskPatch,
  type CaseTaskRow,
  type CaseTaskStatus,
  type OpsStaffOption,
} from '@/lib/case-ops-actions';
import Modal from './Modal';

const ROLE_ORDER: CaseOpsRole[] = ['intake_agent', 'preparer', 'qc_reviewer', 'approver'];
const ROLE_LABEL: Record<CaseOpsRole, string> = {
  intake_agent: 'Intake Agent',
  preparer: 'Preparer',
  qc_reviewer: 'QC Reviewer',
  approver: 'Approver',
};

function roleForChecklistCategory(category: CaseTaskCategory): CaseOpsRole {
  if (category === 'Intake') return 'intake_agent';
  if (category === 'Preparation') return 'preparer';
  if (category === 'QC') return 'qc_reviewer';
  return 'approver';
}

function dateTime(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
}

interface CaseAssignmentSectionProps {
  matterId: string;
  defaultOpen?: boolean;
}

export default function CaseAssignmentSection({ matterId, defaultOpen = false }: CaseAssignmentSectionProps) {
  const { roles: myOpsRoles, loading: rolesLoading, error: rolesError } = useOpsRoles();
  const { isOwner, isOpsManager } = usePermissions();
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<CaseAssignmentHistoryRow[]>([]);
  const [staffOptions, setStaffOptions] = useState<OpsStaffOption[]>([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [editingRole, setEditingRole] = useState<CaseOpsRole | null>(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const hasFullAccess = isOwner || isOpsManager;
  const isAssignedCaseManager = assignments.some((row) =>
    row.is_active && row.role === 'approver' && row.user_id === user?.id,
  );
  const canManage = hasFullAccess || (myOpsRoles.includes('approver') && isAssignedCaseManager);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAssignments(await fetchCaseAssignments(matterId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load case assignments.');
    } finally {
      setLoading(false);
    }
  }, [matterId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const activeByRole = useMemo(() => {
    const active: Partial<Record<CaseOpsRole, CaseAssignmentHistoryRow>> = {};
    for (const assignment of assignments) {
      if (assignment.is_active && !active[assignment.role]) active[assignment.role] = assignment;
    }
    return active;
  }, [assignments]);
  const preparerAndReviewerMatch = Boolean(
    activeByRole.preparer?.user_id &&
    activeByRole.preparer.user_id === activeByRole.qc_reviewer?.user_id,
  );

  const startEditing = async (role: CaseOpsRole) => {
    setEditingRole(role);
    setSelectedUserId(activeByRole[role]?.user_id ?? '');
    setNotes(activeByRole[role]?.notes ?? '');
    setStaffOptions([]);
    setStaffLoading(true);
    setError(null);
    setNotice(null);
    try {
      setStaffOptions(await listOpsStaff(role));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load eligible staff.');
    } finally {
      setStaffLoading(false);
    }
  };

  const save = async () => {
    if (!editingRole || !selectedUserId) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await assignCaseRole({
        matterId,
        role: editingRole,
        userId: selectedUserId,
        notes,
      });
      const savedRole = editingRole;
      setEditingRole(null);
      setNotice(`${ROLE_LABEL[savedRole]} assignment saved.`);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not assign this case role.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (role: CaseOpsRole) => {
    const current = activeByRole[role];
    if (!current) return;
    if (!window.confirm(`Remove ${ROLE_LABEL[role]} assignment for ${current.assignee_name}?`)) return;

    setRemoving(true);
    setError(null);
    setNotice(null);
    try {
      await unassignCaseRole(matterId, role);
      setEditingRole(null);
      setNotice(`${ROLE_LABEL[role]} assignment removed.`);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove this case assignment.');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <details open={defaultOpen} className="group rounded-xl border border-gray-100 bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3.5 hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#00cfff]/15 text-[#0086a0]">
            <ClipboardCheck className="h-4 w-4" />
          </span>
          <span>
            <span className="block text-sm font-black text-gray-900">Internal Operations</span>
            <span className="mt-0.5 block text-xs text-gray-500">Private staff assignments and history</span>
          </span>
        </span>
        <ChevronDown className="h-4 w-4 flex-shrink-0 text-gray-500 transition-transform group-open:rotate-180" />
      </summary>

      <div className="flex flex-col gap-4 border-t border-gray-100 p-4">
        <div>
          <h2 className="text-sm font-black text-gray-900">Case Assignment</h2>
          <p className="mt-0.5 text-xs text-gray-500">Assign operational staff to this case. Only an approver can change assignments.</p>
        </div>

        {preparerAndReviewerMatch && (
          <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm leading-relaxed text-amber-800">
            The same person is Preparer and QC Reviewer on this case. QC is not independent. Allowed for now; note the reason in the assignment note.
          </p>
        )}

        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">{notice}</p>}
        {rolesError && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">Your operational permissions could not be loaded. Assignment controls are unavailable.</p>}

        {loading ? (
          <div className="flex items-center gap-2 py-4 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading assignments…
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-4">
            {ROLE_ORDER.map((role) => {
              const current = activeByRole[role];
              const isEditing = editingRole === role;
              return (
                <article key={role} className="flex flex-col gap-3 rounded-xl border border-gray-200 p-3.5">
                  <div>
                    <p className="text-xs font-black uppercase tracking-wider text-gray-500">{ROLE_LABEL[role]}</p>
                    <p className="mt-1 font-bold text-gray-900">{current?.assignee_name ?? 'Unassigned'}</p>
                    {current?.assignee_email && <p className="break-all text-xs text-gray-500">{current.assignee_email}</p>}
                  </div>

                  {canManage && !rolesLoading && !isEditing && (role !== 'approver' || hasFullAccess) && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void startEditing(role)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-gray-800"
                      >
                        <UserPlus className="h-3.5 w-3.5" /> {current ? 'Change' : 'Assign'}
                      </button>
                      {current && (
                        <button
                          type="button"
                          onClick={() => void remove(role)}
                          disabled={removing}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          {removing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserMinus className="h-3.5 w-3.5" />}
                          Remove
                        </button>
                      )}
                    </div>
                  )}

                  {canManage && !hasFullAccess && role === 'approver' && !isEditing && (
                    <p className="text-xs text-gray-500">Only the Owner or Operations Manager can assign the Case Manager.</p>
                  )}

                  {isEditing && (editingRole !== 'approver' || hasFullAccess) && (
                    <div className="flex flex-col gap-2.5 border-t border-gray-100 pt-3">
                      <label className="flex flex-col gap-1">
                        <span className="text-xs font-bold text-gray-600">Eligible staff</span>
                        <select
                          value={selectedUserId}
                          onChange={(event) => setSelectedUserId(event.target.value)}
                          disabled={staffLoading || saving}
                          className="min-w-0 rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#009ab8]/40"
                        >
                          <option value="">Select staff member</option>
                          {staffOptions.map((staff) => (
                            <option key={staff.user_id} value={staff.user_id}>
                              {staff.display_name} · {staff.email}
                            </option>
                          ))}
                        </select>
                      </label>
                      {staffLoading && <p className="text-xs text-gray-500">Loading eligible staff…</p>}
                      <label className="flex flex-col gap-1">
                        <span className="text-xs font-bold text-gray-600">Optional note</span>
                        <textarea
                          value={notes}
                          onChange={(event) => setNotes(event.target.value)}
                          rows={2}
                          maxLength={2000}
                          disabled={saving}
                          className="resize-y rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#009ab8]/40"
                        />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void save()}
                          disabled={saving || staffLoading || !selectedUserId}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#009ab8] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#007a94] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                          Save assignment
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingRole(null)}
                          disabled={saving}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-50"
                        >
                          <X className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {!canManage && !rolesLoading && !rolesError && (
          <p className="text-xs text-gray-500">Read-only view. The assigned Case Manager, Owner, or Operations Manager can manage case assignments.</p>
        )}

        <details className="group/history rounded-lg border border-gray-200">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-xs font-black text-gray-700 hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
            <span>Assignment history</span>
            <ChevronDown className="h-3.5 w-3.5 transition-transform group-open/history:rotate-180" />
          </summary>
          {assignments.length === 0 ? (
            <p className="border-t border-gray-100 px-3 py-3 text-xs text-gray-500">No assignment history yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100 border-t border-gray-100">
              {assignments.map((row) => (
                <li key={row.id} className="grid gap-1 px-3 py-3 text-xs sm:grid-cols-[140px_minmax(0,1fr)_minmax(0,1fr)] sm:gap-3">
                  <span className="font-black text-gray-700">{ROLE_LABEL[row.role]}{row.is_active ? ' · Active' : ' · Ended'}</span>
                  <span className="min-w-0 text-gray-700">
                    <span className="block font-semibold">{row.assignee_name}</span>
                    {row.assignee_email && <span className="block break-all text-gray-500">{row.assignee_email}</span>}
                    {row.notes && <span className="mt-1 block whitespace-pre-wrap text-gray-500">Note: {row.notes}</span>}
                  </span>
                  <span className="text-gray-500">
                    <span className="block">Assigned {dateTime(row.assigned_at)} by {row.assigned_by_name}</span>
                    {row.ended_at && <span className="mt-0.5 block">Ended {dateTime(row.ended_at)} by {row.ended_by_name}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </details>

        <OperationalChecklistBlock
          matterId={matterId}
          canManage={canManage}
          currentUserId={user?.id ?? null}
          assignments={assignments}
        />
        <CaseDocumentsQc matterId={matterId} />
      </div>
    </details>
  );
}

const TASK_STATUS_LABEL: Record<CaseTaskStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  blocked: 'Blocked',
  done: 'Done',
  cancelled: 'Cancelled',
};

const TASK_STATUS_CLASS: Record<CaseTaskStatus, string> = {
  not_started: 'bg-gray-100 text-gray-600',
  in_progress: 'bg-sky-50 text-sky-700',
  blocked: 'bg-amber-50 text-amber-800',
  done: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-gray-100 text-gray-400',
};

interface TaskDraft {
  title: string;
  category: CaseTaskCategory;
  status: CaseTaskStatus;
  ownerUserId: string;
  dueDate: string;
  blockerNote: string;
  completionNote: string;
  evidenceRef: string;
}

type ChecklistModalState =
  | { kind: 'add' }
  | { kind: 'edit'; task: CaseTaskRow }
  | null;

interface OperationalChecklistProps {
  matterId: string;
  canManage: boolean;
  currentUserId: string | null;
  assignments: CaseAssignmentHistoryRow[];
}

function displayDate(value: string | null): string {
  if (!value) return '—';
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function isOverdue(dueDate: string | null, status: CaseTaskStatus): boolean {
  if (!dueDate || status === 'done' || status === 'cancelled') return false;
  const due = new Date(`${dueDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return !Number.isNaN(due.getTime()) && due < today;
}

function eventFieldLabel(key: string): string {
  return key.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function eventValue(key: string, value: unknown, identities: CaseChecklistData['identities']): string {
  if (value === null || value === undefined || value === '') return '—';
  if ((key.endsWith('_user_id') || key === 'completed_by') && typeof value === 'string') {
    const person = identities[value];
    return person?.display_name || person?.email || value;
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function eventDetails(event: CaseChecklistData['events'][number], identities: CaseChecklistData['identities']): string[] {
  const details = event.details ?? {};
  if (event.event_type === 'checklist_generated') {
    return [`${String(details.created_count ?? 0)} task(s) added for ${String(details.service_tier ?? 'the case package')}`];
  }
  if (event.event_type === 'task_created') {
    const title = typeof details.title === 'string' ? details.title : 'Checklist task';
    return [`Created “${title}”${details.category ? ` in ${String(details.category)}` : ''}`];
  }

  const before = (details.before && typeof details.before === 'object' ? details.before : {}) as Record<string, unknown>;
  const after = (details.after && typeof details.after === 'object' ? details.after : {}) as Record<string, unknown>;
  const changed = Array.isArray(details.changed_fields)
    ? details.changed_fields.filter((field): field is string => typeof field === 'string')
    : Object.keys(after);
  return changed.map((field) =>
    `${eventFieldLabel(field)}: ${eventValue(field, before[field], identities)} → ${eventValue(field, after[field], identities)}`,
  );
}

function OperationalChecklistBlock({
  matterId,
  canManage,
  currentUserId,
  assignments,
}: OperationalChecklistProps) {
  const [data, setData] = useState<CaseChecklistData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modal, setModal] = useState<ChecklistModalState>(null);
  const [draft, setDraft] = useState<TaskDraft | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchCaseChecklist(matterId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load the operational checklist.');
    } finally {
      setLoading(false);
    }
  }, [matterId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const closeModal = useCallback(() => {
    if (!saving) setModal(null);
  }, [saving]);

  const openAdd = () => {
    setError(null);
    setNotice(null);
    setModal({ kind: 'add' });
    setDraft({
      title: '', category: 'Intake', status: 'not_started',
      ownerUserId: assignments.find((assignment) => assignment.is_active && assignment.role === 'intake_agent')?.user_id ?? '', dueDate: '',
      blockerNote: '', completionNote: '', evidenceRef: '',
    });
  };

  const openEdit = (task: CaseTaskRow) => {
    setError(null);
    setNotice(null);
    setModal({ kind: 'edit', task });
    setDraft({
      title: task.title,
      category: task.category,
      status: task.status,
      ownerUserId: task.owner_user_id ?? '',
      dueDate: task.due_date ?? '',
      blockerNote: task.blocker_note ?? '',
      completionNote: task.completion_note ?? '',
      evidenceRef: task.evidence_ref ?? '',
    });
  };

  const runGenerate = async () => {
    setGenerating(true);
    setError(null);
    setNotice(null);
    try {
      const count = await generateCaseTasks(matterId);
      setNotice(count === 0 ? 'Checklist is up to date; no new template items were added.' : `${count} checklist item(s) added.`);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not generate the operational checklist.');
    } finally {
      setGenerating(false);
    }
  };

  const canSetDone = (task: CaseTaskRow): boolean =>
    canManage || !task.required_role || assignments.some((assignment) =>
      assignment.is_active && assignment.role === task.required_role && assignment.user_id === currentUserId,
    );

  const assignedOwnerForCategory = (category: CaseTaskCategory) => assignments.find((assignment) =>
    assignment.is_active && assignment.role === roleForChecklistCategory(category),
  );

  const saveDraft = async () => {
    if (!draft || !modal) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      if (modal.kind === 'add') {
        if (!draft.title.trim()) throw new Error('Task title is required.');
        await addCaseTask({
          matterId,
          title: draft.title,
          category: draft.category,
          ownerUserId: draft.ownerUserId || null,
          dueDate: draft.dueDate || null,
        });
        setModal(null);
        setNotice('Checklist task added.');
      } else {
        if (draft.status === 'blocked' && !draft.blockerNote.trim()) {
          throw new Error('Add a blocker note before setting this task to Blocked.');
        }
        if (draft.status === 'cancelled' && !draft.completionNote.trim()) {
          throw new Error('Add a cancellation reason in the completion note before cancelling this task.');
        }
        const task = modal.task;
        const patch: CaseTaskPatch = {};
        if (draft.status !== task.status) patch.status = draft.status;
        if ((draft.ownerUserId || null) !== task.owner_user_id) patch.owner_user_id = draft.ownerUserId || null;
        if ((draft.dueDate || null) !== task.due_date) patch.due_date = draft.dueDate || null;
        if ((draft.blockerNote || null) !== task.blocker_note) patch.blocker_note = draft.blockerNote || null;
        if ((draft.completionNote || null) !== task.completion_note) patch.completion_note = draft.completionNote || null;
        if ((draft.evidenceRef || null) !== task.evidence_ref) patch.evidence_ref = draft.evidenceRef || null;
        if (Object.keys(patch).length === 0) {
          setModal(null);
          return;
        }
        await updateCaseTask(task.id, patch);
        setModal(null);
        setNotice('Checklist task updated.');
      }
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save checklist task changes.');
    } finally {
      setSaving(false);
    }
  };

  const progressTasks = (data?.tasks ?? []).filter((task) => task.status !== 'cancelled');
  const doneCount = progressTasks.filter((task) => task.status === 'done').length;
  const fw001Label = data?.fw001Requested === true
    ? 'Requested'
    : data?.fw001Requested === false
      ? 'Declined'
      : 'Not answered yet';
  const canEditTasks = canManage || assignments.some((assignment) =>
    assignment.is_active && assignment.user_id === currentUserId,
  );
  const missingChecklistRoles = (['intake_agent', 'preparer', 'qc_reviewer', 'approver'] as CaseOpsRole[])
    .filter((role) => !assignments.some((assignment) => assignment.is_active && assignment.role === role));

  return (
    <section className="flex flex-col gap-3 border-t border-gray-200 pt-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h3 className="text-sm font-black text-gray-900">Operational Checklist</h3>
          <p className="mt-0.5 text-xs text-gray-500">
            Package: {normalizeServiceTier(data?.serviceTier) ?? data?.serviceTier ?? 'Unknown'}
            <span className="mx-1.5 text-gray-300">·</span>
            FW-001: {loading ? 'Loading…' : fw001Label}
          </p>
          {data && data.fw001Requested == null && (
            <p className="mt-1 text-xs text-gray-500">If the client answers later, generate the checklist again to add any FW-001 items.</p>
          )}
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void runGenerate()}
              disabled={generating || loading || missingChecklistRoles.length > 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#009ab8] px-3 py-2 text-xs font-black text-white hover:bg-[#007a94] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ClipboardCheck className="h-3.5 w-3.5" />}
              Generate checklist
            </button>
            <button
              type="button"
              onClick={openAdd}
              disabled={loading || missingChecklistRoles.length > 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <CirclePlus className="h-3.5 w-3.5" /> Add task
            </button>
          </div>
        )}
        {canManage && missingChecklistRoles.length > 0 && (
          <p className="text-xs text-amber-700">
            Assign an Intake Agent, Preparer, QC Reviewer, and Case Manager in the section above before generating the checklist.
          </p>
        )}
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}

      {loading ? (
        <div className="flex items-center gap-2 py-4 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading checklist…</div>
      ) : data && (
        <>
          <div className="flex items-center gap-2 text-xs font-bold text-gray-600">
            <span>{doneCount} of {progressTasks.length} complete</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
              <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${progressTasks.length ? (doneCount / progressTasks.length) * 100 : 0}%` }} />
            </span>
          </div>

          {data.tasks.length === 0 ? (
            <p className="rounded-lg border border-dashed border-gray-200 px-3 py-5 text-center text-sm text-gray-500">No checklist items yet. An approver can generate the package checklist.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {CASE_TASK_CATEGORIES.map((category) => {
                const tasks = data.tasks.filter((task) => task.category === category);
                if (tasks.length === 0) return null;
                return (
                  <section key={category} className="overflow-hidden rounded-lg border border-gray-200">
                    <h4 className="border-b border-gray-100 bg-gray-50 px-3 py-2 text-xs font-black uppercase tracking-wider text-gray-600">{category}</h4>
                    <ul className="divide-y divide-gray-100">
                      {tasks.map((task) => {
                        const owner = task.owner_user_id ? data.identities[task.owner_user_id] : null;
                        const completedBy = task.completed_by ? data.identities[task.completed_by] : null;
                        return (
                          <li key={task.id} className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className={`font-semibold ${task.status === 'cancelled' ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{task.title}</p>
                                <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${TASK_STATUS_CLASS[task.status]}`}>{TASK_STATUS_LABEL[task.status]}</span>
                              </div>
                              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
                                <span>Owner: {owner?.display_name || owner?.email || 'Unassigned'}</span>
                                <span className={isOverdue(task.due_date, task.status) ? 'font-bold text-red-600' : ''}>
                                  Due: {displayDate(task.due_date)}{isOverdue(task.due_date, task.status) ? ' · Overdue' : ''}
                                </span>
                              </div>
                              {task.status === 'blocked' && task.blocker_note && (
                                <p className="mt-2 flex items-start gap-1.5 rounded-md bg-amber-50 px-2.5 py-2 text-xs text-amber-900"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />{task.blocker_note}</p>
                              )}
                              {task.evidence_ref && <p className="mt-1 break-all text-xs text-gray-500">Evidence reference: {task.evidence_ref}</p>}
                              {task.status === 'cancelled' && task.completion_note && <p className="mt-1 text-xs text-gray-500">Reason: {task.completion_note}</p>}
                              {task.status === 'done' && <p className="mt-1 text-xs text-gray-500">Completed by {completedBy?.display_name || completedBy?.email || '—'} · {task.completed_at ? new Date(task.completed_at).toLocaleString() : '—'}</p>}
                            </div>
                            {canEditTasks && (
                              <button type="button" onClick={() => openEdit(task)} className="inline-flex flex-shrink-0 items-center gap-1.5 self-start rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50">
                                <Pencil className="h-3.5 w-3.5" /> Edit
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}

          <details className="rounded-lg border border-gray-200">
            <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5 text-xs font-black text-gray-700 hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
              <span>Activity ({data.events.length})</span><Clock3 className="h-3.5 w-3.5" />
            </summary>
            {data.events.length === 0 ? (
              <p className="border-t border-gray-100 px-3 py-3 text-xs text-gray-500">No checklist activity yet.</p>
            ) : (
              <ul className="divide-y divide-gray-100 border-t border-gray-100">
                {data.events.map((event) => (
                  <li key={event.id} className="px-3 py-2.5 text-xs">
                    <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                      <span className="font-black text-gray-700">{eventFieldLabel(event.event_type)}</span>
                      <span className="text-gray-500">{new Date(event.created_at).toLocaleString()}</span>
                    </div>
                    <p className="mt-0.5 text-gray-600">By {event.actor_name}</p>
                    {eventDetails(event, data.identities).map((line, index) => <p key={`${event.id}-${index}`} className="mt-1 break-words text-gray-500">{line}</p>)}
                  </li>
                ))}
              </ul>
            )}
          </details>
        </>
      )}

      {modal && draft && (
        <Modal
          onClose={closeModal}
          title={modal.kind === 'add' ? 'Add checklist task' : 'Edit checklist task'}
        >
          <div className="flex flex-col gap-3">
            {modal.kind === 'add' && (
              <>
                <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Task title
                  <input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} maxLength={500} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900" />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Category
                  <select value={draft.category} onChange={(event) => {
                    const category = event.target.value as CaseTaskCategory;
                    setDraft({ ...draft, category, ownerUserId: assignedOwnerForCategory(category)?.user_id ?? '' });
                  }} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900">
                    {CASE_TASK_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </label>
                <p className="text-xs text-gray-600">Owner follows the case assignment above: <strong>{assignedOwnerForCategory(draft.category)?.assignee_name ?? 'Unassigned'}</strong>.</p>
              </>
            )}

            {modal.kind === 'edit' && (
              <>
                <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-800">{modal.task.title}</div>
                <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Status
                  <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as CaseTaskStatus })} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900">
                    {(Object.keys(TASK_STATUS_LABEL) as CaseTaskStatus[]).map((status) => {
                      const requiredRoleAssignee = canSetDone(modal.task);
                      const disabled = status === 'done' && !requiredRoleAssignee;
                      return <option key={status} value={status} disabled={disabled}>{TASK_STATUS_LABEL[status]}</option>;
                    })}
                  </select>
                </label>
                {modal.task.required_role && !canSetDone(modal.task) && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
                    Only the active {ROLE_LABEL[modal.task.required_role]} assigned to this case can mark this task Done.
                  </p>
                )}
                {modal.task.status === 'done' && !canManage && draft.status !== 'done' && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">Only an approver can move a completed task back to another status.</p>
                )}
                <p className="text-xs text-gray-600">Owner: <strong>{draft.ownerUserId ? data?.identities[draft.ownerUserId]?.display_name || data?.identities[draft.ownerUserId]?.email || 'Assigned staff' : 'Unassigned'}</strong>. Change the matching staff assignment above to move this checklist task.</p>
              </>
            )}

            <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Due date (optional)
              <input type="date" value={draft.dueDate} onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900" />
            </label>

            {modal.kind === 'edit' && (
              <>
                <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Blocker note
                  <textarea rows={2} value={draft.blockerNote} onChange={(event) => setDraft({ ...draft, blockerNote: event.target.value })} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900" />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Completion note / cancellation reason
                  <textarea rows={2} value={draft.completionNote} onChange={(event) => setDraft({ ...draft, completionNote: event.target.value })} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900" />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Evidence reference (link or location description)
                  <input value={draft.evidenceRef} onChange={(event) => setDraft({ ...draft, evidenceRef: event.target.value })} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900" />
                </label>
              </>
            )}

            {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setModal(null)} disabled={saving} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50">Cancel</button>
              <button
                type="button"
                onClick={() => void saveDraft()}
                disabled={saving || (modal.kind === 'add' && (!draft.title.trim() || !draft.ownerUserId)) || (modal.kind === 'edit' && modal.task.status === 'done' && draft.status !== 'done' && !canManage)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-xs font-bold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
