import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';

const SHARE_URL = 'https://www.legalaidlda.com/coming-soon';
const SHARE_TEXT = 'New legal document services are coming soon from Legal Aid LDA — check out what\'s launching and get early access pricing!';

const ShareModal = ({ onClose }: { onClose: () => void }) => {
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const el = document.createElement('input');
      el.value = SHARE_URL;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const shareOptions = [
    {
      icon: 'ri-twitter-x-line',
      label: 'Share on X',
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(SHARE_TEXT)}&url=${encodeURIComponent(SHARE_URL)}`,
      bg: 'bg-black',
      text: 'text-white',
    },
    {
      icon: 'ri-facebook-fill',
      label: 'Share on Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_URL)}`,
      bg: 'bg-[#1877F2]',
      text: 'text-white',
    },
    {
      icon: 'ri-whatsapp-line',
      label: 'Share on WhatsApp',
      href: `https://wa.me/?text=${encodeURIComponent(SHARE_TEXT + ' ' + SHARE_URL)}`,
      bg: 'bg-[#25D366]',
      text: 'text-white',
    },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm"></div>
      <div
        className="relative bg-white rounded-2xl p-7 w-full max-w-sm flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-base font-black text-black">Share This Page</h3>
            <p className="text-xs text-gray-400">Help spread the word about upcoming services</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-black/5 hover:bg-black/10 transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-black text-base"></i>
          </button>
        </div>

        {/* Social share buttons */}
        <div className="flex flex-col gap-2.5">
          {shareOptions.map((opt) => (
            <a
              key={opt.label}
              href={opt.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-3 ${opt.bg} ${opt.text} font-bold text-sm px-4 py-3 rounded-xl whitespace-nowrap cursor-pointer hover:opacity-90 transition-opacity`}
            >
              <div className="w-5 h-5 flex items-center justify-center">
                <i className={`${opt.icon} text-base`}></i>
              </div>
              {opt.label}
            </a>
          ))}
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-black/10"></div>
          <span className="text-xs text-black/30 font-semibold">or copy link</span>
          <div className="flex-1 h-px bg-black/10"></div>
        </div>

        {/* Copy link */}
        <div className="flex items-center gap-2 bg-black/5 rounded-xl px-3 py-2.5">
          <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
            <i className="ri-link text-black/40 text-sm"></i>
          </div>
          <span className="text-xs text-black/50 flex-1 truncate font-mono">{SHARE_URL}</span>
          <button
            onClick={copyLink}
            className={`flex items-center gap-1.5 text-xs font-black px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer transition-all duration-200 ${
              copied ? 'bg-[#00cfff] text-black' : 'bg-black text-white hover:bg-gray-800'
            }`}
          >
            <div className="w-4 h-4 flex items-center justify-center">
              <i className={`${copied ? 'ri-check-line' : 'ri-file-copy-line'} text-xs`}></i>
            </div>
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>
    </div>
  );
};

const upcomingServices = [
  {
    icon: 'ri-user-settings-line',
    title: 'Name Changes',
    desc: 'Legal name change petitions for adults and minors — court-ready forms, publication notices, and decree preparation.',
    tags: ['Adult Name Change', 'Minor Name Change', 'Court Forms'],
    eta: 'Q4 2026',
  },
  {
    icon: 'ri-shield-user-line',
    title: 'Power of Attorney',
    desc: 'Durable, limited, and healthcare power of attorney documents — drafted to California standards and notary-ready.',
    tags: ['Durable POA', 'Healthcare POA', 'Limited POA'],
    eta: 'Q4 2026',
  },
  {
    icon: 'ri-home-heart-line',
    title: 'Guardianship & Conservatorship',
    desc: 'Petition preparation for guardianship of minors and conservatorship of adults — complete court filing packages.',
    tags: ['Minor Guardianship', 'Adult Conservatorship', 'Court Packets'],
    eta: 'Q1 2027',
  },
  {
    icon: 'ri-file-shield-2-line',
    title: 'Living Trusts & Wills',
    desc: 'Revocable living trusts, pour-over wills, and advance healthcare directives — protect your family\'s future.',
    tags: ['Living Trust', 'Last Will', 'Healthcare Directive'],
    eta: 'Q1 2027',
  },
];

// Target: July 1, 2026 — start of Q3 2026
const LAUNCH_DATE = new Date('2026-07-01T00:00:00');

const getTimeLeft = () => {
  const diff = LAUNCH_DATE.getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
};

const CountdownUnit = ({ value, label }: { value: number; label: string }) => (
  <div className="flex flex-col items-center gap-1.5">
    <div className="bg-black rounded-xl px-4 py-3 min-w-[72px] flex items-center justify-center">
      <span className="text-3xl lg:text-4xl font-black text-white tabular-nums leading-none">
        {String(value).padStart(2, '0')}
      </span>
    </div>
    <span className="text-[10px] font-black tracking-[0.15em] uppercase text-black/50">{label}</span>
  </div>
);

const ComingSoonPage = () => {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [interest, setInterest] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showFloating, setShowFloating] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [timeLeft, setTimeLeft] = useState(getTimeLeft());
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setShowFloating(window.scrollY > 320);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email || !name) return;
    setSubmitting(true);
    setError('');
    try {
      const body = new URLSearchParams();
      body.append('email', email);
      body.append('name', name);
      if (interest) body.append('interest', interest);
      const res = await fetch('https://readdy.ai/api/form/d77ntfqbj7ht1ofp4nq0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      if (res.ok) {
        setSubmitted(true);
        setEmail('');
        setName('');
        setInterest('');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#00cfff]">
      {showShare && <ShareModal onClose={() => setShowShare(false)} />}
      <Navbar />

      {/* ── HERO ── */}
      <div className="w-full pt-[88px]">
        <div className="max-w-5xl mx-auto px-6 lg:px-10 py-16 flex flex-col items-center text-center gap-5">
          <div className="flex items-center gap-2 bg-black/10 rounded-full px-4 py-1.5">
            <i className="ri-time-line text-black text-sm"></i>
            <span className="text-black/70 text-xs font-black tracking-widest uppercase">Coming Soon</span>
          </div>
          <h1 className="text-4xl lg:text-6xl font-black text-black leading-tight">
            More Services.<br />More Ways We Help.
          </h1>
          <p className="text-black/70 text-base max-w-2xl leading-relaxed">
            We're expanding our document preparation services to cover even more of life's legal paperwork. Be the first to know when new services launch — and get early access pricing.
          </p>

          {/* ── COUNTDOWN TIMER ── */}
          <div className="flex flex-col items-center gap-4 mt-2 w-full">
            <div className="flex items-start gap-3 sm:gap-4">
              <CountdownUnit value={timeLeft.days} label="Days" />
              <div className="text-3xl lg:text-4xl font-black text-black/30 mt-3 leading-none select-none">:</div>
              <CountdownUnit value={timeLeft.hours} label="Hours" />
              <div className="text-3xl lg:text-4xl font-black text-black/30 mt-3 leading-none select-none">:</div>
              <CountdownUnit value={timeLeft.minutes} label="Minutes" />
              <div className="text-3xl lg:text-4xl font-black text-black/30 mt-3 leading-none select-none">:</div>
              <CountdownUnit value={timeLeft.seconds} label="Seconds" />
            </div>
            <p className="text-xs text-black/40 font-semibold tracking-wide">
              Until first Q3 2026 services launch &mdash; July 1, 2026
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4 mt-2">
            {['Early Access Pricing', 'Priority Scheduling', 'Launch Notifications', 'No Commitment'].map((b) => (
              <span key={b} className="flex items-center gap-1.5 text-xs font-bold text-black/70">
                <i className="ri-check-line text-black font-black"></i> {b}
              </span>
            ))}
          </div>
          <button
            onClick={() => setShowShare(true)}
            className="flex items-center gap-2 bg-black text-white font-black text-sm px-5 py-3 rounded-full whitespace-nowrap cursor-pointer hover:bg-white hover:text-black transition-all duration-300 mt-2 group"
          >
            <div className="w-5 h-5 flex items-center justify-center">
              <i className="ri-share-forward-line text-base"></i>
            </div>
            Share This Page
          </button>
        </div>
      </div>

      {/* ── UPCOMING SERVICES GRID ── */}
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-2 mb-8 text-center">
            <span className="text-xs font-black tracking-[0.2em] uppercase text-black/50">What's Coming</span>
            <h2 className="text-3xl lg:text-4xl font-black text-black">Services in Development</h2>
            <p className="text-black/60 text-sm max-w-xl mx-auto mt-1 leading-relaxed">
              These services are actively being built. Sign up below to get notified the moment they go live.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcomingServices.map((service) => (
              <div
                key={service.title}
                className="bg-white rounded-2xl p-6 flex flex-col gap-4 relative overflow-hidden"
              >
                {/* ETA badge */}
                <div className="absolute top-4 right-4">
                  <span className="text-[10px] font-black bg-black/5 text-black/40 px-2.5 py-1 rounded-full uppercase tracking-wide whitespace-nowrap">
                    {service.eta}
                  </span>
                </div>

                <div className="w-11 h-11 flex items-center justify-center rounded-full bg-[#00cfff]/20 flex-shrink-0">
                  <i className={`${service.icon} text-black text-xl`}></i>
                </div>

                <div className="flex flex-col gap-1.5">
                  <h3 className="text-base font-black text-black pr-16">{service.title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">{service.desc}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-auto">
                  {service.tags.map((tag) => (
                    <span key={tag} className="text-[10px] bg-black/5 text-black/60 font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── STICKY FLOATING BUTTONS ── */}
      <div
        className={`fixed bottom-8 right-8 z-50 flex flex-col gap-2.5 items-end transition-all duration-500 ${
          showFloating ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-6 pointer-events-none'
        }`}
      >
        <button
          onClick={() => setShowShare(true)}
          className="flex items-center gap-2 bg-white text-black font-black text-sm px-4 py-3 rounded-full whitespace-nowrap cursor-pointer hover:bg-[#00cfff] transition-all duration-300"
          style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.15)' }}
        >
          <div className="w-5 h-5 flex items-center justify-center">
            <i className="ri-share-forward-line text-base"></i>
          </div>
          Share
        </button>
        <button
          onClick={scrollToForm}
          className="flex items-center gap-2.5 bg-black text-white font-black text-sm px-5 py-3.5 rounded-full whitespace-nowrap cursor-pointer hover:bg-[#00cfff] hover:text-black transition-all duration-300 group"
          style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.25)' }}
        >
          <div className="w-5 h-5 flex items-center justify-center">
            <i className="ri-notification-3-line text-base group-hover:text-black"></i>
          </div>
          Get Notified
          <div className="w-5 h-5 flex items-center justify-center">
            <i className="ri-arrow-down-line text-sm group-hover:text-black"></i>
          </div>
        </button>
      </div>

      {/* ── NOTIFY ME FORM ── */}
      <div ref={formRef} className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="bg-black rounded-2xl p-8 lg:p-12 flex flex-col lg:flex-row gap-10 items-start">
            {/* Left copy */}
            <div className="flex flex-col gap-4 lg:w-1/2">
              <span className="text-xs font-black tracking-[0.2em] uppercase text-white/40">Get Early Access</span>
              <h2 className="text-3xl font-black text-white leading-tight">
                Be First in Line When We Launch
              </h2>
              <p className="text-sm text-gray-400 leading-relaxed">
                Drop your email and we'll notify you the moment a new service goes live. Early subscribers get priority scheduling and exclusive launch pricing — no spam, ever.
              </p>
              <div className="flex flex-col gap-2 mt-2">
                {[
                  { icon: 'ri-notification-3-line', text: 'Instant launch notifications' },
                  { icon: 'ri-price-tag-3-line', text: 'Early access pricing (up to 20% off)' },
                  { icon: 'ri-calendar-check-line', text: 'Priority scheduling before public launch' },
                  { icon: 'ri-spam-2-line', text: 'Zero spam — unsubscribe anytime' },
                ].map((item) => (
                  <div key={item.text} className="flex items-center gap-2.5">
                    <div className="w-7 h-7 flex items-center justify-center flex-shrink-0">
                      <i className={`${item.icon} text-[#00cfff] text-base`}></i>
                    </div>
                    <span className="text-sm text-white/70">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right form */}
            <div className="lg:w-1/2 w-full">
              {submitted ? (
                <div className="bg-[#00cfff]/10 border-2 border-[#00cfff]/30 rounded-2xl p-8 flex flex-col items-center text-center gap-4">
                  <div className="w-14 h-14 flex items-center justify-center rounded-full bg-[#00cfff]/20">
                    <i className="ri-check-double-line text-[#00cfff] text-2xl"></i>
                  </div>
                  <h3 className="text-xl font-black text-white">You're on the list!</h3>
                  <p className="text-sm text-white/60 leading-relaxed">
                    We'll email you the moment new services launch. Thanks for your interest — we can't wait to help you.
                  </p>
                  <Link
                    to="/services"
                    className="bg-[#00cfff] text-black font-bold px-6 py-3 text-sm whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors mt-2"
                    style={{ borderRadius: '0' }}
                  >
                    View Current Services &rarr;
                  </Link>
                </div>
              ) : (
                <form
                  data-readdy-form
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-4"
                >
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-black text-white/50 uppercase tracking-wide">Your Name</label>
                    <input
                      type="text"
                      name="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="First &amp; Last Name"
                      required
                      className="bg-white/10 border-2 border-white/20 rounded-xl px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#00cfff] transition-colors"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-black text-white/50 uppercase tracking-wide">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      className="bg-white/10 border-2 border-white/20 rounded-xl px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#00cfff] transition-colors"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-black text-white/50 uppercase tracking-wide">Most Interested In <span className="text-white/30 font-normal normal-case">(optional)</span></label>
                    <select
                      name="interest"
                      value={interest}
                      onChange={(e) => setInterest(e.target.value)}
                      className="bg-white/10 border-2 border-white/20 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#00cfff] transition-colors cursor-pointer appearance-none"
                    >
                      <option value="" className="bg-black text-white">Select a service...</option>
                      {upcomingServices.map((s) => (
                        <option key={s.title} value={s.title} className="bg-black text-white">{s.title}</option>
                      ))}
                      <option value="All Services" className="bg-black text-white">All of the above!</option>
                    </select>
                  </div>
                  {error && (
                    <p className="text-xs text-red-400 font-semibold">{error}</p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-[#00cfff] text-black font-black px-6 py-3.5 text-sm whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors disabled:opacity-60 mt-1"
                    style={{ borderRadius: '0' }}
                  >
                    {submitting ? 'Signing Up...' : 'Notify Me When It Launches \u2192'}
                  </button>
                  <p className="text-xs text-white/30 text-center">No spam. Unsubscribe anytime.</p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── CURRENT SERVICES CTA ── */}
      <div className="w-full px-6 lg:px-10 pb-16">
        <div className="max-w-5xl mx-auto rounded-2xl bg-white px-8 py-12 flex flex-col items-center text-center gap-5 border-2 border-white/60">
          <p className="text-black font-black text-3xl max-w-xl leading-tight">Need Help Right Now?</p>
          <p className="text-gray-500 text-sm max-w-md leading-relaxed">
            Our current services — Divorces, Evictions, Mediations, Small Claims, and Business Formation — are live and ready. Flat fees, 48-hour turnaround, licensed &amp; bonded.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              to="/services"
              className="bg-black text-white font-bold px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-sm"
              style={{ borderRadius: '0' }}
            >
              View All Services
            </Link>
            <Link
              to="/contact-us"
              className="bg-[#00cfff] text-black font-bold px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-[#00b8e0] transition-colors text-sm border-2 border-[#00cfff]"
              style={{ borderRadius: '0' }}
            >
              Talk to Us
            </Link>
          </div>
          <p className="text-xs text-black/30 mt-2">Licensed &amp; Bonded · LDA #2018007072 · All of California</p>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default ComingSoonPage;
