import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  History,
  Info,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import {
  addMissingItem,
  clearIntakeLink,
  correctIntakeLink,
  recordStage,
  removeMissingItem,
  reopenMissingItem,
  resolveMissingItem,
  updateMatterType,
  wasIntakeLinkCleared,
  type AdminMatterRecord,
  type AdminMissingItem,
  type ActionResult,
} from '@/lib/admin-journey-actions';
import {
  recordableStages,
  stageLabelKey,
  STAGE_BADGE,
} from '@/lib/journey-status';
import type { JourneyStageRow, StageName } from '@/lib/client-journey';
import { validateIntakeUrl } from '@/lib/intake-url';
import Modal from './Modal';

interface JourneyActionsProps {
  matter: AdminMatterRecord;
  latest: Map<StageName, JourneyStageRow>;
  missingItems: AdminMissingItem[];
  onChanged: () => void;
  onOpenOperations: () => void;
}

const cardClass = 'border border-gray-100 rounded-lg p-4 flex flex-col gap-3';
const inputClass =
  'px-3 py-2 rounded-lg text-sm bg-white border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#009ab8]/40 placeholder:text-gray-400';
const primaryButton =
  'inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-black text-white bg-gray-900 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors';

/* For buttons that sit in the same flex row as an `inputClass` field, and so must
   be exactly as tall as it. `primaryButton` cannot be reused here: it is
   `text-xs` with no border (32px) against the input's `text-sm` plus a 1px
   border (38px), so beside its own field it reads as a smaller control.

   Matched by arithmetic, not by eye — `text-sm` for the input's line box, plus a
   `border-transparent` to account for the same 1px the input's border adds. The
   border is invisible on a dark fill; it is here purely to make the boxes the
   same height. Removing it reintroduces the 6px mismatch. */
const inlinePrimaryButton =
  'inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-transparent text-sm font-black text-white bg-gray-900 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors';
const ghostButton =
  'inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-14px font-black text-gray-600 bg-white border border-gray-200 hover:border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors';

const JourneyActions = ({
  matter,
  latest,
  missingItems,
  onChanged,
  onOpenOperations,
}: JourneyActionsProps) => {
  const { t, i18n } = useTranslation();
  const [link, setLink] = useState(matter.intake_url ?? '');
  const [item, setItem] = useState('');
  // Seeded from the matter but kept in local state so a half-typed value is
  // not written on every keystroke; committed on Save or blur.
  const [matterType, setMatterType] = useState(matter.matter_type);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [selectedResponse, setSelectedResponse] = useState<AdminMissingItem | null>(null);
  const [missingHistoryOpen, setMissingHistoryOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState<StageName | ''>('');
  // A stage is an append-only log entry, so a mis-click cannot be rolled back
  // from this screen. Nothing writes until the staff member confirms.
  const [pendingStage, setPendingStage] = useState<StageName | null>(null);

  // Genie Welcome is implied by the purchased matter, and Genie Discovery is
  // rendered by the send card above. Neither belongs in this manual action list.
  const stagesRecordableOnLegacyCase = recordableStages(latest)
    .filter((s) => s !== 'Genie Discovery');
  const recordable = recordableStages(latest, matter.workflow_version)
    .filter((s) => s !== 'Genie Discovery');
  const stagesHiddenByWorkflow = matter.workflow_version === 2
    && stagesRecordableOnLegacyCase.length > recordable.length;
  const selectedRecordable = recordable.find((stage) => stage === selectedStage) ?? recordable[0] ?? '';
  const pendingItems = missingItems.filter((m) => m.status === 'pending' || m.status === 'submitted');

  // Newest Genie Discovery row: when the link went out and who sent it. Kept
  // even when intake_url is NULL, because that is the withdrawn case.
  const discoveryRow = latest.get('Genie Discovery');

  const stampOf = (iso: string | null | undefined): string => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(i18n.language, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const missingStatusLabel = (status: string): string => {
    switch (status) {
      case 'pending':
        return t('adminJourney.missing.status.pending');
      case 'submitted':
        return t('adminJourney.missing.status.submitted');
      case 'received':
        return t('adminJourney.missing.status.received');
      default:
        return status;
    }
  };

  // Validate as the staff member types, so the error appears before they reach
  // for the stage button. An empty field is not an error here — the link is
  // only required for Genie Discovery.
  const linkCheck = validateIntakeUrl(link);
  const linkProblem = link.trim() && !linkCheck.ok ? linkCheck.message : null;
  const savedLink = validateIntakeUrl(matter.intake_url);

  const run = async (key: string, work: () => Promise<ActionResult>, successKey: string) => {
    setBusy(key);
    setNotice(null);
    try {
      const result = await work();
      if (result.ok === false) {
        setNotice({ tone: 'error', text: result.error });
        return;
      }
      setNotice({ tone: 'ok', text: t(successKey) });
      // A retracted link must not linger in the input, or the next click would
      // silently resend the URL the staff just deleted. onChanged() re-fetches the
      // matter and intake_url is now NULL, so clearing here and there agree.
      if (key === 'clearLink') setLink('');
      onChanged();
    } catch (err) {
      setNotice({
        tone: 'error',
        text: err instanceof Error ? err.message : 'That action failed.',
      });
    } finally {
      setBusy(null);
    }
  };

  // Opening the confirm dialog is the only thing a click on a stage button does
  // now; the write happens in confirmRecord below.
  const record = (stage: StageName) => setPendingStage(stage);

  const confirmRecord = async () => {
    const stage = pendingStage;
    if (!stage) return;
    setPendingStage(null);
    await run(
      `stage-${stage}`,
      () =>
        recordStage({
          matterId: matter.id,
          stage,
          questionnaireUrl: link,
        }),
      'adminJourney.done.stage'
    );
  };

  // Sending for the first time and correcting an existing link are different
  // operations with different consequences. Only the first appends a
  // `Genie Discovery` row — that stage means "the link went out", and the log
  // would stop meaning that if corrections appended it too. A correction is a
  // plain write to `matters.intake_url`.
  const submitLink = async () => {
    if (!matter.intake_url) {
      await run(
        'stage-Genie Discovery',
        () => recordStage({ matterId: matter.id, stage: 'Genie Discovery', questionnaireUrl: link }),
        'adminJourney.done.stage'
      );
      return;
    }
    await run(
      'correctLink',
      () => correctIntakeLink({ matterId: matter.id, questionnaireUrl: link }),
      'adminJourney.done.link_corrected'
    );
  };

  const saveMatterType = () =>
    run('matterType', () => updateMatterType({ matterId: matter.id, matterType }), 'adminJourney.done.matter_type');

  const addItem = () =>
    run(
      'addItem',
      async () => {
        const result = await addMissingItem({ matterId: matter.id, item });
        if (result.ok) setItem('');
        return result;
      },
      'adminJourney.done.missing_added'
    );

  const sectionTitle = (title: string, body: string) => (
    <div>
      <p className="text-sm font-black text-gray-900">{title}</p>
      <p className="text-14px text-gray-500 leading-relaxed mt-0.5">{body}</p>
    </div>
  );

  const confirmStage = pendingStage;

  return (
    <div className="flex flex-col gap-4">
      {confirmStage && (
        <Modal
          size="sm"
          onClose={() => setPendingStage(null)}
          title={t('adminJourney.confirm.title')}
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className={`px-2 py-1 rounded text-13px font-black ${STAGE_BADGE[confirmStage]}`}
              >
                {t(stageLabelKey(confirmStage))}
              </span>
              <p className="text-14px text-gray-500 leading-relaxed">
                {t('adminJourney.confirm.advanceTo', {
                  stage: t(stageLabelKey(confirmStage)),
                })}
              </p>
            </div>
            <p className="text-14px text-gray-500 leading-relaxed">
              {t('adminJourney.confirm.hint')}
            </p>
            <p className="flex items-start gap-2 text-14px font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 leading-relaxed">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              {t('adminJourney.confirm.irreversible')}
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button onClick={() => setPendingStage(null)} className={ghostButton}>
                {t('adminJourney.confirm.cancel')}
              </button>
              <button
                onClick={() => void confirmRecord()}
                className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-black text-white bg-gray-900 hover:bg-gray-800 transition-colors"
              >
                {t('adminJourney.confirm.confirm')}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {selectedResponse && (
        <Modal
          onClose={() => setSelectedResponse(null)}
          title={t('adminJourney.missing.responseTitle')}
        >
          <div className="flex flex-col gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                {t('adminJourney.missing.responseItem')}
              </p>
              <p className="mt-1 text-sm font-bold text-gray-900">
                {selectedResponse.item}
              </p>
            </div>
            {selectedResponse.submitted_at && (
              <p className="text-xs text-gray-500">
                {t('adminJourney.missing.responseSubmittedAt')}:{' '}
                {stampOf(selectedResponse.submitted_at)}
              </p>
            )}
            <div className="rounded-lg border border-sky-100 bg-sky-50/70 p-3">
              <p className="mb-1 text-xs font-bold text-sky-900">
                {t('adminJourney.missing.responseTitle')}
              </p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-800">
                {selectedResponse.client_response ||
                  t('adminJourney.missing.responseUnavailable')}
              </p>
            </div>
          </div>
        </Modal>
      )}

      {missingHistoryOpen && (
        <Modal
          onClose={() => setMissingHistoryOpen(false)}
          title={t('adminJourney.missing.historyTitle')}
        >
          {missingItems.length === 0 ? (
            <p className="text-sm text-gray-500">
              {t('adminJourney.missing.historyEmpty')}
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {missingItems.map((missingItem) => (
                <li
                  key={missingItem.id}
                  className="rounded-lg border border-gray-200 p-3 flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 break-words">
                        {missingItem.item}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {t('adminJourney.missing.requestedAt')}:{' '}
                        {stampOf(missingItem.requested_at)}
                      </p>
                    </div>
                    <span className="flex-shrink-0 rounded-full bg-gray-100 px-2 py-1 text-xs font-bold text-gray-600">
                      {missingStatusLabel(missingItem.status)}
                    </span>
                  </div>

                  {missingItem.notes && (
                    <p className="text-sm text-gray-600 whitespace-pre-wrap">
                      <span className="font-bold">
                        {t('adminJourney.missing.adminNote')}:
                      </span>{' '}
                      {missingItem.notes}
                    </p>
                  )}

                  <div className="rounded-lg border border-sky-100 bg-sky-50/70 p-3">
                    <p className="text-xs font-bold text-sky-900">
                      {t('adminJourney.missing.responseTitle')}
                      {missingItem.submitted_at && (
                        <span className="font-normal text-gray-500">
                          {' · '}
                          {t('adminJourney.missing.responseSubmittedAt')}:{' '}
                          {stampOf(missingItem.submitted_at)}
                        </span>
                      )}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-gray-800">
                      {missingItem.client_response?.trim() ||
                        t('adminJourney.missing.noClientResponse')}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}

      {notice && (
        <p
          className={`text-xs font-bold px-3 py-2 rounded-lg ${
            notice.tone === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
          }`}
        >
          {notice.text}
        </p>
      )}

      <section className="rounded-2xl border border-[#009ab8]/30 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#0086a0]">Journey action</p>
            <h3 className="mt-1 text-lg font-black text-gray-950">{t('adminJourney.stages.title')}</h3>
            <p className="mt-1 text-sm leading-relaxed text-gray-500">{t('adminJourney.stages.body')}</p>
          </div>
          {recordable.length > 0 ? (
            <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto lg:min-w-[560px]">
              <label className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-xs font-bold text-gray-600">Stage to record</span>
                <select
                  value={selectedRecordable}
                  onChange={(event) => setSelectedStage(event.target.value as StageName)}
                  className="min-h-10 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#009ab8]/30"
                >
                  {recordable.map((stage) => (
                    <option key={stage} value={stage}>{t(stageLabelKey(stage))}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => selectedRecordable && record(selectedRecordable)}
                disabled={!selectedRecordable || busy === `stage-${selectedRecordable}`}
                className="inline-flex min-h-10 items-center justify-center gap-2 self-end rounded-lg bg-gray-950 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[190px]"
              >
                {busy === `stage-${selectedRecordable}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Record stage
              </button>
            </div>
          ) : stagesHiddenByWorkflow ? (
            <p role="status" className="flex flex-wrap items-center gap-2 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900">
              This case uses the department workflow. Use Internal Operations to advance, release, or complete it.
              <button
                type="button"
                onClick={onOpenOperations}
                className="font-bold text-[#0086a0] underline underline-offset-2"
              >
                Open Internal Operations
              </button>
            </p>
          ) : (
            <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> {t('adminJourney.stages.allDone')}
            </p>
          )}
        </div>
        {recordable.length > 0 && (
          <p className="mt-4 border-t border-gray-100 pt-3 text-xs leading-relaxed text-gray-500">
            {t('adminJourney.stages.anyOrder')} The stage is added to the history after confirmation.
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <section className={`${cardClass} border-violet-100 bg-violet-50/40`}>
        {sectionTitle(
          t('adminJourney.documentPrep.title'),
          t('adminJourney.documentPrep.body')
        )}
        <div className="flex items-start gap-3 rounded-lg border border-violet-100 bg-white p-3">
          <ClipboardList className="mt-0.5 h-4 w-4 flex-shrink-0 text-violet-700" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900">{t('adminJourney.fw001.label')}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-gray-600">
              {matter.fw001_requested === true
                ? t('adminJourney.documentPrep.fw001.requested')
                : matter.fw001_requested === false
                  ? t('adminJourney.documentPrep.fw001.declined')
                  : t('adminJourney.documentPrep.fw001.pending')}
            </p>
          </div>
          {matter.fw001_requested === true && (
            <span className="ml-auto flex-shrink-0 rounded-full bg-violet-100 px-2 py-1 text-xs font-bold text-violet-800">
              {t('adminJourney.documentPrep.fw001.status')}
            </span>
          )}
        </div>
      </section>

      {/* ── Send the intake link ──────────────────────────────────────
          This is the one stage that is an ACTION rather than an observation,
          so it gets its own card instead of a row in the generic stage list.
          Genie Discovery is filtered out of that list below so the stage is
          never shown twice — staff must be able to tell at a glance whether
          the link has gone out. */}
      <div className={`${cardClass} border-[#009ab8]/30 bg-[#009ab8]/[0.03]`}>
        {sectionTitle(t('adminJourney.send.title'), t('adminJourney.send.body'))}

        <div className="flex flex-col gap-1.5">
          {/* <label className="text-14px font-black text-gray-700">
            {t('adminJourney.send.label')}
          </label> */}
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder={t('adminJourney.send.placeholder')}
            aria-invalid={linkProblem ? true : undefined}
            className={`${inputClass} ${
              linkProblem ? 'border-red-300 focus:ring-red-200' : ''
            }`}
          />
          <p
            className={`text-14px leading-relaxed ${
              linkProblem ? 'text-red-600 font-semibold' : 'text-gray-400'
            }`}
          >
            {linkProblem ?? t('adminJourney.send.hint')}
          </p>
        </div>

        {/* What the client sees right now. */}
        {matter.intake_url ? (
          savedLink.ok ? (
            <div className="flex flex-col gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
              <p className="flex items-center gap-1.5 text-14px font-black text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                {t('adminJourney.send.sentTitle')}
              </p>
              <a
                href={savedLink.value}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-14px font-black text-[#009ab8] hover:text-[#007a94] no-underline break-all"
              >
                <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="break-all">{savedLink.value}</span>
              </a>
              {discoveryRow && (
                <p className="text-14px text-emerald-700 leading-relaxed">
                  {t('adminJourney.send.sentAt', {
                    when: stampOf(discoveryRow.entered_at),
                    by: discoveryRow.updated_by ?? t('adminJourney.send.unknownStaff'),
                  })}
                </p>
              )}
              {/* The client reporting they finished is a fact about the
                  questionnaire, not a stage. It is shown here because staff
                  otherwise cannot tell "never sent it" from "sent it and they
                  are still on it". */}
              {matter.intake_submitted_at && (
                <p className="text-14px font-bold text-emerald-800">
                  {t('adminJourney.send.clientSubmitted', {
                    when: stampOf(matter.intake_submitted_at),
                  })}
                </p>
              )}
            </div>
          ) : (
            <p className="text-14px text-red-600 font-semibold leading-relaxed">
              {t('adminJourney.send.invalidStored')}
            </p>
          )
        ) : discoveryRow ? (
          <div className="flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-14px font-black text-amber-800">
              {t('adminJourney.send.withdrawnTitle')}
            </p>
            <p className="text-14px text-amber-700 leading-relaxed">
              {t('adminJourney.send.withdrawnBody')}
            </p>
            {discoveryRow && (
              <p className="text-14px text-amber-600">
                {t('adminJourney.send.sentAt', {
                  when: stampOf(discoveryRow.entered_at),
                  by: discoveryRow.updated_by ?? t('adminJourney.send.unknownStaff'),
                })}
              </p>
            )}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          {matter.intake_url ? (
            /* The link is already out, so this is an edit: no confirm dialog,
               because nothing is appended to the stage log and it can be
               changed again or cleared. */
            <button
              onClick={() => void submitLink()}
              disabled={busy === 'correctLink' || !linkCheck.ok || link.trim() === matter.intake_url}
              className={inlinePrimaryButton}
            >
              {busy === 'correctLink' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Pencil className="w-3.5 h-3.5" />
              )}
              {t('adminJourney.send.correct')}
            </button>
          ) : (
            /* First send. It creates the Genie Discovery stage row, which is
               append-only, so it keeps the irreversible-confirm dialog. */
            <button
              onClick={() => record('Genie Discovery')}
              disabled={busy === 'stage-Genie Discovery' || !linkCheck.ok}
              className={inlinePrimaryButton}
              title={t('adminJourney.confirm.hint')}
            >
              {busy === 'stage-Genie Discovery' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              {t('adminJourney.send.cta')}
            </button>
          )}

          {matter.intake_url && (
            <button
              onClick={() =>
                run('clearLink', () => clearIntakeLink({ matterId: matter.id }), 'adminJourney.done.link_removed')
              }
              disabled={busy === 'clearLink'}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-14px font-black text-red-600 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {busy === 'clearLink' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              {t('adminJourney.send.remove')}
            </button>
          )}
        </div>
        {/* <p className="text-14px text-gray-400 leading-relaxed">
          {t('adminJourney.send.noEmail')}
        </p> */}
      </div>

      {/* ── Matter type ──
          Reconciliation stamps 'Purchased service' on creation. The real
          practice area is known only after intake, so this is the correction
          point — an in-place edit, no new matter. */}
      <div className={cardClass}>
        {sectionTitle(t('adminJourney.matterType.title'), t('adminJourney.matterType.body'))}
        <div className="flex items-end gap-2">
          <input
            value={matterType}
            onChange={(e) => setMatterType(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matterType.trim()) saveMatterType();
            }}
            className={`${inputClass} flex-1`}
          />
          <button
            onClick={saveMatterType}
            disabled={
              busy === 'matterType' ||
              !matterType.trim() ||
              matterType.trim() === matter.matter_type
            }
            className={inlinePrimaryButton}
          >
            {busy === 'matterType' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Pencil className="w-3.5 h-3.5" />
            )}
            {t('adminJourney.matterType.save')}
          </button>
        </div>
      </div>

      {/* ── Outstanding information ── */}
      <div className={cardClass}>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div className="flex-1">
            {sectionTitle(t('adminJourney.missing.title'), t('adminJourney.missing.body'))}
          </div>
          {missingItems.length > 0 && (
            <button
              type="button"
              onClick={() => setMissingHistoryOpen(true)}
              className={ghostButton}
            >
              <History className="w-3.5 h-3.5" />
              {t('adminJourney.missing.historyButton')}
              <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-xs">
                {missingItems.length}
              </span>
            </button>
          )}
        </div>

        {pendingItems.length > 0 && (
          <ul className="flex flex-col gap-2">
            {pendingItems.map((m) => {
              const isSubmitted = m.status === 'submitted';
              return (
                <li
                  key={m.id}
                  className={`flex flex-col gap-1.5 p-2.5 rounded-lg border text-14px ${
                    isSubmitted
                      ? 'bg-sky-50/70 border-sky-200 text-sky-950'
                      : 'bg-amber-50/70 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        isSubmitted ? 'bg-sky-500' : 'bg-amber-500'
                      }`}
                    />
                    <span className="font-bold flex-1 min-w-0">{m.item}</span>
                    {isSubmitted ? (
                      <button
                        type="button"
                        onClick={() => setSelectedResponse(m)}
                        aria-label={t('adminJourney.missing.viewResponse', {
                          item: m.item,
                        })}
                        className="px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider bg-sky-100 text-sky-800 hover:bg-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
                      >
                        {t('adminJourney.missing.responded')}
                      </button>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-800">
                        {t('adminJourney.missing.waiting')}
                      </span>
                    )}
                    <button
                      onClick={() =>
                        run(
                          `recv-${m.id}`,
                          () => resolveMissingItem(m.id),
                          'adminJourney.done.missing_received'
                        )
                      }
                      disabled={busy === `recv-${m.id}`}
                      className={ghostButton}
                    >
                      {t('adminJourney.missing.markReceived')}
                    </button>
                    {isSubmitted && (
                      <button
                        onClick={() =>
                          run(
                            `reopen-${m.id}`,
                            () => reopenMissingItem(m.id),
                            'adminJourney.done.missing_added'
                          )
                        }
                        disabled={busy === `reopen-${m.id}`}
                        className="text-xs font-bold text-amber-700 hover:text-amber-900 px-2 py-1 rounded hover:bg-amber-100 transition-colors cursor-pointer"
                        title="Request update from client"
                      >
                        Request Update
                      </button>
                    )}
                    <button
                      onClick={() =>
                        run(
                          `del-${m.id}`,
                          () => removeMissingItem(m.id),
                          'adminJourney.done.missing_removed'
                        )
                      }
                      disabled={busy === `del-${m.id}`}
                      className="inline-flex items-center justify-center px-1.5 py-1.5 rounded-lg text-14px font-black text-red-500 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      aria-label={t('adminJourney.missing.remove')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {m.notes && (
                    <p className="text-xs text-gray-500 pl-4 italic">
                      Admin note: {m.notes}
                    </p>
                  )}

                </li>
              );
            })}
          </ul>
        )}

        <div className="flex items-end gap-2">
          <input
            value={item}
            onChange={(e) => setItem(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && item.trim()) addItem();
            }}
            placeholder={t('adminJourney.missing.placeholder')}
            className={`${inputClass} flex-1`}
          />
          <button
            onClick={addItem}
            disabled={busy === 'addItem' || !item.trim()}
            className={inlinePrimaryButton}
          >
            {busy === 'addItem' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            {t('adminJourney.missing.add')}
          </button>
        </div>
        {pendingItems.length === 0 && (
          <p className="text-14px text-gray-400">{t('adminJourney.missing.empty')}</p>
        )}
      </div>

      </div>

      {/* ── Email not wired yet ── */}
      <p className="flex items-start gap-2 text-14px text-gray-500 bg-gray-50 rounded-lg px-3 py-2.5 leading-relaxed">
        <Mail className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
        {t('adminJourney.locked')}
      </p>

      {matter.shopify_order_id && (
        <p className="flex items-center gap-1.5 text-14px text-gray-400">
          <Info className="w-3 h-3" /> Shopify {matter.shopify_order_id}
        </p>
      )}
    </div>
  );
};

export default JourneyActions;
