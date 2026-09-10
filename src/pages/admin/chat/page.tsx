import { useEffect, useRef, useState } from 'react';
import {
  askGenie,
  GenieServiceError,
  type GenieChatMessage,
  type GenieErrorCode,
} from '@/components/feature/genie/genieService';
import MessageContent from '../components/MessageContent';

interface Thread {
  id: string;
  title: string;
  updated: string;
  messages: GenieChatMessage[];
}

const INITIAL_THREADS: Thread[] = [
  {
    id: 't1',
    title: 'Divorce pricing review',
    updated: '2 min ago',
    messages: [
      { role: 'user', content: 'Verify the Confident divorce package is still $1,799' },
      { role: 'assistant', content: 'Yes — the **Confident Divorce** package is **$1,799** and includes full support plus property division. See [/divorces] for details.' },
    ],
  },
  {
    id: 't2',
    title: 'Eviction bulk pricing QA',
    updated: '1 hr ago',
    messages: [
      { role: 'user', content: 'How do you answer bulk eviction pricing questions?' },
    ],
  },
  {
    id: 't3',
    title: 'New KB wording test',
    updated: 'Yesterday',
    messages: [],
  },
];

const MAX_HISTORY = 10;
const SUGGESTIONS = [
  'What services do you offer?',
  'How much does a divorce cost?',
  'What is your refund policy?',
  'How do I contact support?',
];

const AdminChat = () => {
  const [threads, setThreads] = useState<Thread[]>(INITIAL_THREADS);
  const [activeId, setActiveId] = useState(INITIAL_THREADS[0].id);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<GenieErrorCode | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const active = threads.find((t) => t.id === activeId) ?? threads[0];

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [active?.messages, pending, activeId]);

  const requestReply = async (threadId: string, history: GenieChatMessage[]) => {
    setPending(true);
    setError(null);
    try {
      const reply = await askGenie(history.slice(-MAX_HISTORY));
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                updated: 'just now',
                messages: [...history, { role: 'assistant' as const, content: reply }],
              }
            : t
        )
      );
    } catch (err) {
      setError(err instanceof GenieServiceError ? err.code : 'server');
    } finally {
      setPending(false);
    }
  };

  const handleSend = (text: string) => {
    if (pending) return;
    const history: GenieChatMessage[] = [...active.messages, { role: 'user', content: text }];
    setThreads((prev) =>
      prev.map((t) => (t.id === activeId ? { ...t, messages: history, updated: 'just now' } : t))
    );
    requestReply(activeId, history);
  };

  const createThread = () => {
    const id = `t${Date.now()}`;
    const thread: Thread = { id, title: 'New conversation', updated: 'now', messages: [] };
    setThreads((prev) => [thread, ...prev]);
    setActiveId(id);
  };

  return (
    <div className="h-[calc(100vh-8rem)] bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden flex flex-col lg:flex-row">
      {/* Thread list */}
      <div className="w-full lg:w-64 border-b lg:border-b-0 lg:border-r border-gray-100 flex flex-col flex-shrink-0">
        <div className="p-3 border-b border-gray-100">
          <button
            onClick={createThread}
            className="w-full bg-gray-900 text-white text-sm font-black px-3 py-2.5 rounded-lg hover:bg-gray-800 cursor-pointer transition-colors"
          >
            + New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {threads.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveId(t.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg cursor-pointer transition-colors mb-1 ${
                t.id === activeId ? 'bg-[#00cfff]/10' : 'hover:bg-gray-50'
              }`}
            >
              <p className="text-sm font-bold text-gray-900 truncate">{t.title}</p>
              <p className="text-[11px] text-gray-400">{t.updated}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-0.5 bg-[#00cfff]/15 text-[#009ab8] text-[10px] font-black uppercase tracking-wider rounded-full">
              Internal
            </span>
            <h2 className="text-sm font-black text-gray-900">{active.title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 py-1.5 bg-gray-50 border-b border-gray-100 flex-shrink-0">
          <p className="text-[10px] text-gray-500">
            Private team bot — answers grounded in the knowledge base.
          </p>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 bg-gray-50 space-y-3">
          {active.messages.length === 0 && !pending && (
            <div className="flex flex-col gap-3 py-6">
              <div className="bg-white border border-gray-100 text-gray-900 text-sm leading-relaxed px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm max-w-[85%]">
                Hi — I'm the Genie, ready for your team's internal questions. Try one of these:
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

          {active.messages.map((m, idx) =>
            m.role === 'user' ? (
              <div key={idx} className="flex justify-end">
                <div className="max-w-[85%] bg-gray-900 text-white text-sm leading-relaxed px-4 py-2.5 rounded-2xl rounded-br-sm whitespace-pre-wrap break-words">
                  {m.content}
                </div>
              </div>
            ) : (
              <div key={idx} className="flex justify-start gap-2">
                <div className="w-6 h-6 rounded-full bg-[#00cfff] flex items-center justify-center flex-shrink-0 mt-0.5 text-black font-black text-xs">
                  G
                </div>
                <div className="bg-white border border-gray-100 text-gray-900 text-sm leading-relaxed px-4 py-2.5 rounded-2xl rounded-bl-sm shadow-sm whitespace-pre-wrap break-words max-w-[85%]">
                  <MessageContent content={m.content} />
                </div>
              </div>
            )
          )}

          {pending && (
            <div className="flex justify-start gap-2">
              <div className="w-6 h-6 rounded-full bg-[#00cfff] flex items-center justify-center flex-shrink-0 mt-0.5 text-black font-black text-xs">
                G
              </div>
              <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </div>
          )}

          {error && (
            <div className="mx-0 px-3 py-2.5 bg-red-50 border border-red-100 rounded-lg flex-shrink-0">
              <p className="text-xs text-red-600 leading-snug">
                {error === 'network' && 'Connection problem. Please try again.'}
                {error === 'rate_limited' && "You're sending messages too quickly. Wait a moment."}
                {error === 'server' && 'The Genie is unavailable right now. Try again later.'}
              </p>
              <button
                onClick={() => requestReply(activeId, active.messages)}
                disabled={pending || active.messages.length === 0}
                className="text-xs font-black text-red-600 underline underline-offset-2 cursor-pointer hover:text-red-700 mt-1 disabled:opacity-50"
              >
                Retry
              </button>
            </div>
          )}
        </div>

        <ChatInput onSend={handleSend} disabled={pending} />
      </div>
    </div>
  );
};

const ChatInput = ({ onSend, disabled }: { onSend: (t: string) => void; disabled: boolean }) => {
  const [value, setValue] = useState('');
  const canSend = !disabled && value.trim().length > 0;

  const submit = () => {
    if (!canSend) return;
    onSend(value.trim());
    setValue('');
  };

  return (
    <div className="border-t border-gray-100 bg-white px-3 py-3 flex-shrink-0">
      <div className="flex items-end gap-2">
        <textarea
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Ask the Genie an internal question..."
          maxLength={1000}
          aria-label="Message"
          className="flex-1 resize-none overflow-hidden border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
        />
        <button
          onClick={submit}
          disabled={!canSend}
          aria-label="Send"
          className="w-10 h-10 flex-shrink-0 flex items-center justify-center bg-[#00cfff] text-black rounded-full cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <i className="ri-send-plane-2-fill text-base"></i>
        </button>
      </div>
    </div>
  );
};

export default AdminChat;
