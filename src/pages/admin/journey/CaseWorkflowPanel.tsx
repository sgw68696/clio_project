import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { BadgeCheck, Eye, FileUp, Loader2, Lock, Send, StickyNote, Undo2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { addCaseDocument, markVersionReadyForQc } from '@/lib/case-docs-actions';
import {
  OPS_STATE_LABELS,
  addInternalNote,
  advanceCase,
  allowedTransitions,
  fetchCaseWorkflow,
  fetchCaseWorkflowDetail,
  openVersionFile,
  releaseCase,
  revokeRelease,
  setDocumentRequired,
  startCaseWorkflow,
  submitGoldReview,
  uploadDocumentVersion,
  type CaseWorkflowDetail,
  type CaseWorkflowInfo,
  type Transition,
} from '@/lib/department-actions';

/**
 * Department workflow for one case: handoffs, file versions, the Owner's
 * Genie Gold Review, release to the client and internal notes.
 * QC checklists stay in the existing Document QC section below.
 * Buttons are hints; every action is authorized again in the database.
 */
export default function CaseWorkflowPanel({
  matterId,
  onJourneyUpdated,
}: {
  matterId: string;
  onJourneyUpdated: () => Promise<void>;
}) {
  const { user } = useAuth();
  const { profile, isOwner, isOpsManager, loading: permsLoading } = usePermissions();
  const [info, setInfo] = useState<CaseWorkflowInfo | null>(null);
  const [detail, setDetail] = useState<CaseWorkflowDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [newDoc, setNewDoc] = useState('');
  const [internalNote, setInternalNote] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const nextInfo = await fetchCaseWorkflow(matterId);
      setInfo(nextInfo);
      setDetail(nextInfo?.workflow_version === 2 ? await fetchCaseWorkflowDetail(matterId, user?.id ?? null) : null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the workflow.');
    } finally {
      setLoading(false);
    }
  }, [matterId, user?.id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const run = async (key: string, action: () => Promise<unknown>, success: string) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(success);
      await refresh();
      await onJourneyUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That action failed.');
    } finally {
      setBusy(null);
    }
  };

  const caseRoles = useMemo(() => detail?.caseRoles ?? [], [detail]);
  const full = isOwner || isOpsManager;
  const manager = full || caseRoles.includes('approver');
  const canPrepare = manager || caseRoles.includes('preparer');
  const state = info?.ops_state ?? null;
  const transitions = useMemo(
    () => allowedTransitions(state, { isOwner, isOpsManager, caseRoles }),
    [state, isOwner, isOpsManager, caseRoles],
  );
  const requiredDocs = detail?.documents.filter((d) => d.is_required) ?? [];
  const allApproved = requiredDocs.length > 0 && requiredDocs.every((d) => d.has_valid_approval);
  const activeReleases = detail?.releases.filter((r) => !r.revoked_at) ?? [];

  if (loading || permsLoading) {
    return <div className="flex items-center gap-2 py-6 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading workflow…</div>;
  }
  if (!info) return null;

  const messageBar = (
    <>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
    </>
  );

  if (info.workflow_version !== 2) {
    return (
      <section className="mb-5 flex flex-col gap-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
        <h3 className="text-sm font-black text-gray-900">Department workflow</h3>
        <p className="text-sm text-gray-600">
          Legacy case. It keeps its Journey Workbench history and is not part of the department dashboards.
        </p>
        {full && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void run('start', () => startCaseWorkflow(matterId), 'Department workflow started at Intake.')}
            className="self-start rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-50"
          >
            Start department workflow
          </button>
        )}
        {messageBar}
      </section>
    );
  }

  const move = (t: Transition) => {
    if (t.needsNote && !note.trim()) {
      setError('Add a note explaining what needs correcting.');
      return;
    }
    void run(`move-${t.to}`, () => advanceCase(matterId, t.to, note), `Case moved to ${OPS_STATE_LABELS[t.to]}.`)
      .then(() => setNote(''));
  };

  const onUpload = (documentId: string) => async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await run(`upload-${documentId}`, () => uploadDocumentVersion(documentId, file, ''), `${file.name} uploaded and verified.`);
  };

  const view = async (path: string) => {
    try {
      window.open(await openVersionFile(path), '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open the file.');
    }
  };

  return (
    <section className="mb-5 flex flex-col gap-4 rounded-xl border border-gray-100 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-gray-900">Department workflow</h3>
          <p className="text-xs text-gray-500">
            Stage: <span className="font-bold text-gray-900">{state ? OPS_STATE_LABELS[state] : '—'}</span>
            {profile?.access_level && <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-600">{profile.access_level === 'owner' ? 'Owner' : 'Operations Manager'}</span>}
          </p>
        </div>
        {transitions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {transitions.some((t) => t.needsNote) && (
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Correction note (required to return)"
                className="w-64 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-[#00cfff] focus:outline-none"
              />
            )}
            {transitions.map((t) => (
              <button
                key={t.to}
                type="button"
                disabled={busy !== null}
                onClick={() => move(t)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold disabled:opacity-50 ${t.tone === 'forward' ? 'bg-gray-900 text-white hover:bg-gray-800' : 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'}`}
              >
                {t.tone === 'forward' ? <Send className="h-3.5 w-3.5" /> : <Undo2 className="h-3.5 w-3.5" />}
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {messageBar}

      <div className="overflow-x-auto rounded-lg border border-gray-100">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-gray-50 text-xs font-black uppercase tracking-wider text-gray-500">
            <tr>
              <th className="px-3 py-2">Document</th>
              <th className="px-3 py-2">Required</th>
              <th className="px-3 py-2">Latest version</th>
              <th className="px-3 py-2">Gold Review</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(detail?.documents ?? []).length === 0 && (
              <tr><td colSpan={5} className="px-3 py-6 text-center text-gray-500">No documents yet.</td></tr>
            )}
            {(detail?.documents ?? []).map((doc) => {
              const version = doc.version_id ? detail?.versions[doc.version_id] : undefined;
              const locked = state === 'gold_review' || state === 'released' || state === 'completed';
              const canDecide = isOwner && state === 'gold_review' && doc.version_status === 'qc_passed'
                && !doc.has_valid_approval && Boolean(doc.sha256);
              return (
                <tr key={doc.document_id}>
                  <td className="px-3 py-2 font-semibold text-gray-900">{doc.name}</td>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      aria-label={`${doc.name} is required`}
                      checked={doc.is_required}
                      disabled={!manager || locked || busy !== null}
                      onChange={(e) => void run(`req-${doc.document_id}`, () => setDocumentRequired(doc.document_id, e.target.checked), 'Required documents updated.')}
                    />
                  </td>
                  <td className="px-3 py-2 text-xs text-gray-700">
                    {doc.version_no ? (
                      <>
                        <span className="block">v{doc.version_no} · {doc.version_status?.replace(/_/g, ' ')}</span>
                        <span className="block font-mono text-[11px] text-gray-400" title={doc.sha256 ?? undefined}>
                          {doc.sha256 ? `SHA-256 ${doc.sha256.slice(0, 12)}…` : version?.storage_path ? 'Verifying upload…' : 'Reference only'}
                        </span>
                      </>
                    ) : '—'}
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {doc.is_released ? <span className="font-bold text-emerald-700">Released</span>
                      : doc.has_valid_approval ? <span className="font-bold text-emerald-700">Approved</span>
                        : <span className="text-gray-400">Pending</span>}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {version?.storage_path && (
                        <button type="button" onClick={() => void view(version.storage_path!)} className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-xs font-bold text-gray-700 hover:bg-gray-50">
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                      )}
                      {canPrepare && state === 'preparation' && (
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-xs font-bold text-gray-700 hover:bg-gray-50">
                          <FileUp className="h-3.5 w-3.5" /> {busy === `upload-${doc.document_id}` ? 'Uploading…' : 'Upload version'}
                          <input type="file" accept=".pdf,.docx" className="hidden" disabled={busy !== null} onChange={onUpload(doc.document_id)} />
                        </label>
                      )}
                      {canPrepare && state === 'preparation' && doc.version_status === 'draft' && doc.sha256 && (
                        <button type="button" disabled={busy !== null}
                          onClick={() => void run(`ready-${doc.version_id}`, () => markVersionReadyForQc(doc.version_id!), 'Version marked ready for QC.')}
                          className="rounded-md bg-sky-600 px-2 py-1 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50">
                          Ready for QC
                        </button>
                      )}
                      {canDecide && (
                        <>
                          <button type="button" disabled={busy !== null}
                            onClick={() => {
                              if (!window.confirm(`Approve ${doc.name} v${doc.version_no} (SHA-256 ${doc.sha256!.slice(0, 12)}…) for release?`)) return;
                              void run(`approve-${doc.version_id}`, () => submitGoldReview(doc.version_id!, 'approved', doc.sha256!), `${doc.name} approved.`);
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
                            <BadgeCheck className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button type="button" disabled={busy !== null}
                            onClick={() => {
                              const reason = window.prompt(`Why is ${doc.name} rejected? The case returns to Preparation.`);
                              if (!reason?.trim()) return;
                              void run(`reject-${doc.version_id}`, () => submitGoldReview(doc.version_id!, 'rejected', doc.sha256!, reason), `${doc.name} rejected; case returned to Preparation.`);
                            }}
                            className="rounded-md border border-red-300 bg-red-50 px-2 py-1 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50">
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {canPrepare && state !== 'gold_review' && state !== 'released' && state !== 'completed' && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!newDoc.trim()) return;
            void run('add-doc', () => addCaseDocument(matterId, newDoc, ''), 'Document added.').then(() => setNewDoc(''));
          }}
        >
          <input value={newDoc} onChange={(e) => setNewDoc(e.target.value)} placeholder="New document name (e.g. Pour-over Will)"
            className="w-72 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-[#00cfff] focus:outline-none" />
          <button type="submit" disabled={busy !== null || !newDoc.trim()} className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50">Add document</button>
        </form>
      )}

      {state === 'gold_review' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-100 bg-emerald-50/60 p-3">
          <p className="text-sm text-emerald-900">
            {isOwner
              ? allApproved ? 'Every required document is approved. Releasing makes them downloadable in the client portal.' : 'Approve every required document to release the case.'
              : <span className="inline-flex items-center gap-1.5"><Lock className="h-4 w-4" /> Only the Owner gives final approval and releases documents.</span>}
          </p>
          {isOwner && (
            <button type="button" disabled={!allApproved || busy !== null}
              onClick={() => {
                if (!window.confirm('Release all approved documents to the client now?')) return;
                void run('release', () => releaseCase(matterId), 'Documents released to the client.');
              }}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
              Release to client
            </button>
          )}
        </div>
      )}

      {activeReleases.length > 0 && isOwner && (
        <div className="flex flex-col gap-1.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">Active releases</h4>
          {activeReleases.map((release) => (
            <div key={release.id} className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2 text-xs text-gray-700">
              <span>Released {new Date(release.released_at).toLocaleString()}</span>
              <button type="button" disabled={busy !== null}
                onClick={() => {
                  const reason = window.prompt('Reason for revoking this release? The client loses access immediately.');
                  if (!reason?.trim()) return;
                  void run(`revoke-${release.id}`, () => revokeRelease(release.id, reason), 'Release revoked.');
                }}
                className="font-bold text-red-700 hover:underline">Revoke</button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-gray-100 pt-3">
        <h4 className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-gray-500">
          <StickyNote className="h-3.5 w-3.5" /> Internal notes (never shown to the client)
        </h4>
        <form className="flex gap-2" onSubmit={(e) => {
          e.preventDefault();
          if (!internalNote.trim()) return;
          void run('note', () => addInternalNote(matterId, internalNote), 'Note saved.').then(() => setInternalNote(''));
        }}>
          <input value={internalNote} onChange={(e) => setInternalNote(e.target.value)} maxLength={5000} placeholder="Add an internal note"
            className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-[#00cfff] focus:outline-none" />
          <button type="submit" disabled={busy !== null || !internalNote.trim()} className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50">Save</button>
        </form>
        {(detail?.notes ?? []).map((n) => (
          <p key={n.id} className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
            <span className="mr-2 text-xs text-gray-400">{new Date(n.created_at).toLocaleString()}</span>{n.body}
          </p>
        ))}
      </div>
    </section>
  );
}
