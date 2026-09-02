import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const COOKIE_KEY = 'ldg_cookie_consent';

const CookieConsent = () => {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(COOKIE_KEY);
    if (!stored) {
      const t = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    const handleReset = () => {
      localStorage.removeItem(COOKIE_KEY);
      setLeaving(false);
      setVisible(true);
    };
    window.addEventListener('ldg:reset-cookie-consent', handleReset);
    return () => window.removeEventListener('ldg:reset-cookie-consent', handleReset);
  }, []);

  const dismiss = (choice: 'accepted' | 'declined') => {
    setLeaving(true);
    setTimeout(() => {
      localStorage.setItem(COOKIE_KEY, choice);
      setVisible(false);
      setLeaving(false);
    }, 350);
  };

  if (!visible) return null;

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-[9999] px-4 pb-4 md:px-6 md:pb-6 transition-all duration-350 ${
        leaving ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'
      }`}
      style={{ transition: 'opacity 350ms ease, transform 350ms ease' }}
      role="dialog"
      aria-label="Cookie consent"
    >
      <div className="max-w-4xl mx-auto bg-gray-900 rounded-2xl px-5 py-4 md:px-7 md:py-5 flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6">

        {/* Icon */}
        <div className="w-10 h-10 flex items-center justify-center flex-shrink-0 bg-[#00cfff]/15 rounded-full">
          <i className="ri-shield-check-line text-xl text-[#00cfff]"></i>
        </div>

        {/* Text */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-black text-white mb-0.5">We use cookies</p>
          <p className="text-xs text-white/60 leading-relaxed">
            We use cookies to improve your experience, analyze site traffic, and personalize content. By clicking "Accept", you consent to our use of cookies as described in our{' '}
            <Link
              to="/cookies-policy"
              className="text-[#00cfff] hover:underline cursor-pointer whitespace-nowrap"
            >
              Cookies Policy
            </Link>
            {' '}and{' '}
            <Link
              to="/privacy-policy"
              className="text-[#00cfff] hover:underline cursor-pointer whitespace-nowrap"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0 w-full md:w-auto">
          <button
            onClick={() => dismiss('declined')}
            className="whitespace-nowrap cursor-pointer flex-1 md:flex-none text-xs font-bold text-white/60 hover:text-white px-4 py-2.5 rounded-md border border-white/20 hover:border-white/40 transition-colors"
          >
            Decline
          </button>
          <button
            onClick={() => dismiss('accepted')}
            className="whitespace-nowrap cursor-pointer flex-1 md:flex-none text-xs font-black text-black bg-[#00cfff] hover:bg-[#00b8e6] px-5 py-2.5 rounded-md transition-colors"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
