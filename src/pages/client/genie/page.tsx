import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  askGenie,
  GenieServiceError,
  type GenieChatMessage,
  type GenieErrorCode,
} from '@/components/feature/genie/genieService';
import GenieMessage from '@/components/feature/genie/GenieMessage';
import GenieInput from '@/components/feature/genie/GenieInput';

const SUGGESTIONS = [
  'What stage is my case at?',
  'What documents do I need?',
  'How long will this take?',
  'Who is my Care Team member?',
];

const ClientGenie = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<GenieChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<GenieErrorCode | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, pending, error]);

  const requestReply = async (history: GenieChatMessage[]) => {
    setPending(true);
    setError(null);
    try {
      const reply = await askGenie(history);
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      setError(err instanceof GenieServiceError ? err.code : 'server');
    } finally {
      setPending(false);
    }
  };

  const handleSend = (text: string) => {
    if (pending) return;
    const next = [...messages, { role: 'user' as const, content: text }];
    setMessages(next);
    requestReply(next);
  };

  const handleRetry = () => {
    if (pending || messages.length === 0) return;
    requestReply(messages);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* ── Header ── */}
      <div className="flex items-center gap-3 px-4 py-3 bg-[#00cfff] flex-shrink-0">
        <button
          onClick={() => navigate('/client/dashboard')}
          className="text-gray-900 hover:text-black cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="w-8 h-8 rounded-full bg-white overflow-hidden border border-white/60 flex items-center justify-center shadow-sm">
          <span className="w-5 h-5 rounded-full bg-[#00cfff] flex items-center justify-center text-black font-black text-[10px]">G</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-black text-gray-900 leading-tight">Ask the Genie</p>
          <p className="text-[11px] font-semibold text-gray-900/70 leading-tight">Personal AI assistant for your case</p>
        </div>
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-gray-900/70 bg-white/30 px-2 py-0.5 rounded-full">
          <span className="w-1.5 h-1.5 bg-gray-900 rounded-full"></span>
          Online
        </span>
      </div>

      {/* ── Disclaimer ── */}
      <div className="px-4 py-1.5 bg-gray-50 border-b border-gray-100 flex-shrink-0">
        <p className="text-[10px] text-gray-500 text-center">
          The Genie provides procedural guidance only — not legal advice.
        </p>
      </div>

      {/* ── Messages ── */}
      <div ref={scrollRef} aria-live="polite" className="flex-1 overflow-y-auto px-4 py-4 bg-gray-50 space-y-3">
        {messages.length === 0 && !pending && (
          <div className="flex flex-col gap-4 pt-2">
            <div className="flex justify-start gap-2">
              <div className="w-6 h-6 rounded-full bg-[#00cfff] flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-black font-black text-[10px]">G</span>
              </div>
              <div className="bg-white border border-gray-100 text-gray-900 text-sm leading-relaxed px-4 py-2.5 rounded-2xl rounded-bl-sm shadow-sm">
                Hello! I'm your personal Genie. I can see your case is currently at the <strong>Genie Workshop</strong> stage — your documents are being prepared. How can I help you today?
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSend(s)}
                  disabled={pending}
                  className="px-3 py-2 bg-white border border-gray-200 rounded-full text-xs font-bold text-gray-700 text-left cursor-pointer hover:border-[#00cfff] hover:text-gray-900 transition-colors disabled:opacity-50"
                >
                  {s}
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
              <span className="text-black font-black text-[10px]">G</span>
            </div>
            <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
            </div>
          </div>
        )}
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="mx-3 mb-2 px-3 py-2.5 bg-red-50 border border-red-100 rounded-lg flex-shrink-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs text-red-600 leading-snug">
              {error === 'network' && 'Connection problem. Please try again.'}
              {error === 'rate_limited' && "You're sending messages too quickly. Wait a moment."}
              {error === 'server' && 'The Genie is unavailable right now. Try again later.'}
            </p>
            <button
              onClick={handleRetry}
              disabled={pending}
              className="text-xs font-black text-red-600 underline underline-offset-2 cursor-pointer hover:text-red-700 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* ── Input ── */}
      <GenieInput onSend={handleSend} disabled={pending} />

      <p className="px-4 py-2 border-t border-gray-100 bg-white text-[10px] text-gray-400 text-center flex-shrink-0">
        The Genie provides procedural guidance only — not legal advice.
      </p>
    </div>
  );
};

export default ClientGenie;
