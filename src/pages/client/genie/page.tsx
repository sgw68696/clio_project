import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useClientJourney } from '@/hooks/useClientJourney';
import { getMFAGateState, isMFAEnabled } from '@/lib/auth';
import { stageLabelKey } from '@/lib/journey-status';
import {
  fetchClientGenieConversations,
  fetchGenieConversationMessages,
  type ClientGenieConversationRow,
} from '@/lib/client-journey';
import {
  askPersonalGenie,
  PersonalGenieError,
  splitGenieContent,
  MAX_INPUT_LENGTH,
  type PersonalGenieCode,
  type GenieChatMessage,
} from '@/components/feature/genie/genieService';
import GenieMessage from '@/components/feature/genie/GenieMessage';

const SUGGESTION_KEYS = [
  'genie.pg.suggestion.stage',
  'genie.pg.suggestion.documents',
  'genie.pg.suggestion.needFromMe',
  'genie.pg.suggestion.stageMeaning',
] as const;

const TITLE_MAX_LENGTH = 60;

const ERROR_MESSAGE_KEYS: Partial<Record<PersonalGenieCode, string>> = {
  rate_limited: 'genie.pg.error.rate_limited',
  message_too_long: 'genie.pg.error.message_too_long',
  conversation_closed: 'genie.pg.error.conversation_closed',
  conversation_not_found: 'genie.pg.error.conversation_not_found',
};

const ClientGenie = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, refreshSession } = useAuth();
  const { profile, currentStep } = useClientJourney();

  const [threads, setThreads] = useState<ClientGenieConversationRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<GenieChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<PersonalGenieCode | null>(null);
  const [booting, setBooting] = useState(true);
  const [input, setInput] = useState('');
  const [retryDraft, setRetryDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeThread = threads.find((t) => t.id === activeId) ?? null;
  const escalated = activeThread?.status === 'escalated';
  const closed = activeThread?.status === 'closed';

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, pending, error, activeId]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const list = await fetchClientGenieConversations();
      if (cancelled) return;
      setThreads(list);
      const resume = list.find((t) => t.status === 'open' || t.status === 'escalated');
      if (resume) {
        setActiveId(resume.id);
        const rows = await fetchGenieConversationMessages(resume.id);
        if (cancelled) return;
        setMessages(rows.map((r) => ({ role: r.role, content: r.content })));
      }
      setBooting(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Staff replies are written by the admin portal. Poll only the conversation
  // the client is actively viewing so a client sees a Care Team response
  // without having to navigate away and back. This does not rely on the table
  // being configured for Supabase Realtime replication.
  useEffect(() => {
    if (!user || !activeId) return;
    let cancelled = false;
    const refreshMessages = async () => {
      const rows = await fetchGenieConversationMessages(activeId);
      if (!cancelled) setMessages(rows.map((row) => ({ role: row.role, content: row.content })));
    };
    const interval = window.setInterval(() => void refreshMessages(), 15_000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [user, activeId]);

  const applySendError = async (code: PersonalGenieCode) => {
    if (code === 'mfa_required') {
      if (!isMFAEnabled()) {
        await refreshSession();
        return;
      }
      // Same setup-vs-verify decision the route guard makes (aal-guard.tsx).
      const gate = await getMFAGateState();
      const mfaPath = gate === 'setup' ? 'setup' : 'verify';
      navigate(`/client/mfa/${mfaPath}?next=${encodeURIComponent('/client/genie')}`);
      return;
    }
    if (code === 'unauthenticated') {
      navigate('/client/login', { replace: true });
      return;
    }
    if (code === 'conversation_closed') {
      if (activeId) {
        setThreads((prev) =>
          prev.map((t) => (t.id === activeId ? { ...t, status: 'closed' as const } : t))
        );
      }
      setActiveId(null);
    } else if (code === 'conversation_not_found') {
      if (activeId) {
        setThreads((prev) => prev.filter((t) => t.id !== activeId));
      }
      setActiveId(null);
    }
    setError(code);
  };

  const handleSend = async (raw: string) => {
    const text = raw.trim();
    if (!text || pending || booting || closed) return;
    const userMsg: GenieChatMessage = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setPending(true);
    setError(null);
    setRetryDraft('');
    setInput('');
    try {
      const result = await askPersonalGenie(text, activeId);
      if (activeId === null) {
        const now = new Date().toISOString();
        const row: ClientGenieConversationRow = {
          id: result.conversationId,
          status: 'open',
          title: text.split(/\s+/).join(' ').slice(0, TITLE_MAX_LENGTH),
          language: null,
          created_at: now,
          updated_at: now,
        };
        setThreads((prev) => [row, ...prev]);
      }
      setActiveId(result.conversationId);
      if (result.escalated) {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === result.conversationId ? { ...t, status: 'escalated' as const } : t
          )
        );
      }
      setMessages((prev) => [...prev, { role: 'assistant', content: result.reply }]);
    } catch (err) {
      const code = err instanceof PersonalGenieError ? err.code : 'server_error';
      const errorConversationId =
        err instanceof PersonalGenieError ? err.conversationId : undefined;
      // The function creates the conversation before calling the model, so a
      // failed send (e.g. 502) already has a real conversation id. Adopt it so
      // a retry resumes the same thread instead of spawning a duplicate row.
      if (errorConversationId && activeId === null) {
        const now = new Date().toISOString();
        const row: ClientGenieConversationRow = {
          id: errorConversationId,
          status: 'open',
          title: text.split(/\s+/).join(' ').slice(0, TITLE_MAX_LENGTH),
          language: null,
          created_at: now,
          updated_at: now,
        };
        setThreads((prev) => [row, ...prev]);
        setActiveId(errorConversationId);
      }
      setMessages((prev) => prev.filter((m) => m !== userMsg));
      setInput(text);
      setRetryDraft(text);
      await applySendError(code);
    } finally {
      setPending(false);
      inputRef.current?.focus();
    }
  };

  const handleRetry = () => {
    if (pending || booting || !retryDraft) return;
    void handleSend(retryDraft);
  };

  const handleNewChat = () => {
    if (pending || booting) return;
    setActiveId(null);
    setMessages([]);
    setError(null);
    setRetryDraft('');
    setInput('');
    inputRef.current?.focus();
  };

  const openThread = async (id: string) => {
    if (id === activeId || pending) return;
    setActiveId(id);
    setError(null);
    setRetryDraft('');
    setInput('');
    const rows = await fetchGenieConversationMessages(id);
    setMessages(rows.map((r) => ({ role: r.role, content: r.content })));
  };

  const timeLabel = (iso: string) => {
    const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 1) return t('genie.pg.thread.time.justNow');
    if (mins < 60) return t('genie.pg.thread.time.min', { min: mins });
    const hours = Math.floor(mins / 60);
    if (hours < 24) return t('genie.pg.thread.time.hour', { hour: hours });
    return t('genie.pg.thread.time.day', { day: Math.floor(hours / 24) });
  };

  const canSend = !pending && !booting && input.trim().length > 0;

  const firstName = profile?.first_name ?? undefined;
  const stage = currentStep?.name ?? 'Genie Welcome';
  const greeting = t('genie.pg.greeting', {
    firstName: firstName ? `, ${firstName}` : '',
    stage: t(stageLabelKey(stage)),
  });

  const errorKey = (error && ERROR_MESSAGE_KEYS[error]) || 'genie.pg.error.retry';

  return (
    <div className="h-[calc(100vh-5.5rem)] lg:h-[calc(100vh-6rem)] bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden flex flex-col lg:flex-row">
      {/* ── Conversation rail ── */}
      <div className="w-full lg:w-64 max-h-44 lg:max-h-none border-b lg:border-b-0 lg:border-r border-gray-100 flex flex-col flex-shrink-0">
        <div className="p-3 border-b border-gray-100">
          <button
            onClick={handleNewChat}
            className="w-full bg-gray-900 text-white text-sm font-black px-3 py-2.5 rounded-lg hover:bg-gray-800 cursor-pointer transition-colors"
          >
            {t('genie.pg.thread.newChat')}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {threads.length === 0 && !booting ? (
            <p className="px-3 py-2 text-13px text-gray-400">{t('genie.pg.thread.empty')}</p>
          ) : (
            threads.map((th) => {
              const active = th.id === activeId;
              return (
                <button
                  key={th.id}
                  onClick={() => void openThread(th.id)}
                  aria-current={active ? 'true' : undefined}
                  className={`w-full text-left px-3 py-2.5 rounded-lg cursor-pointer transition-colors mb-1 ${
                    active ? 'bg-[#00cfff]/10' : 'hover:bg-gray-50'
                  }`}
                >
                  <p className="text-sm font-bold text-gray-900 truncate">
                    {th.title ?? t('genie.pg.thread.defaultTitle')}
                  </p>
                  <p className="text-14px text-gray-400">
                    {timeLabel(th.updated_at)}
                    {th.status === 'closed' && (
                      <span className="ml-1.5">{t('genie.pg.thread.closed')}</span>
                    )}
                    {th.status === 'escalated' && (
                      <span className="ml-1.5 text-amber-600">{t('genie.pg.thread.escalated')}</span>
                    )}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ── Chat column ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* ── Header ── */}
        <div className="flex items-center gap-3 px-4 py-3 bg-[#00cfff] flex-shrink-0">
          <button
            onClick={() => navigate('/client/dashboard')}
            aria-label={t('genie.pg.backAria')}
            className="text-gray-900 hover:text-black cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-8 h-8 rounded-full bg-white overflow-hidden border border-white/60 flex items-center justify-center shadow-sm">
            <span className="w-5 h-5 rounded-full bg-[#00cfff] flex items-center justify-center text-black font-black text-13px">G</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-black text-gray-900 leading-tight">{t('genie.title')}</p>
            <p className="text-14px font-semibold text-gray-900/70 leading-tight">{t('genie.pg.subtitle')}</p>
          </div>
          <span className="flex items-center gap-1.5 text-14px font-bold text-gray-900/70 bg-white/30 px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 bg-gray-900 rounded-full"></span>
            {t('genie.pg.online')}
          </span>
        </div>

        {/* ── Disclaimer ── */}
        <div className="px-4 py-1.5 bg-gray-50 border-b border-gray-100 flex-shrink-0">
          <p className="text-13px text-gray-500 text-center">
            {t('genie.pg.disclaimer')}
          </p>
        </div>

        {/* ── Messages ── */}
        <div ref={scrollRef} aria-live="polite" className="flex-1 overflow-y-auto px-4 py-4 bg-gray-50 space-y-3">
          {!booting && messages.length === 0 && !pending && !closed && (
            <div className="flex flex-col gap-4 pt-2">
              <div className="flex justify-start gap-2">
                <div className="w-6 h-6 rounded-full bg-[#00cfff] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-black font-black text-13px">G</span>
                </div>
                <div className="bg-white border border-gray-100 text-gray-900 text-sm leading-relaxed px-4 py-2.5 rounded-2xl rounded-bl-sm shadow-sm">
                  {splitGenieContent(greeting).map((part, idx) =>
                    part.type === 'link' ? (
                      <span key={idx}>{part.value}</span>
                    ) : part.bold ? (
                      <strong key={idx} className="font-bold">{part.value}</strong>
                    ) : (
                      <span key={idx}>{part.value}</span>
                    )
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {SUGGESTION_KEYS.map((key) => (
                  <button
                    key={key}
                    onClick={() => void handleSend(t(key))}
                    disabled={pending}
                    className="px-3 py-2 bg-white border border-gray-200 rounded-full text-xs font-bold text-gray-700 text-left cursor-pointer hover:border-[#00cfff] hover:text-gray-900 transition-colors disabled:opacity-50"
                  >
                    {t(key)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, idx) => (
            <GenieMessage key={idx} message={message} />
          ))}

          {pending && (
            <div className="flex justify-start gap-2">
              <div className="w-6 h-6 rounded-full bg-[#00cfff] flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-black font-black text-13px">G</span>
              </div>
              <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </div>
          )}
        </div>

        {/* ── Escalation banner ── */}
        {escalated && (
          <div className="mx-3 mb-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-lg flex-shrink-0">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-amber-800 leading-snug flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                {t('genie.pg.escalated.body')}
              </p>
              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                <button
                  onClick={() => navigate('/client/callback')}
                  className="text-xs font-black text-amber-900 underline underline-offset-2 cursor-pointer hover:text-amber-950 transition-colors whitespace-nowrap"
                >
                  {t('genie.pg.escalated.callbackCta')}
                </button>
                <button
                  onClick={handleNewChat}
                  disabled={pending}
                  className="text-xs font-semibold text-amber-700 underline underline-offset-2 cursor-pointer hover:text-amber-900 transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  {t('genie.pg.escalated.newChat')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Error ── */}
        {error && (
          <div className="mx-3 mb-2 px-3 py-2.5 bg-red-50 border border-red-100 rounded-lg flex-shrink-0">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-red-600 leading-snug">
                {t(errorKey, { max: MAX_INPUT_LENGTH })}
              </p>
              {retryDraft && (
                <button
                  onClick={handleRetry}
                  disabled={pending}
                  className="text-xs font-black text-red-600 underline underline-offset-2 cursor-pointer hover:text-red-700 transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {t('genie.retry')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* ── Input ── */}
        <div
          className="border-t border-gray-100 bg-white px-3 py-3 flex-shrink-0"
          title={closed ? t('genie.pg.closed.tooltip') : undefined}
        >
          <div className={`flex items-end gap-2 ${closed ? 'opacity-60' : ''}`}>
            <textarea
              id="genie-input"
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT_LENGTH))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend(input);
                }
              }}
              placeholder={closed ? t('genie.pg.closed.note') : t('genie.pg.placeholder')}
              aria-label={t('genie.messageAria')}
              disabled={pending || booting || closed}
              readOnly={closed}
              title={closed ? t('genie.pg.closed.tooltip') : undefined}
              maxLength={MAX_INPUT_LENGTH}
              className="flex-1 resize-none overflow-hidden border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors disabled:bg-gray-50 disabled:cursor-not-allowed"
            />
            <button
              onClick={() => void handleSend(input)}
              disabled={!canSend || closed}
              aria-label={t('genie.sendAria')}
              className="w-10 h-10 flex-shrink-0 flex items-center justify-center bg-[#00cfff] text-gray-900 rounded-full cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <i className="ri-send-plane-2-fill text-base"></i>
            </button>
          </div>
          {input.length >= MAX_INPUT_LENGTH - 200 && (
            <p className="text-13px text-gray-400 text-right mt-1.5">
              {input.length}/{MAX_INPUT_LENGTH}
            </p>
          )}
          {closed && (
            <p className="text-13px text-gray-500 mt-2">
              {t('genie.pg.closed.note')}{' '}
              <button
                onClick={handleNewChat}
                className="font-bold text-gray-900 underline underline-offset-2 cursor-pointer hover:text-black transition-colors"
              >
                {t('genie.pg.escalated.newChat')}
              </button>
            </p>
          )}
        </div>

        {/* ── AI notice ── */}
        <p className="px-4 py-2 border-t border-gray-100 bg-white text-13px text-gray-400 text-center flex-shrink-0">
          {t('genie.pg.aiNotice')}
        </p>
      </div>
    </div>
  );
};

export default ClientGenie;
