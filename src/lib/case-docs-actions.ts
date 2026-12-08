import { supabase } from './supabase';

export interface CaseDocumentReview {
  id: string;
  matter_id: string;
  document_version_id: string;
  reviewer_id: string | null;
  outcome: 'pass' | 'fail';
  checks: Record<string, boolean>;
  comments: string | null;
  issues: string | null;
  same_person_as_preparer: boolean;
  reviewed_at: string | null;
}

export interface CaseDocumentVersion {
  id: string;
  document_id: string;
  matter_id: string;
  version_no: number;
  reference: string;
  version_note: string | null;
  prepared_by: string | null;
  prepared_at: string | null;
  status: 'draft' | 'ready_for_qc' | 'qc_passed' | 'qc_failed' | 'rejected' | 'superseded';
  reviews: CaseDocumentReview[];
}

export interface CaseDocument {
  id: string;
  matter_id: string;
  name: string;
  form_code: string | null;
  created_by: string | null;
  created_at: string | null;
  versions: CaseDocumentVersion[];
}

export interface CaseDocumentData {
  documents: CaseDocument[];
  identities: Record<string, { display_name: string; email: string }>;
}

export const QC_CHECKS = [
  { key: 'client_details', label: 'Correct client details' },
  { key: 'service_and_package', label: 'Correct service and package' },
  { key: 'required_documents', label: 'Required documents included' },
  { key: 'matches_source', label: 'Information matches source records' },
  { key: 'formatting_complete', label: 'Formatting and completeness' },
  { key: 'no_unresolved_issues', label: 'No unresolved preparation issues' },
] as const;

function raise(error: { message?: string } | null, fallback: string): void {
  if (error) throw new Error(error.message || fallback);
}

export async function fetchCaseDocuments(matterId: string): Promise<CaseDocumentData> {
  const [documentsResult, versionsResult, reviewsResult] = await Promise.all([
    supabase.from('case_documents')
      .select('id,matter_id,name,form_code,created_by,created_at')
      .eq('matter_id', matterId)
      .order('created_at', { ascending: true }),
    supabase.from('case_document_versions')
      .select('id,document_id,matter_id,version_no,reference,version_note,prepared_by,prepared_at,status')
      .eq('matter_id', matterId)
      .order('version_no', { ascending: false }),
    supabase.from('case_qc_reviews')
      .select('id,matter_id,document_version_id,reviewer_id,outcome,checks,comments,issues,same_person_as_preparer,reviewed_at')
      .eq('matter_id', matterId)
      .order('reviewed_at', { ascending: false }),
  ]);
  raise(documentsResult.error, 'Could not load case documents.');
  raise(versionsResult.error, 'Could not load document versions.');
  raise(reviewsResult.error, 'Could not load QC reviews.');

  const reviews = (reviewsResult.data ?? []) as CaseDocumentReview[];
  const reviewsByVersion = new Map<string, CaseDocumentReview[]>();
  for (const review of reviews) {
    const group = reviewsByVersion.get(review.document_version_id) ?? [];
    group.push(review);
    reviewsByVersion.set(review.document_version_id, group);
  }
  const versions = (versionsResult.data ?? []).map((row) => ({
    ...(row as Omit<CaseDocumentVersion, 'reviews'>),
    reviews: reviewsByVersion.get(row.id) ?? [],
  }));
  const versionsByDocument = new Map<string, CaseDocumentVersion[]>();
  for (const version of versions) {
    const group = versionsByDocument.get(version.document_id) ?? [];
    group.push(version);
    versionsByDocument.set(version.document_id, group);
  }
  const documents = (documentsResult.data ?? []).map((row) => ({
    ...(row as Omit<CaseDocument, 'versions'>),
    versions: versionsByDocument.get(row.id) ?? [],
  }));

  const userIds = new Set<string>();
  for (const document of documents) if (document.created_by) userIds.add(document.created_by);
  for (const version of versions) if (version.prepared_by) userIds.add(version.prepared_by);
  for (const review of reviews) if (review.reviewer_id) userIds.add(review.reviewer_id);
  const identities: CaseDocumentData['identities'] = {};
  if (userIds.size > 0) {
    const { data, error } = await supabase.from('staff_ops_roles')
      .select('user_id,email,display_name')
      .in('user_id', Array.from(userIds));
    raise(error, 'Could not load staff names for document history.');
    for (const person of data ?? []) {
      identities[person.user_id] = {
        display_name: person.display_name || person.email,
        email: person.email,
      };
    }
  }
  return { documents, identities };
}

export async function addCaseDocument(matterId: string, name: string, formCode: string): Promise<void> {
  const { error } = await supabase.rpc('add_case_document', {
    p_matter_id: matterId,
    p_name: name.trim(),
    p_form_code: formCode.trim() || null,
  });
  raise(error, 'Could not add the case document.');
}

export async function addDocumentVersion(documentId: string, reference: string, note: string): Promise<void> {
  const { error } = await supabase.rpc('add_document_version', {
    p_document_id: documentId,
    p_reference: reference.trim(),
    p_note: note.trim() || null,
  });
  raise(error, 'Could not add the document version.');
}

export async function markVersionReadyForQc(versionId: string): Promise<void> {
  const { error } = await supabase.rpc('mark_version_ready_for_qc', { p_version_id: versionId });
  raise(error, 'Could not mark the version ready for QC.');
}

export async function submitQcReview(params: {
  versionId: string;
  outcome: 'pass' | 'fail';
  checks: Record<string, boolean>;
  comments: string;
  issues: string;
}): Promise<void> {
  const { error } = await supabase.rpc('submit_qc_review', {
    p_version_id: params.versionId,
    p_outcome: params.outcome,
    p_checks: params.checks,
    p_comments: params.comments.trim() || null,
    p_issues: params.issues.trim() || null,
  });
  raise(error, 'Could not submit the QC review.');
}
