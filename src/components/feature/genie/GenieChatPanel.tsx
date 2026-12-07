import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import GenieMessage from './GenieMessage';
import GenieInput from './GenieInput';
import GenieSuggestions from './GenieSuggestions';

const GENIE_IMAGE_SRC = `${import.meta.env.BASE_URL}genie.webp`;
import {
  askGenie,
  GenieServiceError,
  type GenieChatMessage,
  type GenieErrorCode,
} from './genieService';

interface GenieChatPanelProps {
  open: boolean;
  onClose: () => void;
}

const GenieChatPanel = ({ open, onClose }: GenieChatPanelProps) => {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<GenieChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<GenieErrorCode | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, pending, error, open]);

  useEffect(() => {
    if (open) {
      document.getElementById('genie-input')?.focus();
    }
  }, [open]);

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
    <div role="dialog" aria-label={t('genie.dialogLabel')} className="flex flex-col h-full bg-white overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3.5 bg-[#00cfff] flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-white overflow-hidden border border-white/60 flex items-center justify-center shadow-sm">
            <img
              src={GENIE_IMAGE_SRC}
              alt=""
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h2 className="text-sm font-black text-gray-900 leading-tight">{t('genie.title')}</h2>
            <p className="text-[14px] font-semibold text-gray-900/70 leading-tight">{t('genie.subtitle')}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label={t('genie.close')}
          className="w-8 h-8 flex items-center justify-center cursor-pointer text-gray-900 hover:text-black transition-colors"
        >
          <i className="ri-close-line text-xl"></i>
        </button>
      </div>

      <div className="px-4 py-1.5 bg-gray-50 border-b border-gray-100 flex-shrink-0">
        <p className="text-[12px] text-gray-500 text-center">
          {t('genie.disclaimerTop')}
        </p>
      </div>

      <div ref={scrollRef} aria-live="polite" className="flex-1 overflow-y-auto px-4 py-4 bg-gray-50 space-y-3">
        {messages.length === 0 && !pending && (
          <div className="flex flex-col gap-4 pt-2">
            <div className="flex justify-start gap-2">
              <div className="w-6 h-6 rounded-full bg-[#00cfff] flex items-center justify-center flex-shrink-0 mt-0.5">
                <i className="ri-sparkling-2-line text-xs text-gray-900"></i>
              </div>
              <div className="bg-white border border-gray-100 text-[14px] leading-5 text-gray-900 px-4 py-2.5 rounded-2xl rounded-bl-sm shadow-sm">
                {t('genie.welcome')}
              </div>
            </div>
            <GenieSuggestions onSuggest={handleSend} disabled={pending} />
          </div>
        )}

        {messages.map((message, idx) => (
          <GenieMessage key={idx} message={message} />
        ))}

        {pending && (
          <div className="flex justify-start gap-2">
            <div className="w-6 h-6 rounded-full bg-[#00cfff] flex items-center justify-center flex-shrink-0 mt-0.5">
              <i className="ri-sparkling-2-line text-xs text-gray-900"></i>
            </div>
            <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mx-3 mb-2 px-3 py-2.5 bg-red-50 border border-red-100 rounded-lg flex-shrink-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs text-red-600 leading-snug">{t(`genie.error.${error}`)}</p>
            <button
              onClick={handleRetry}
              disabled={pending}
              className="text-xs font-black text-red-600 underline underline-offset-2 cursor-pointer hover:text-red-700 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {t('genie.retry')}
            </button>
          </div>
          <Link to="/contact-us" className="text-xs font-bold text-[#009ab8] hover:underline">
            {t('genie.contactInstead')}
          </Link>
        </div>
      )}

      <GenieInput onSend={handleSend} disabled={pending} />

      <p className="px-4 py-2 border-t border-gray-100 bg-white text-[14px] leading-5 text-gray-400 text-center flex-shrink-0">
        {t('genie.footerNote')}
      </p>
    </div>
  );
};

export default GenieChatPanel;
