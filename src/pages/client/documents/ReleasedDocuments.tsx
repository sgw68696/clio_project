import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, FileCheck2, Loader2 } from 'lucide-react';
import {
  fetchClientReleasedDocuments,
  getClientDownloadUrl,
  type ClientReleasedDocument,
} from '@/lib/department-actions';

/**
 * Documents the Owner approved and released. The list comes from
 * client_released_documents(); each download is a 60-second link signed by
 * the client-document-download edge function after the database confirms
 * the release is still active. Unapproved documents never appear here.
 */
export default function ReleasedDocuments({ matterId }: { matterId: string }) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<ClientReleasedDocument[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchClientReleasedDocuments()
      .then((data) => { if (!cancelled) setRows(data.filter((row) => row.matter_id === matterId)); })
      .catch(() => { if (!cancelled) setRows([]); })
      .finally(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, [matterId]);

  if (!loaded || rows.length === 0) return null;

  const download = async (releaseId: string) => {
    setBusy(releaseId);
    setError(null);
    try {
      window.location.assign(await getClientDownloadUrl(releaseId));
    } catch {
      setError(t('journey.documents.released.error'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="bg-white border border-emerald-100 rounded-xl shadow-sm p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 flex-shrink-0">
          <FileCheck2 className="w-4 h-4" />
        </span>
        <div>
          <h2 className="text-sm font-black text-gray-900">{t('journey.documents.released.title')}</h2>
          <p className="text-xs text-gray-500">{t('journey.documents.released.subtitle')}</p>
        </div>
      </div>
      <ul className="divide-y divide-gray-100">
        {rows.map((row) => (
          <li key={row.release_id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-900 truncate">{row.document_name}</p>
              <p className="text-xs text-gray-500">
                {t('journey.documents.released.releasedOn', { date: new Date(row.released_at).toLocaleDateString() })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void download(row.release_id)}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {busy === row.release_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              {t('journey.documents.released.download')}
            </button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
    </section>
  );
}
