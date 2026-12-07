import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import GenieChatPanel from './GenieChatPanel';

const HIDDEN_PATH_PREFIXES = ['/checkout', '/small-claims-checkout', '/business-formation-checkout', '/admin', '/client'];

const GENIE_IMAGE_SRC = `${import.meta.env.BASE_URL}genie.webp`;

const GenieMascot = () => (
  <svg viewBox="0 0 64 64" className="w-full h-full" role="img" aria-label="Genie">
    <defs>
      <linearGradient id="genie-avatar-gradient" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#8fe9ff" />
        <stop offset="100%" stopColor="#00cfff" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="34" r="24" fill="url(#genie-avatar-gradient)" />
    <path d="M11 30c1-11 9.5-19 21-19s20 8 21 19c-6.5-5-13.5-7.5-21-7.5S17.5 25 11 30z" fill="#111827" />
    <path d="M27 12l5-4 5 4-5 4z" fill="#00cfff" />
    <circle cx="32" cy="11.5" r="1.6" fill="#fff" />
    <circle cx="24.5" cy="36" r="2.6" fill="#111827" />
    <circle cx="39.5" cy="36" r="2.6" fill="#111827" />
    <path d="M25 44c2.2 2.6 4.6 3.9 7 3.9s4.8-1.3 7-3.9" stroke="#111827" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <circle cx="19.5" cy="42" r="2.4" fill="#ffffff" opacity="0.55" />
    <circle cx="44.5" cy="42" r="2.4" fill="#ffffff" opacity="0.55" />
    <path d="M50 15l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#fff" opacity="0.9" />
  </svg>
);

const GenieWidget = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const location = useLocation();
  const hidden = HIDDEN_PATH_PREFIXES.some((prefix) => location.pathname.startsWith(prefix));

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  if (hidden) {
    return null;
  }

  return (
    <>
      <div className="fixed bottom-6 right-6 z-[60] group transition-all duration-300">
        <span
          className="absolute inset-0 rounded-full bg-[#00cfff] blur-md animate-genie-glow pointer-events-none"
          aria-hidden="true"
        ></span>

        <button
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? t('genie.close') : t('genie.launcher')}
          aria-expanded={open}
          aria-controls="genie-chat-panel"
          className="relative w-20 h-20 cursor-pointer animate-genie-float focus:outline-none focus-visible:ring-4 focus-visible:ring-[#00cfff]/50 rounded-full"
        >
          {imageFailed ? (
            <span className="absolute inset-0 rounded-full bg-white shadow-xl shadow-black/25 border-2 border-white overflow-hidden flex items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
              <GenieMascot />
            </span>
          ) : (
            <img
              src={GENIE_IMAGE_SRC}
              alt=""
              onError={() => setImageFailed(true)}
              className="w-full h-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.3)] transition-transform duration-200 group-hover:scale-105 group-active:scale-95"
            />
          )}
        </button>

        <span
          className="hidden sm:flex absolute right-full top-1/2 -translate-y-1/2 mr-3 items-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
          aria-hidden="true"
        >
          <span className="bg-gray-900 text-white text-xs font-black px-3 py-1.5 rounded-full whitespace-nowrap shadow-lg">
            {open ? t('genie.close') : t('genie.launcher')}
          </span>
          <span className="w-2 h-2 bg-gray-900 rotate-45 -ml-1"></span>
        </span>
      </div>

      <div
        id="genie-chat-panel"
        className={`fixed inset-x-0 top-0 bottom-28 z-[55] sm:inset-auto sm:bottom-28 sm:right-6 sm:w-[420px] sm:h-[660px] sm:max-h-[calc(100vh-8rem)] transition-all duration-300 ease-in-out ${
          open ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <div className="w-full h-full bg-white sm:rounded-2xl overflow-hidden shadow-2xl border border-gray-100">
          <GenieChatPanel open={open} onClose={() => setOpen(false)} />
        </div>
      </div>
    </>
  );
};

export default GenieWidget;
