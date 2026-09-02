import { useState, useEffect } from 'react';

const FORM_URL = 'https://readdy.ai/api/form/d7iu0qbd9be211et1b80';
const LAUNCH_DATE = new Date('2026-08-15T00:00:00');

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const getTimeLeft = (): TimeLeft => {
  const diff = LAUNCH_DATE.getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
};

const pad = (n: number) => String(n).padStart(2, '0');

const CountdownUnit = ({ value, label }: { value: number; label: string }) => (
  <div className="flex flex-col items-center">
    <div
      className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-lg text-xl sm:text-2xl font-black text-white"
      style={{ background: 'rgba(255,255,255,0.1)', fontVariantNumeric: 'tabular-nums' }}
    >
      {pad(value)}
    </div>
    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest mt-1" style={{ color: '#00cfff' }}>
      {label}
    </span>
  </div>
);

const GrandOpeningBanner = () => {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(getTimeLeft());
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setTimeLeft(getTimeLeft()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError('');
    try {
      const body = new URLSearchParams();
      body.append('email', email.trim());
      const res = await fetch(FORM_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      if (res.ok) {
        setSubmitted(true);
        setEmail('');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="w-full relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #0d0d0d 0%, #1a1a1a 50%, #111 100%)' }}
    >
      {/* Diagonal grid overlay */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, #00cfff 0px, #00cfff 1px, transparent 1px, transparent 40px)',
          }}
        />
      </div>

      <div className="relative z-10 w-full px-4 sm:px-8 lg:px-12 py-6 sm:py-8 flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-12">

        {/* Left: Badge + headline */}
        <div className="flex flex-col items-center lg:items-start gap-2 text-center lg:text-left">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest"
            style={{ background: '#00cfff', color: '#111' }}
          >
            <i className="ri-star-fill text-[9px]"></i>
            Grand Opening
            <i className="ri-star-fill text-[9px]"></i>
          </span>
          <p
            className="text-white text-base sm:text-xl lg:text-2xl font-black leading-tight max-w-xs lg:max-w-sm"
            style={{ letterSpacing: '-0.02em' }}
          >
            Something big is coming — stay tuned!
          </p>
          <p className="text-gray-400 text-xs sm:text-sm font-medium">
            Launching August 15, 2026 &mdash; be the first to know.
          </p>
        </div>

        {/* Center: Countdown */}
        <div className="flex items-center gap-2 sm:gap-3">
          <CountdownUnit value={timeLeft.days} label="Days" />
          <span className="text-white font-black text-xl sm:text-2xl mb-4 opacity-40">:</span>
          <CountdownUnit value={timeLeft.hours} label="Hours" />
          <span className="text-white font-black text-xl sm:text-2xl mb-4 opacity-40">:</span>
          <CountdownUnit value={timeLeft.minutes} label="Mins" />
          <span className="text-white font-black text-xl sm:text-2xl mb-4 opacity-40">:</span>
          <CountdownUnit value={timeLeft.seconds} label="Secs" />
        </div>

        {/* Right: Email form */}
        <div className="flex flex-col items-center lg:items-start gap-2 w-full max-w-sm">
          {submitted ? (
            <div
              className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold"
              style={{ background: '#00cfff', color: '#111' }}
            >
              <i className="ri-check-line text-base"></i>
              You&apos;re on the list — we&apos;ll be in touch!
            </div>
          ) : (
            <form
              data-readdy-form
              id="grand-opening-signup"
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row items-stretch gap-2 w-full"
            >
              <input
                type="email"
                name="email"
                required
                placeholder="Your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-full text-sm font-medium text-gray-900 outline-none border-2 border-transparent focus:border-[#00cfff] bg-white placeholder-gray-400"
                style={{ minWidth: 0 }}
              />
              <button
                type="submit"
                disabled={loading}
                className="whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-black cursor-pointer border-none transition-all duration-200 hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ background: '#00cfff', color: '#111' }}
              >
                {loading ? 'Sending...' : 'Notify Me'}
              </button>
            </form>
          )}
          {error && <p className="text-red-400 text-xs font-medium">{error}</p>}
          {!submitted && (
            <p className="text-gray-500 text-[11px]">No spam, ever. Unsubscribe anytime.</p>
          )}
        </div>

      </div>
    </div>
  );
};

export default GrandOpeningBanner;
