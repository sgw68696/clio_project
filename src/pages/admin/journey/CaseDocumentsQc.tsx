import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Check, FileText, Loader2, Plus, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useOpsRoles } from '@/hooks/useOpsRoles';
import {
  addCaseDocument,
  addDocumentVersion,
  fetchCaseDocuments,
  markVersionReadyForQc,
  QC_CHECKS,
  submitQcReview,
  type CaseDocument,
  type CaseDocumentData,
  type CaseDocumentVersion,
} from '@/lib/case-docs-actions';
import { fetchCaseAssignments, type CaseAssignmentHistoryRow } from '@/lib/case-ops-actions';
import Modal from './Modal';

interface CaseDocumentsQcProps { matterId: string }

type DialogState =
  | { kind: 'document' }
  | { kind: 'version'; document: CaseDocument }
  | { kind: 'review'; version: CaseDocumentVersion }
  | null;

const STATUS_LABEL: Record<CaseDocumentVersion['status'], string> = {
  draft: 'Draft', ready_for_qc: 'Ready for QC', qc_passed: 'QC passed', qc_failed: 'QC failed', rejected: 'Rejected at Gold Review', superseded: 'Superseded',
};
const STATUS_CLASS: Record<CaseDocumentVersion['status'], string> = {
  draft: 'bg-gray-100 text-gray-700',
  ready_for_qc: 'bg-sky-50 text-sky-700',
  qc_passed: 'bg-emerald-50 text-emerald-700',
  qc_failed: 'bg-red-50 text-red-700',
  rejected: 'bg-red-50 text-red-700',
  superseded: 'bg-gray-100 text-gray-500',
};

function dateLabel(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

function personLabel(data: CaseDocumentData | null, userId: string | null): string {
  if (!userId) return 'Unknown';
  return data?.identities[userId]?.display_name || data?.identities[userId]?.email || userId;
}

function ReferenceValue({ reference }: { reference: string }) {
  if (reference.startsWith('https://')) {
    return <a href={reference} target="_blank" rel="noopener noreferrer" className="break-all text-[#007f9a] underline hover:text-[#005f73]">{reference}</a>;
  }
  return <span className="break-all text-gray-700">{reference}</span>;
}

export default function CaseDocumentsQc({ matterId }: CaseDocumentsQcProps) {
  const { user } = useAuth();
  const { roles, loading: rolesLoading, error: rolesError } = useOpsRoles();
  const [data, setData] = useState<CaseDocumentData | null>(null);
  const [assignments, setAssignments] = useState<CaseAssignmentHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [name, setName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [reference, setReference] = useState('');
  const [versionNote, setVersionNote] = useState('');
  const [checks, setChecks] = useState<Record<string, boolean>>(() => Object.fromEntries(QC_CHECKS.map(({ key }) => [key, false])));
  const [comments, setComments] = useState('');
  const [issues, setIssues] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextData, nextAssignments] = await Promise.all([
        fetchCaseDocuments(matterId),
        fetchCaseAssignments(matterId),
      ]);
      setData(nextData);
      setAssignments(nextAssignments);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load documents and QC history.');
    } finally {
      setLoading(false);
    }
  }, [matterId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const isApprover = roles.includes('approver');
  const isPreparer = assignments.some((row) => row.is_active && row.role === 'preparer' && row.user_id === user?.id);
  const isQcReviewer = assignments.some((row) => row.is_active && row.role === 'qc_reviewer' && row.user_id === user?.id);
  const canPrepare = isPreparer || isApprover;
  const allChecksTrue = QC_CHECKS.every(({ key }) => checks[key] === true);

  const resetDialog = () => {
    setDialog(null);
    setName(''); setFormCode(''); setReference(''); setVersionNote('');
    setChecks(Object.fromEntries(QC_CHECKS.map(({ key }) => [key, false])));
    setComments(''); setIssues(''); setError(null);
  };

  const runAction = async (action: () => Promise<void>, success: string) => {
    setSaving(true); setError(null); setNotice(null);
    try {
      await action();
      resetDialog();
      setNotice(success);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The action could not be completed.');
    } finally {
      setSaving(false);
    }
  };

  const openReview = (version: CaseDocumentVersion) => {
    setChecks(Object.fromEntries(QC_CHECKS.map(({ key }) => [key, false])));
    setComments(''); setIssues(''); setError(null); setDialog({ kind: 'review', version });
  };

  const dialogTitle = dialog?.kind === 'document' ? 'Add case document'
    : dialog?.kind === 'version' ? `Add version · ${dialog.document.name}`
      : 'QC review';

  return (
    <section className="flex flex-col gap-3 border-t border-gray-200 pt-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div>
          <h3 className="text-sm font-black text-gray-900">Documents &amp; QC</h3>
          <p className="mt-0.5 text-xs text-gray-500">References and version labels only; files remain in the approved secure location.</p>
        </div>
        {canPrepare && !rolesLoading && (
          <button type="button" onClick={() => { setError(null); setDialog({ kind: 'document' }); }} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-xs font-bold text-white hover:bg-gray-800">
            <Plus className="h-3.5 w-3.5" /> Add document
          </button>
        )}
      </div>

      {error && !dialog && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
      {rolesError && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">Your operational permissions could not be loaded. Action controls are unavailable.</p>}

      {loading ? (
        <div className="flex items-center gap-2 py-4 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading documents and QC history…</div>
      ) : !data?.documents.length ? (
        <p className="rounded-lg border border-dashed border-gray-200 px-3 py-4 text-sm text-gray-500">No documents have been added to this case.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {data.documents.map((document) => {
            const latest = document.versions[0];
            return (
              <article key={document.id} className="rounded-xl border border-gray-200 p-3.5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="h-4 w-4 text-[#0086a0]" />
                      <h4 className="font-bold text-gray-900">{document.name}</h4>
                      {document.form_code && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">{document.form_code}</span>}
                    </div>
                    {!latest ? <p className="mt-2 text-xs text-gray-500">No version added yet.</p> : (
                      <div className="mt-2 flex flex-col gap-1.5 text-xs">
                        <div className="flex flex-wrap items-center gap-2"><span className="font-bold text-gray-700">v{latest.version_no}</span><span className={`rounded-full px-2 py-0.5 font-bold ${STATUS_CLASS[latest.status]}`}>{STATUS_LABEL[latest.status]}</span></div>
                        <div className="break-words"><span className="font-semibold text-gray-500">Reference: </span><ReferenceValue reference={latest.reference} /></div>
                        <p className="text-gray-500">Prepared by {personLabel(data, latest.prepared_by)} · {dateLabel(latest.prepared_at)}</p>
                        {latest.reviews.some((review) => review.same_person_as_preparer) && (
                          <p role="status" className="mt-1 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800"><AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />Same person prepared and reviewed this version. QC is not independent.</p>
                        )}
                      </div>
                    )}
                  </div>
                  {canPrepare && !rolesLoading && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => { setError(null); setDialog({ kind: 'version', document }); }} className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50">Add new version</button>
                      {latest?.status === 'draft' && (
                        <button type="button" disabled={saving} onClick={() => void runAction(() => markVersionReadyForQc(latest.id), `Version v${latest.version_no} is ready for QC.`)} className="inline-flex items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-sky-800 disabled:opacity-50"><ShieldCheck className="h-3.5 w-3.5" /> Mark ready for QC</button>
                      )}
                    </div>
                  )}
                  {isQcReviewer && !rolesLoading && latest?.status === 'ready_for_qc' && (
                    <button type="button" onClick={() => openReview(latest)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#007f9a] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#00677d]"><Check className="h-3.5 w-3.5" /> Review QC</button>
                  )}
                </div>

                <details className="mt-3 rounded-lg border border-gray-200">
                  <summary className="cursor-pointer list-none px-3 py-2.5 text-xs font-black text-gray-700 hover:bg-gray-50 [&::-webkit-details-marker]:hidden">Version and QC history ({document.versions.length})</summary>
                  {!document.versions.length ? <p className="border-t border-gray-100 px-3 py-3 text-xs text-gray-500">No versions yet.</p> : (
                    <div className="flex flex-col divide-y divide-gray-100 border-t border-gray-100">
                      {document.versions.map((version) => (
                        <div key={version.id} className="flex flex-col gap-2 px-3 py-3 text-xs">
                          <div className="flex flex-wrap items-center gap-2"><span className="font-black text-gray-800">v{version.version_no}</span><span className={`rounded-full px-2 py-0.5 font-bold ${STATUS_CLASS[version.status]}`}>{STATUS_LABEL[version.status]}</span><span className="text-gray-500">Prepared {dateLabel(version.prepared_at)} by {personLabel(data, version.prepared_by)}</span></div>
                          <div><ReferenceValue reference={version.reference} /></div>
                          {version.version_note && <p className="whitespace-pre-wrap text-gray-600">Version note: {version.version_note}</p>}
                          {version.reviews.map((review) => (
                            <div key={review.id} className="rounded-lg bg-gray-50 px-3 py-2 text-gray-700">
                              <p className="font-bold">QC {review.outcome.toUpperCase()} · {personLabel(data, review.reviewer_id)} · {dateLabel(review.reviewed_at)}</p>
                              {review.comments && <p className="mt-1 whitespace-pre-wrap">Comments: {review.comments}</p>}
                              {review.issues && <p className="mt-1 whitespace-pre-wrap text-red-700">Issues: {review.issues}</p>}
                              {review.same_person_as_preparer && <p className="mt-1 font-semibold text-amber-800">Same person prepared and reviewed this version. QC is not independent.</p>}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </details>
              </article>
            );
          })}
        </div>
      )}

      {dialog && (
        <Modal title={dialogTitle ?? 'Case document'} onClose={resetDialog}>
          <div className="flex flex-col gap-3">
            {dialog.kind === 'document' && <>
              <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Document / form name<input autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength={250} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900" /></label>
              <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Form code (optional)<input value={formCode} onChange={(event) => setFormCode(event.target.value)} maxLength={80} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900" /></label>
              <button type="button" disabled={saving || !name.trim()} onClick={() => void runAction(() => addCaseDocument(matterId, name, formCode), 'Case document added.')} className="rounded-lg bg-gray-900 px-3 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Adding…' : 'Add document'}</button>
            </>}
            {dialog.kind === 'version' && <>
              <p className="text-xs leading-relaxed text-gray-600">Use this for any change or rework. A reference cannot be edited after saving.</p>
              <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Reference (link or secure location description)<textarea autoFocus rows={3} value={reference} onChange={(event) => setReference(event.target.value)} maxLength={1000} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900" /></label>
              <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Version note (optional)<textarea rows={2} value={versionNote} onChange={(event) => setVersionNote(event.target.value)} maxLength={2000} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900" /></label>
              <button type="button" disabled={saving || reference.trim().length < 3} onClick={() => void runAction(() => addDocumentVersion(dialog.document.id, reference, versionNote), 'New document version added as a draft.')} className="rounded-lg bg-gray-900 px-3 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Add new version'}</button>
            </>}
            {dialog.kind === 'review' && <>
              <p className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-700">Reviewing version v{dialog.version.version_no}: <ReferenceValue reference={dialog.version.reference} /></p>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-xs font-black text-gray-700">Review checks</legend>
                {QC_CHECKS.map(({ key, label }) => <label key={key} className="flex items-start gap-2 text-sm text-gray-700"><input type="checkbox" checked={checks[key]} onChange={(event) => setChecks((current) => ({ ...current, [key]: event.target.checked }))} className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#007f9a] focus:ring-[#007f9a]" />{label}</label>)}
              </fieldset>
              <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Comments (optional)<textarea rows={2} value={comments} onChange={(event) => setComments(event.target.value)} maxLength={4000} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900" /></label>
              <label className="flex flex-col gap-1 text-xs font-bold text-gray-600">Issues (required for Fail)<textarea rows={3} value={issues} onChange={(event) => setIssues(event.target.value)} maxLength={4000} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900" /></label>
              {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" disabled={saving || !issues.trim()} onClick={() => void runAction(() => submitQcReview({ versionId: dialog.version.id, outcome: 'fail', checks, comments, issues }), 'QC review recorded as failed.')} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">{saving ? 'Saving…' : 'Fail'}</button>
                <button type="button" disabled={saving || !allChecksTrue} onClick={() => void runAction(() => submitQcReview({ versionId: dialog.version.id, outcome: 'pass', checks, comments, issues }), 'QC review passed.')} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50">{saving ? 'Saving…' : 'Pass'}</button>
              </div>
            </>}
            {error && dialog.kind !== 'review' && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          </div>
        </Modal>
      )}
    </section>
  );
}
