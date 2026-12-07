import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, X, Mail, Clock, Loader2, Send } from 'lucide-react';
import MessageContent from '../components/MessageContent';
import {
  fetchAdminMessages,
  closeGenieConversation,
  sendAdminGenieMessage,
  type AdminConversationRow,
} from '@/lib/admin-journey-actions';
import { useAdminData } from '../context/AdminDataContext';

const EMPTY_CONVERSATIONS: AdminConversationRow[] = [];

/**
 * Conversation inbox.
 *
 * Reads `genie_conversations` + `genie_messages` — the same rows the Personal
 * Genie writes from the browser. The previous version rendered five invented
 * transcripts (mt@example.com, rk@example.com, av@example.com) with fictional
 * replies, which meant staff reading this screen were reading a script, not a
 * client. There is no seed data here on purpose.
 */

const STATUSES = ['all', 'open', 'closed', 'escalated'] as const;
type StatusFilter = (typeof STATUSES)[number];

const statusClass: Record<string, string> = {
  open: 'bg-emerald-50 text-emerald-700',
  closed: 'bg-gray-100 text-gray-600',
  escalated: 'bg-red-50 text-red-600',
};

const fmtDateTime = (iso: string | null): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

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

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  es: 'Spanish',
};

/** `genie_conversations.language` → the name staff recognise the site by. */
const languageName = (code: string | null | undefined): string => {
  if (!code) return '—';
  return LANGUAGE_NAMES[code.toLowerCase()] ?? '—';
};

const PANEL_MIN_WIDTH = 384;
const PANEL_MAX_WIDTH = 1250;

interface Msg {
  role: string;
  content: string;
  created_at: string;
}

const AdminConversations = () => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const conversationParam = params.get('c');
  const autoOpenedId = useRef<string | null>(null);
  const { conversations } = useAdminData();
  const refetchConversations = conversations.refetch;
  const rows = conversations.data ?? EMPTY_CONVERSATIONS;
  const loading = conversations.loading;
  const error = conversations.error;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [selected, setSelected] = useState<AdminConversationRow | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [replyDraft, setReplyDraft] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const [confirmClose, setConfirmClose] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  // Thread panel width: dragged from the left-edge handle on desktop,
  // clamped to PANEL_MIN_WIDTH…PANEL_MAX_WIDTH (~30% wider than default).
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelWidth, setPanelWidth] = useState<number | null>(null);
  // A drag can end outside the panel, so the follow-up click would land on the
  // overlay and close the thread. Suppress it for a beat after a resize.
  const lastResizeEnd = useRef(0);

  const startPanelResize = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startW = panelWidth ?? panelRef.current?.offsetWidth ?? 480;
    const startX = e.clientX;
    const onMove = (ev: MouseEvent) => {
      const next = startW + (startX - ev.clientX);
      const maxWidth = Math.min(PANEL_MAX_WIDTH, window.innerWidth - 32);
      setPanelWidth(Math.min(maxWidth, Math.max(PANEL_MIN_WIDTH, Math.round(next))));
    };
    const onUp = () => {
      lastResizeEnd.current = Date.now();
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const openThread = useCallback(async (row: AdminConversationRow) => {
    setSelected(row);
    setConfirmClose(false);
    setCloseError(null);
    setReplyDraft('');
    setReplyError(null);
    setLoadingThread(true);
    const thread = await fetchAdminMessages(row.id);
    setMessages(thread);
    setLoadingThread(false);
  }, []);

  // Client follow-ups can arrive while a staff member has this thread open.
  // Polling keeps this working even when Realtime publication is not enabled.
  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    const refreshMessages = async () => {
      const thread = await fetchAdminMessages(selected.id);
      if (!cancelled) setMessages(thread);
    };
    const interval = window.setInterval(() => void refreshMessages(), 10_000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [selected?.id]);

  /**
   * Resolve an escalated conversation from inside the transcript: same
   * `closeGenieConversation` the escalations queue uses, so RLS and the
   * column-level grant decide — then the pill flips to Closed in place.
   * Shown only for `escalated` rows; open chats are closed from the queue.
   */
  const markClosed = useCallback(async () => {
    if (!selected || closing || selected.status !== 'escalated') return;
    const id = selected.id;
    setClosing(true);
    const ok = await closeGenieConversation(id);
    setClosing(false);
    setConfirmClose(false);
    if (!ok) {
      setCloseError(t('adminEscalations.closeFailed'));
      return;
    }
    setCloseError(null);
    setSelected((prev) => (prev && prev.id === id ? { ...prev, status: 'closed' } : prev));
    await refetchConversations(true);
  }, [selected, closing, t, refetchConversations]);

  const sendReply = useCallback(async () => {
    if (!selected || sendingReply || selected.status !== 'escalated') return;
    const content = replyDraft.trim();
    if (!content) return;
    setSendingReply(true);
    setReplyError(null);
    const message = await sendAdminGenieMessage(selected.id, content);
    setSendingReply(false);
    if (!message) {
      setReplyError('Your reply could not be sent. Please try again.');
      return;
    }
    setMessages((current) => [...current, message]);
    setReplyDraft('');
    await refetchConversations(true);
  }, [selected, sendingReply, replyDraft, refetchConversations]);

  // Escalations deep-link: `/admin/conversations?c=<id>` opens that
  // conversation's transcript on load.
  useEffect(() => {
    if (loading || rows.length === 0 || !conversationParam) return;
    if (autoOpenedId.current === conversationParam) return;
    const row = rows.find((r) => r.id === conversationParam);
    if (row) {
      autoOpenedId.current = conversationParam;
      void openThread(row);
    }
  }, [conversationParam, rows, loading, openThread]);

  const closeThread = useCallback(() => {
    setSelected(null);
    if (conversationParam !== null) {
      setParams(query ? { q: query } : {});
    }
  }, [conversationParam, query, setParams]);

  const handleOverlayClick = () => {
    if (Date.now() - lastResizeEnd.current < 300) return;
    closeThread();
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesStatus = statusFilter === 'all' || row.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return [
        row.clientName,
        row.clientEmail,
        row.title ?? '',
        row.lastMessage ?? '',
        row.id,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [rows, query, statusFilter]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {})}
            placeholder="Search by name, email, topic, or ID..."
            className="w-full bg-white border border-gray-200 rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-2 rounded-lg text-xs font-black cursor-pointer capitalize transition-colors ${
                statusFilter === s
                  ? 'bg-gray-900 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {error}
        </p>
      )}

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="divide-y divide-gray-50">
          {loading && (
            <p className="px-5 py-10 text-center text-sm text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin inline" />
            </p>
          )}
          {!loading && filtered.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-gray-400">
              {rows.length === 0
                ? 'No conversations yet. They appear here when a client chats with the Genie.'
                : 'No conversations match your filters.'}
            </p>
          )}
          {filtered.map((c) => (
            <button
              key={c.id}
              onClick={() => void openThread(c)}
              className="w-full text-left flex items-center gap-4 px-4 py-3 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-black flex-shrink-0">
                {c.clientName.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-gray-900">{c.clientName}</p>
                <p className="text-sm text-gray-500 truncate">{c.title ?? 'Conversation'}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {c.messageCount} messages · {timeAgo(c.updatedAt)}
                </p>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <span
                  className={`text-14px font-black px-2.5 py-1 rounded-full whitespace-nowrap capitalize ${statusClass[c.status] ?? 'bg-gray-100 text-gray-600'}`}
                >
                  {c.status}
                </span>
                <span className="text-13px font-black text-gray-500 whitespace-nowrap text-right">
                  {languageName(c.language)}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex justify-end"
          onClick={handleOverlayClick}
        >
          <div
            ref={panelRef}
            style={panelWidth !== null ? { width: panelWidth } : undefined}
            className="relative w-full max-w-md lg:w-[60rem] lg:max-w-[calc(100vw-2rem)] lg:min-w-[24rem] bg-white h-full flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              onMouseDown={startPanelResize}
              aria-hidden="true"
              className="hidden lg:block absolute left-0 top-0 h-full w-2 -translate-x-1/2 cursor-col-resize hover:bg-[#00cfff]/70 transition-colors"
            />
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 flex-shrink-0">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-black">
                  {selected.clientName.charAt(0).toUpperCase()}
                </span>
                <div>
                  <p className="text-sm font-black text-gray-900">{selected.clientName}</p>
                  <p className="text-xs text-gray-400">
                    {selected.id.slice(0, 8)} · {selected.title ?? 'Conversation'}
                  </p>
                </div>
              </div>
              <button
                onClick={closeThread}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4 px-5 py-3 bg-gray-50 border-b border-gray-100 text-xs text-gray-500 flex-shrink-0">
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> {selected.clientEmail}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> {fmtDateTime(selected.createdAt)}
              </span>
            </div>

            <div className="flex items-center gap-2 px-5 py-2 border-b border-gray-100 flex-shrink-0 flex-wrap">
              <span
                className={`text-14px font-black px-2.5 py-1 rounded-full capitalize ${statusClass[selected.status] ?? 'bg-gray-100 text-gray-600'}`}
              >
                {selected.status}
              </span>
              <div className="ml-auto flex items-center gap-2">
                <span className="text-14px text-gray-400">{messages.length} messages</span>
                {selected.status === 'escalated' &&
                  (confirmClose ? (
                    <>
                      <button
                        onClick={() => void markClosed()}
                        disabled={closing}
                        className="inline-flex items-center gap-1 text-xs font-black text-white bg-red-600 hover:bg-red-700 px-2.5 py-1.5 rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        {closing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          t('adminEscalations.confirm')
                        )}
                      </button>
                      <button
                        onClick={() => setConfirmClose(false)}
                        className="text-xs font-black text-gray-500 hover:text-gray-700 cursor-pointer"
                      >
                        {t('adminEscalations.cancel')}
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => {
                        setCloseError(null);
                        setConfirmClose(true);
                      }}
                      disabled={closing}
                      className="text-sm font-black text-gray-600 hover:text-gray-900 cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      {t('adminEscalations.markClosed')}
                    </button>
                  ))}
              </div>
            </div>

            {closeError && (
              <p className="px-5 py-2 text-xs text-red-500 bg-red-50 border-b border-red-100 flex-shrink-0">
                {closeError}
              </p>
            )}

            {replyError && (
              <p className="px-5 py-2 text-xs text-red-500 bg-red-50 border-b border-red-100 flex-shrink-0">
                {replyError}
              </p>
            )}

            <div className="flex-1 overflow-y-auto px-4 py-4 bg-gray-50 space-y-3">
              {loadingThread && (
                <p className="text-center text-xs text-gray-400 py-6">
                  <Loader2 className="w-4 h-4 animate-spin inline" />
                </p>
              )}
              {!loadingThread && messages.length === 0 && (
                <p className="text-center text-xs text-gray-400 py-6">No messages yet.</p>
              )}
              {messages.map((m, idx) =>
                m.role === 'user' ? (
                  <div key={idx} className="flex justify-start">
                    <div className="max-w-[85%] bg-white border border-gray-200 text-gray-900 text-sm leading-relaxed px-4 py-2.5 rounded-2xl rounded-bl-sm shadow-sm whitespace-pre-wrap break-words">
                      {m.content}
                      <p className="text-13px text-gray-400 mt-1">
                        {fmtDateTime(m.created_at)}
                      </p>
                    </div>
                  </div>
                ) : m.role === 'admin' ? (
                  <div key={idx} className="flex justify-end">
                    <div className="max-w-[85%]">
                      <p className="text-[11px] font-black text-gray-600 mb-1 mr-1 text-right">Care Team</p>
                      <div className="bg-amber-50 border border-amber-200 text-gray-900 text-sm leading-relaxed px-4 py-2.5 rounded-2xl rounded-br-sm shadow-sm whitespace-pre-wrap break-words">
                        {m.content}
                        <p className="text-13px text-gray-400 mt-1">
                          {fmtDateTime(m.created_at)}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div key={idx} className="flex justify-end">
                    <div className="bg-[#00cfff]/15 border border-[#00cfff]/40 text-gray-900 text-sm leading-relaxed px-4 py-2.5 rounded-2xl rounded-br-sm shadow-sm whitespace-pre-wrap break-words max-w-[85%]">
                      <MessageContent content={m.content} />
                      <p className="text-13px text-gray-400 mt-1">
                        {fmtDateTime(m.created_at)}
                      </p>
                    </div>
                  </div>
                )
              )}
            </div>

            {selected.status === 'escalated' && (
            <div className="border-t border-gray-100 bg-white px-4 py-3 flex-shrink-0">
              <label htmlFor="care-team-reply" className="block text-xs font-black text-gray-700 mb-1.5">
                Reply as Care Team
              </label>
              <div className="flex items-end gap-2">
                <textarea
                  id="care-team-reply"
                  rows={2}
                  value={replyDraft}
                  onChange={(event) => setReplyDraft(event.target.value.slice(0, 10000))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      void sendReply();
                    }
                  }}
                  disabled={sendingReply}
                  placeholder="Ask the client for what is needed…"
                  className="flex-1 resize-none border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#00cfff] disabled:bg-gray-50 disabled:cursor-not-allowed"
                />
                <button
                  onClick={() => void sendReply()}
                  disabled={sendingReply || !replyDraft.trim()}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gray-900 text-white hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Send Care Team reply"
                >
                  {sendingReply ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-gray-400">Enter sends. Shift+Enter adds a new line.</p>
            </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminConversations;
