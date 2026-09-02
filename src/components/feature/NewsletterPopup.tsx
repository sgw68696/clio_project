import { useState, useEffect, useCallback } from 'react';

const FORM_URL = 'https://readdy.ai/api/form/d92b3rtpggnemm8f9r8g';
const STORAGE_KEY = 'grand-opening-popup-closed';

const NewsletterPopup = () => {
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const alreadyClosed = localStorage.getItem(STORAGE_KEY);
    if (alreadyClosed) return;

    const timer = setTimeout(() => {
      setVisible(true);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  const handleClose = useCallback(() => {
    setClosing(true);
    setTimeout(() => {
      setVisible(false);
      localStorage.setItem(STORAGE_KEY, '1');
    }, 300);
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError('');

    try {
      const formData = new URLSearchParams();
      formData.append('email', email.trim());
      formData.append('website_alt', '');

      const res = await fetch(FORM_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
      });

      if (res.ok) {
        setSubmitted(true);
        setEmail('');
        localStorage.setItem(STORAGE_KEY, '1');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 transition-all duration-300 ${
        closing ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div
        className={`relative w-full max-w-md rounded-2xl p-6 sm:p-8 shadow-2xl transition-all duration-300 bg-background-50 ${
          closing ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
        }`}
        style={{ background: 'linear-gradient(145deg, #0d0d0d 0%, #1a1a1a 100%)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <i className="ri-close-line text-lg"></i>
        </button>

        {/* Content */}
        {submitted ? (
          <div className="flex flex-col items-center text-center py-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mb-5 text-2xl"
              style={{ background: '#00cfff', color: '#111' }}
            >
              <i className="ri-check-line"></i>
            </div>
            <h3 className="text-white text-xl font-black mb-2" style={{ letterSpacing: '-0.02em' }}>
              You&apos;re on the list!
            </h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              We&apos;ll let you know the moment we go live. Stay tuned!
            </p>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-4"
                style={{ background: '#00cfff', color: '#111' }}
              >
                <i className="ri-star-fill text-[9px]"></i>
                Grand Opening
                <i className="ri-star-fill text-[9px]"></i>
              </span>
              <h2
                className="text-white text-2xl sm:text-3xl font-black leading-tight mb-2"
                style={{ letterSpacing: '-0.02em' }}
              >
                Be the First to Know
              </h2>
              <p className="text-gray-400 text-sm leading-relaxed max-w-xs mx-auto">
                Our full store is launching August 15. Sign up and we&apos;ll notify you the second we go live.
              </p>
            </div>

            {/* Countdown mini */}
            <div className="flex items-center justify-center gap-2 mb-6">
              <div className="flex items-center gap-1.5">
                <span
                  className="px-2 py-1 rounded text-xs font-black text-white"
                  style={{ background: 'rgba(255,255,255,0.08)', fontVariantNumeric: 'tabular-nums' }}
                >
                  45
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#00cfff' }}>
                  Days
                </span>
              </div>
            </div>

            <form
              data-readdy-form
              id="newsletter-popup-signup"
              onSubmit={handleSubmit}
              className="flex flex-col gap-3"
            >
              <input
                type="email"
                name="email"
                required
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm font-medium text-gray-900 outline-none border-2 border-transparent focus:border-[#00cfff] bg-white placeholder-gray-400 transition-colors"
              />

              {/* Honeypot - hidden from users, visible to bots */}
              <input
                type="text"
                name="website_alt"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute opacity-0 pointer-events-none"
                style={{ height: 0, width: 0, position: 'absolute', left: '-9999px' }}
              />

              <button
                type="submit"
                disabled={loading}
                className="whitespace-nowrap w-full py-3 rounded-xl text-sm font-black cursor-pointer border-none transition-all duration-200 hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ background: '#00cfff', color: '#111' }}
              >
                {loading ? 'Signing up...' : 'Notify Me When Live'}
              </button>
              {error && <p className="text-red-400 text-xs text-center font-medium">{error}</p>}
            </form>

            <p className="text-gray-500 text-[11px] text-center mt-4">
              No spam, ever. Unsubscribe anytime.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default NewsletterPopup;