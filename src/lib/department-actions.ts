import { supabase } from './supabase';

// Department dashboards + case workflow (migrations 20261207120000 / 130000).
// Every permission here is a UI hint only. The database RPCs enforce it.

export type AccessLevel = 'owner' | 'ops_manager';
export type DeptRole = 'intake_agent' | 'preparer' | 'qc_reviewer' | 'approver';
export type OpsState = 'intake' | 'preparation' | 'qc' | 'gold_review' | 'released' | 'completed';
export type Department = 'operations' | 'intake' | 'preparation' | 'qc' | 'gold_review';

export interface StaffProfile {
  user_id: string | null;
  mfa_verified: boolean;
  access_level: AccessLevel | null;
  ops_roles: DeptRole[];
  is_disabled?: boolean;
}

export const DEPT_ROLE_LABELS: Record<DeptRole, string> = {
  intake_agent: 'Intake Agent',
  preparer: 'Preparer',
  qc_reviewer: 'QC Reviewer',
  approver: 'Case Manager',
};

export const OPS_STATE_LABELS: Record<OpsState, string> = {
  intake: 'Intake',
  preparation: 'Preparation',
  qc: 'Quality Control',
  gold_review: 'Genie Gold Review',
  released: 'Released to client',
  completed: 'Completed',
};

export const DEPARTMENTS: { key: Department; label: string; state: OpsState | null; role: DeptRole | null }[] = [
  { key: 'operations', label: 'Operations', state: null, role: null },
  { key: 'intake', label: 'Intake & Call Center', state: 'intake', role: 'intake_agent' },
  { key: 'preparation', label: 'Document Preparation', state: 'preparation', role: 'preparer' },
  { key: 'qc', label: 'Quality Control', state: 'qc', role: 'qc_reviewer' },
  { key: 'gold_review', label: 'Genie Gold Review', state: 'gold_review', role: 'approver' },
];

export function hasFullAccess(profile: StaffProfile | null): boolean {
  return profile?.access_level === 'owner' || profile?.access_level === 'ops_manager';
}

/** Departments whose dashboard the person may open (mirrors department_queue). */
export function visibleDepartments(profile: StaffProfile | null): Department[] {
  if (!profile?.mfa_verified || profile.is_disabled) return [];
  if (hasFullAccess(profile)) return DEPARTMENTS.map((d) => d.key);
  return DEPARTMENTS.filter((d) => d.role && profile.ops_roles.includes(d.role)).map((d) => d.key);
}

export interface CaseActor {
  isOwner: boolean;
  isOpsManager: boolean;
  /** Roles the person holds ON THIS CASE (active assignments). */
  caseRoles: DeptRole[];
}

export interface Transition {
  to: OpsState;
  label: string;
  needsNote: boolean;
  tone: 'forward' | 'back';
}

/** Moves the case UI offers this person. Mirrors advance_case() exactly. */
export function allowedTransitions(state: OpsState | null, actor: CaseActor): Transition[] {
  const full = actor.isOwner || actor.isOpsManager;
  const manager = full || actor.caseRoles.includes('approver');
  const has = (role: DeptRole) => actor.caseRoles.includes(role);
  switch (state) {
    case 'intake':
      return manager || has('intake_agent')
        ? [{ to: 'preparation', label: 'Hand to Preparation', needsNote: false, tone: 'forward' }] : [];
    case 'preparation':
      return manager || has('preparer')
        ? [{ to: 'qc', label: 'Send to QC', needsNote: false, tone: 'forward' }] : [];
    case 'qc':
      return manager || has('qc_reviewer')
        ? [
          { to: 'gold_review', label: 'Send to Genie Gold Review', needsNote: false, tone: 'forward' },
          { to: 'preparation', label: 'Return for correction', needsNote: true, tone: 'back' },
        ] : [];
    case 'gold_review':
      return actor.isOwner
        ? [{ to: 'preparation', label: 'Return for correction', needsNote: true, tone: 'back' }] : [];
    case 'released':
      return full ? [{ to: 'completed', label: 'Mark completed', needsNote: false, tone: 'forward' }] : [];
    default:
      return [];
  }
}

function raise(error: { message?: string } | null, fallback: string): void {
  if (error) throw new Error(error.message || fallback);
}

/** Thrown when my_staff_profile() does not exist: department migrations not deployed. */
export class StaffProfileUnavailableError extends Error {}

export async function fetchStaffProfile(): Promise<StaffProfile> {
  const { data, error } = await supabase.rpc('my_staff_profile');
  if (error && (error.code === 'PGRST202' || error.code === '42883')) {
    throw new StaffProfileUnavailableError('Department access is not set up on this database yet.');
  }
  raise(error, 'Could not load your staff permissions.');
  const profile = (data ?? {}) as Partial<StaffProfile>;
  return {
    user_id: profile.user_id ?? null,
    mfa_verified: profile.mfa_verified === true,
    access_level: profile.access_level ?? null,
    ops_roles: Array.isArray(profile.ops_roles) ? profile.ops_roles : [],
    is_disabled: profile.is_disabled === true,
  };
}

export interface QueueRow {
  matter_id: string;
  case_ref: string;
  client_label: string | null;
  service_name: string | null;
  service_tier: string | null;
  ops_state: OpsState;
  state_since: string | null;
  intake_agent_name: string | null;
  preparer_name: string | null;
  qc_reviewer_name: string | null;
  required_docs: number;
  docs_ready: number;
  docs_qc_passed: number;
  docs_approved: number;
  is_mine: boolean;
  can_open: boolean;
}

export async function fetchDepartmentQueue(department: Department): Promise<QueueRow[]> {
  const { data, error } = await supabase.rpc('department_queue', { p_department: department });
  raise(error, 'Could not load this department queue.');
  return ((data ?? []) as QueueRow[]).map((row) => ({
    ...row,
    required_docs: Number(row.required_docs),
    docs_ready: Number(row.docs_ready),
    docs_qc_passed: Number(row.docs_qc_passed),
    docs_approved: Number(row.docs_approved),
  }));
}

export interface CaseWorkflowInfo {
  workflow_version: number;
  ops_state: OpsState | null;
  ops_state_changed_at: string | null;
}

export async function fetchCaseWorkflow(matterId: string): Promise<CaseWorkflowInfo | null> {
  const { data, error } = await supabase
    .from('matters')
    .select('workflow_version,ops_state,ops_state_changed_at')
    .eq('id', matterId)
    .maybeSingle();
  raise(error, 'Could not load the case workflow.');
  return (data as CaseWorkflowInfo | null) ?? null;
}

export interface DocumentStatusRow {
  document_id: string;
  name: string;
  is_required: boolean;
  version_id: string | null;
  version_no: number | null;
  version_status: string | null;
  sha256: string | null;
  has_valid_approval: boolean;
  is_released: boolean;
}

export interface VersionFileRow {
  id: string;
  document_id: string;
  version_no: number;
  status: string;
  storage_path: string | null;
  file_name: string | null;
  sha256: string | null;
  prepared_by: string | null;
}

export interface ReleaseRow {
  id: string;
  document_version_id: string;
  released_at: string;
  revoked_at: string | null;
}

export interface InternalNoteRow {
  id: string;
  body: string;
  author_id: string;
  created_at: string;
}

export interface CaseWorkflowDetail {
  documents: DocumentStatusRow[];
  versions: Record<string, VersionFileRow>;
  releases: ReleaseRow[];
  notes: InternalNoteRow[];
  caseRoles: DeptRole[];
}

export async function fetchCaseWorkflowDetail(matterId: string, userId: string | null): Promise<CaseWorkflowDetail> {
  const [docs, versions, releases, notes, roles] = await Promise.all([
    supabase.rpc('case_document_status', { p_matter_id: matterId }),
    supabase.from('case_document_versions')
      .select('id,document_id,version_no,status,storage_path,file_name,sha256,prepared_by')
      .eq('matter_id', matterId),
    supabase.from('client_document_releases')
      .select('id,document_version_id,released_at,revoked_at')
      .eq('matter_id', matterId)
      .order('released_at', { ascending: false }),
    supabase.from('case_internal_notes')
      .select('id,body,author_id,created_at')
      .eq('matter_id', matterId)
      .order('created_at', { ascending: false }),
    userId
      ? supabase.from('case_assignments').select('role').eq('matter_id', matterId).eq('user_id', userId).eq('is_active', true)
      : Promise.resolve({ data: [], error: null }),
  ]);
  raise(docs.error, 'Could not load document status.');
  raise(versions.error, 'Could not load document versions.');
  raise(releases.error, 'Could not load releases.');
  raise(notes.error, 'Could not load internal notes.');
  raise(roles.error, 'Could not load your case roles.');
  const byId: Record<string, VersionFileRow> = {};
  for (const version of (versions.data ?? []) as VersionFileRow[]) byId[version.id] = version;
  return {
    documents: (docs.data ?? []) as DocumentStatusRow[],
    versions: byId,
    releases: (releases.data ?? []) as ReleaseRow[],
    notes: (notes.data ?? []) as InternalNoteRow[],
    caseRoles: ((roles.data ?? []) as { role: DeptRole }[]).map((row) => row.role),
  };
}

export async function startCaseWorkflow(matterId: string): Promise<void> {
  const { error } = await supabase.rpc('start_case_workflow', { p_matter_id: matterId });
  raise(error, 'Could not start the department workflow.');
}

export async function advanceCase(matterId: string, to: OpsState, note?: string): Promise<void> {
  const { error } = await supabase.rpc('advance_case', {
    p_matter_id: matterId, p_to_state: to, p_note: note?.trim() || null,
  });
  raise(error, 'Could not move the case.');
}

export async function setDocumentRequired(documentId: string, required: boolean): Promise<void> {
  const { error } = await supabase.rpc('set_document_required', { p_document_id: documentId, p_required: required });
  raise(error, 'Could not update the required flag.');
}

export const ALLOWED_UPLOAD_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export function validateUploadFile(file: { name: string; type: string; size: number }): string | null {
  if (!ALLOWED_UPLOAD_TYPES.includes(file.type) || !/\.(pdf|docx)$/i.test(file.name)) {
    return 'Upload a PDF or a Word (.docx) file.';
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) return 'Files must be between 1 byte and 25 MB.';
  return null;
}

/**
 * Upload a new version: reserve the path (RPC), upload into the private
 * insert-only bucket, then ask the server to hash the stored bytes.
 */
export async function uploadDocumentVersion(documentId: string, file: File, note: string): Promise<{ sha256: string }> {
  const invalid = validateUploadFile(file);
  if (invalid) throw new Error(invalid);
  const { data: reserved, error: reserveError } = await supabase.rpc('begin_version_upload', {
    p_document_id: documentId,
    p_file_name: file.name,
    p_mime_type: file.type,
    p_size_bytes: file.size,
    p_note: note.trim() || null,
  });
  raise(reserveError, 'Could not start the upload.');
  const { version_id: versionId, storage_path: path } = reserved as { version_id: string; storage_path: string };
  const { error: uploadError } = await supabase.storage
    .from('case-documents')
    .upload(path, file, { contentType: file.type, upsert: false });
  raise(uploadError, 'The file upload failed. The version stays a draft; upload a new version to retry.');
  const { data, error } = await supabase.functions.invoke('finalize-version-upload', { body: { version_id: versionId } });
  raise(error, 'The file was uploaded but could not be verified. Ask an admin to check the upload.');
  return data as { sha256: string };
}

/** 60-second link for staff review (storage RLS: case access only). */
export async function openVersionFile(storagePath: string): Promise<string> {
  const { data, error } = await supabase.storage.from('case-documents').createSignedUrl(storagePath, 60);
  raise(error, 'Could not open the file.');
  return data!.signedUrl;
}

export async function submitGoldReview(versionId: string, decision: 'approved' | 'rejected', sha256: string, note?: string): Promise<void> {
  const { error } = await supabase.rpc('submit_gold_review', {
    p_version_id: versionId, p_decision: decision, p_sha256: sha256, p_note: note?.trim() || null,
  });
  raise(error, 'Could not record the Gold Review decision.');
}

export async function releaseCase(matterId: string): Promise<number> {
  const { data, error } = await supabase.rpc('release_case', { p_matter_id: matterId });
  raise(error, 'Could not release the documents.');
  return Number(data ?? 0);
}

export async function revokeRelease(releaseId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc('revoke_release', { p_release_id: releaseId, p_reason: reason.trim() });
  raise(error, 'Could not revoke the release.');
}

export async function addInternalNote(matterId: string, body: string): Promise<void> {
  const { error } = await supabase.rpc('add_case_internal_note', { p_matter_id: matterId, p_body: body.trim() });
  raise(error, 'Could not save the note.');
}

export async function setOpsManagerAccess(email: string, active: boolean): Promise<void> {
  const { error } = await supabase.rpc('owner_set_staff_access', {
    p_email: email.trim(), p_access_level: 'ops_manager', p_active: active,
  });
  raise(error, 'Could not change Operations Manager access.');
}

// ── Client portal ──────────────────────────────────────────────
export interface ClientReleasedDocument {
  release_id: string;
  matter_id: string;
  document_name: string;
  version_no: number;
  file_name: string | null;
  released_at: string;
}

export async function fetchClientReleasedDocuments(): Promise<ClientReleasedDocument[]> {
  const { data, error } = await supabase.rpc('client_released_documents');
  raise(error, 'Could not load your documents.');
  return (data ?? []) as ClientReleasedDocument[];
}

export async function getClientDownloadUrl(releaseId: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke('client-document-download', { body: { release_id: releaseId } });
  raise(error, 'This document is not available.');
  return (data as { url: string }).url;
}
