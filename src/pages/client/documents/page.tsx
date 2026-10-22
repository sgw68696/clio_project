import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  FileText,
  Info,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useClientJourney } from '@/hooks/useClientJourney';
import {
  fetchDocuments,
  prettyDate,
  submitClientMissingInfo,
  DOCUMENT_STATUS_META,
  type DocumentRow,
  type MissingInfoRow,
} from '@/lib/client-journey';
import { intakeStatusKey } from '@/lib/journey-status';

const ClientDocuments = () => {
  const { t } = useTranslation();
  const { loading, activeMatter, statusLog, missingInfo, refetch } = useClientJourney();
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);

  // Missing information response state
  const [activeItem, setActiveItem] = useState<MissingInfoRow | null>(null);
  const [responseText, setResponseText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const openResponseModal = (item: MissingInfoRow) => {
    setActiveItem(item);
    setResponseText(item.client_response || '');
    setSubmitError(null);
    setSubmitSuccess(null);
  };

  const closeResponseModal = () => {
    if (submitting) return;
    setActiveItem(null);
    setSubmitError(null);
    setSubmitSuccess(null);
  };

  const handleSendResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    const trimmed = responseText.trim();
    if (!trimmed) {
      setSubmitError('Please enter your response before submitting.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    const result = await submitClientMissingInfo(activeItem.id, trimmed);
    setSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.error || 'Failed to submit response.');
      return;
    }

    setSubmitSuccess(t('journey.missingInfo.success'));
    await refetch();
    setTimeout(() => {
      setActiveItem(null);
      setSubmitSuccess(null);
    }, 1200);
  };

  useEffect(() => {
    if (!activeMatter) return;
    let cancelled = false;
    setDocsLoading(true);
    fetchDocuments(activeMatter.id)
      .then((rows) => {
        if (!cancelled) setDocuments(rows);
      })
      .finally(() => {
        if (!cancelled) setDocsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeMatter]);

  const intakeStatus = t(intakeStatusKey(statusLog, missingInfo.length > 0));
  const ready = statusLog.has('Genie Portal');
  const prepared = documents.filter((d) => d.status === 'prepared').length;
  const total = documents.length;
  const progress = total > 0 ? Math.round((prepared / total) * 100) : 0;

  if (loading || (docsLoading && total === 0)) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-sm text-gray-500">{t('journey.documents.loading')}</div>
      </div>
    );
  }

  // Documents hang off a matter, so a client who has not purchased has none.
  // Previously this rendered a bare heading over an empty table, which read as
  // "your documents are missing" rather than "you have no case yet".
  if (!activeMatter) {
    return (
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-lg font-black text-gray-900">
            {t('journey.documents.title')}
          </h1>
          <p className="text-xs text-gray-500">{t('journey.documents.subtitle')}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-10 text-center">
          <span className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </span>
          <h2 className="text-base font-black text-gray-900 mt-4">
            {t('journey.noMatter.title')}
          </h2>
          <p className="text-sm text-gray-500 mt-1.5 max-w-md mx-auto leading-relaxed">
            {t('journey.noMatter.body')}
          </p>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 mt-6 px-4 py-2.5 rounded-lg text-xs font-black bg-gray-900 text-white hover:bg-gray-700 transition-colors"
          >
            {t('journey.noMatter.cta')}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-gray-900">{t('journey.documents.title')}</h1>
          <p className="text-xs text-gray-500">{t('journey.documents.subtitle')}</p>
        </div>
        <span className="text-xs font-bold text-gray-500">
          {t('journey.documents.preparedCount', { prepared, total })}
        </span>
      </div>

      {/* ── Progress bar ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-black uppercase tracking-wider text-gray-500">
            {t('journey.documents.progress')}
          </span>
          <span className="text-xs font-bold text-gray-600">{progress}%</span>
        </div>
        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#00cfff] rounded-full transition-all"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      {/* ── Intake status ── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-4">
          <p className="text-xs font-black uppercase tracking-wider text-gray-500 mb-2">
            {t('journey.documents.intake')}
          </p>
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-bold text-gray-900">{intakeStatus}</span>
          </div>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-4">
          <p className="text-xs font-black uppercase tracking-wider text-gray-500 mb-2">
            {t('journey.documents.deliverable')}
          </p>
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-bold text-gray-900">
              {ready ? t('journey.next.ready') : t('journey.next.preparing')}
            </span>
          </div>
        </div>
      </div>

      {/* ── Information we still need ── */}
      {missingInfo.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-wider text-gray-900 flex items-center gap-2">
              <Info className="w-4 h-4 text-orange-500" />
              {t('journey.missingInfo.title')}
            </h2>
            <span className="text-xs font-bold text-gray-500">
              {missingInfo.filter((m) => m.status === 'pending').length} {t('journey.missingInfo.actionNeeded')}
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {missingInfo.map((item) => {
              const isSubmitted = item.status === 'submitted';
              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border transition-all ${
                    isSubmitted
                      ? 'bg-sky-50/40 border-sky-200'
                      : 'bg-amber-50/50 border-amber-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5">
                        {isSubmitted ? (
                          <CheckCircle2 className="w-5 h-5 text-sky-600 flex-shrink-0" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-black text-gray-900 leading-snug">
                            {item.item}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded text-14px font-black uppercase tracking-wider ${
                              isSubmitted
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {isSubmitted
                              ? t('journey.missingInfo.submitted')
                              : t('journey.missingInfo.actionNeeded')}
                          </span>
                        </div>
                        {item.notes && (
                          <p className="text-xs text-gray-600 mt-1">
                            <span className="font-semibold text-gray-700">Team note:</span>{' '}
                            {item.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => openResponseModal(item)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-black transition-colors flex-shrink-0 cursor-pointer ${
                        isSubmitted
                          ? 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                          : 'bg-[#00cfff] text-black hover:bg-[#00b8e6]'
                      }`}
                    >
                      {isSubmitted ? (
                        <>
                          <Edit3 className="w-3.5 h-3.5" />
                          {t('journey.missingInfo.edit')}
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          {t('journey.missingInfo.provide')}
                        </>
                      )}
                    </button>
                  </div>

                  {isSubmitted && item.client_response && (
                    <div className="mt-3 pt-3 border-t border-sky-100 text-xs text-gray-700 bg-white/70 rounded-lg p-3">
                      <div className="flex items-center justify-between text-14px font-bold text-sky-900 mb-1">
                        <span>{t('journey.missingInfo.yourResponse')}:</span>
                        {item.submitted_at && (
                          <span className="text-gray-400 font-normal">
                            {prettyDate(item.submitted_at) || ''}
                          </span>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed text-gray-800">
                        {item.client_response}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Table ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-14px font-black uppercase tracking-wider text-gray-500">
                <th className="px-5 py-3">Document</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 hidden sm:table-cell">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {documents.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-6 text-sm text-gray-400 text-center">
                    {t('journey.documents.empty')}
                  </td>
                </tr>
              )}
              {documents.map((doc) => {
                const meta = DOCUMENT_STATUS_META[doc.status] ?? DOCUMENT_STATUS_META.not_started;
                return (
                  <tr key={doc.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-gray-900">{doc.name}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`text-14px font-black px-2.5 py-1 rounded-full ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 hidden sm:table-cell text-xs text-gray-400">
                      {prettyDate(doc.last_updated) ?? '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Final docs CTA — actual files live in Clio ── */}
      <a
        href="https://clients.clio.com/login"
        target="_blank"
        rel="noopener noreferrer"
        className={`bg-white border border-gray-100 rounded-xl shadow-sm p-4 flex items-center gap-4 no-underline transition-colors hover:border-[#00cfff] ${
          ready ? 'ring-1 ring-emerald-200' : ''
        }`}
      >
        <span
          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
            ready ? 'bg-emerald-50' : 'bg-[#00cfff]/10'
          }`}
        >
          {ready ? (
            <Sparkles className="w-5 h-5 text-emerald-600" />
          ) : (
            <FileText className="w-5 h-5 text-[#009ab8]" />
          )}
        </span>
        <div className="flex-1">
          <p className="text-sm font-black text-gray-900">
            {ready
              ? t('journey.documents.readyTitle')
              : t('journey.documents.clioTitle')}
          </p>
          <p className="text-xs text-gray-500">
            {ready ? t('journey.documents.readyBody') : t('journey.documents.clioBody')}
          </p>
        </div>
        <span className="text-sm font-black text-[#009ab8] flex-shrink-0">
          {t('journey.documents.readyCta')} →
        </span>
      </a>

      {/* ── Missing Information Response Modal ── */}
      {activeItem && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl flex flex-col gap-4 border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-gray-900">
                <span className="w-8 h-8 rounded-lg bg-[#00cfff]/20 text-[#00708a] flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </span>
                <h3 className="text-base font-black">{t('journey.missingInfo.modalTitle')}</h3>
              </div>
              <button
                type="button"
                onClick={closeResponseModal}
                disabled={submitting}
                className="text-gray-400 hover:text-gray-700 cursor-pointer p-1 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950">
              <p className="font-black text-sm text-gray-900">{activeItem.item}</p>
              {activeItem.notes && (
                <p className="text-gray-600 mt-1">
                  <span className="font-semibold text-gray-700">Team note:</span> {activeItem.notes}
                </p>
              )}
            </div>

            <p className="text-xs text-gray-500 leading-relaxed">
              {t('journey.missingInfo.modalDesc')}
            </p>

            <form onSubmit={handleSendResponse} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="client-missing-info-input"
                  className="text-xs font-black uppercase tracking-wider text-gray-700"
                >
                  {t('journey.missingInfo.yourResponse')}
                </label>
                <textarea
                  id="client-missing-info-input"
                  rows={5}
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder={t('journey.missingInfo.placeholder')}
                  disabled={submitting || Boolean(submitSuccess)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] focus:bg-white transition-colors resize-none"
                  autoFocus
                />
              </div>

              {submitError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-xs font-bold text-red-700">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {submitSuccess && (
                <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{submitSuccess}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={closeResponseModal}
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-bold text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                >
                  {t('journey.missingInfo.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting || !responseText.trim() || Boolean(submitSuccess)}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-black bg-[#00cfff] text-black hover:bg-[#00b8e6] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {t('journey.missingInfo.submitting')}
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      {t('journey.missingInfo.submit')}
                    </>
                  )}
                </button>
              </div>
            </form>

            <section className="rounded-xl border border-[#00cfff]/30 bg-[#00cfff]/5 p-4">
              <h4 className="text-sm font-black text-gray-900">
                {t('journey.missingInfo.sensitiveTitle')}
              </h4>
              <p className="mt-1 text-xs text-gray-600 leading-relaxed">
                {t('journey.missingInfo.sensitiveCaption')}
              </p>
              <a
                href="https://clients.clio.com/login"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#00cfff] px-4 py-2.5 text-xs font-black text-black transition-colors hover:bg-[#00b8e6]"
              >
                <Send className="h-4 w-4" />
                {t('journey.missingInfo.openClioPortal')}
              </a>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientDocuments;
