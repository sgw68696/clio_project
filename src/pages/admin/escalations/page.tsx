import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import {
  loadAdminConversations,
  closeGenieConversation,
  type AdminConversationRow,
} from '@/lib/admin-journey-actions';

/**
 * Escalation queue.
 *
 * Real rows from `genie_conversations` where status = 'escalated' — the
 * conversations the personal-genie function escalated for a human. Previously
 * this page rendered a hardcoded mock of invented support tickets.
 *
 * The transcript lives on the conversations inbox, so each row links there
 * with the conversation already opened (`?c=<id>`); closing is done here with
 * the admin's own session client (RLS decides), not the service role.
 */

const timeAgo = (iso: string | null): string => {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return `${Math.floor(days / 30)} mo ago`;
};

const AdminEscalations = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [rows, setRows] = useState<AdminConversationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [closingId, setClosingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await loadAdminConversations({ onlyEscalated: true });
    setRows(result.rows);
    setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const reasonOf = (c: AdminConversationRow): string => {
    switch (c.escalationReason) {
      case 'user_requested_human':
        return t('adminEscalations.reason.userRequested');
      case 'model_flagged':
        return t('adminEscalations.reason.modelFlagged');
      default:
        return t('adminEscalations.reason.default');
    }
  };

  const handleMarkClosed = async (id: string) => {
    if (closingId) return;
    setClosingId(id);
    const ok = await closeGenieConversation(id);
    setClosingId(null);
    setConfirmId(null);
    if (!ok) {
      setError(t('adminEscalations.closeFailed'));
      return;
    }
    setError(null);
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100">
        <h2 className="text-base font-black text-gray-900">{t('adminEscalations.title')}</h2>
        <p className="text-xs text-gray-400">{t('adminEscalations.subtitle')}</p>
      </div>

      {error && (
        <p className="m-4 text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {error}
        </p>
      )}

      <div className="divide-y divide-gray-50">
        {loading && (
          <p className="px-5 py-10 text-center text-sm text-gray-400">
            <Loader2 className="w-4 h-4 animate-spin inline" />
          </p>
        )}
        {!loading && rows.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-gray-400">
            {t('adminEscalations.empty')}
          </p>
        )}
        {rows.map((c) => {
          const confirming = confirmId === c.id;
          return (
            <div
              key={c.id}
              className="flex items-center gap-4 px-4 py-3 hover:bg-gray-50 transition-colors"
            >
              <span className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-black flex-shrink-0">
                {c.clientName.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-gray-900">{c.clientName}</p>
                  <span className="text-13px font-black bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded uppercase">
                    {c.language}
                  </span>
                </div>
                <p className="text-sm text-gray-500 truncate">{c.title ?? 'Conversation'}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {c.service ? `${c.service} · ` : ''}
                  {timeAgo(c.updatedAt)}
                </p>
              </div>
              <span className="text-14px font-black px-2.5 py-1 rounded-full whitespace-nowrap bg-red-50 text-red-600">
                {reasonOf(c)}
              </span>
              <button
                onClick={() => navigate(`/admin/conversations?c=${c.id}`)}
                className="text-sm font-black text-[#009ab8] hover:underline cursor-pointer whitespace-nowrap"
              >
                {t('adminEscalations.viewTranscript')}
              </button>
              {confirming ? (
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="text-13px font-black text-gray-500">
                    {t('adminEscalations.confirmBody')}
                  </span>
                  <button
                    onClick={() => void handleMarkClosed(c.id)}
                    disabled={closingId !== null}
                    className="inline-flex items-center gap-1 text-xs font-black text-white bg-red-600 hover:bg-red-700 px-2.5 py-1.5 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {closingId === c.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      t('adminEscalations.confirm')
                    )}
                  </button>
                  <button
                    onClick={() => setConfirmId(null)}
                    className="text-xs font-black text-gray-500 hover:text-gray-700 cursor-pointer"
                  >
                    {t('adminEscalations.cancel')}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmId(c.id)}
                  disabled={closingId !== null}
                  className="text-sm font-black text-gray-600 hover:text-gray-900 cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {t('adminEscalations.markClosed')}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AdminEscalations;