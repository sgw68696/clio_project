import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Footer = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'instant' });
    navigate(href);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email) return;
    setSubmitting(true);
    try {
      const body = new URLSearchParams();
      body.append('email', email);
      await fetch('https://readdy.ai/api/form/d77gd4ornr7vi0ujqq80', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      setSubmitted(true);
      setEmail('');
    } catch {
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="w-full bg-[#1a1a2e] relative overflow-hidden">

      {/* Decorative circles */}
      <div className="absolute top-0 right-0 w-72 h-72 rounded-full bg-white/5 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-[#00cfff]/10 translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>

      {/* Genie mascot */}
      <div className="absolute bottom-0 right-8 w-36 h-48 pointer-events-none select-none hidden lg:block z-0">
        <img
          src="https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/fdd9c668-922e-4aa3-a11a-591bc9eeec93/half.png"
          alt="Legal Document Genie Mascot"
          className="w-full h-full object-contain object-bottom"
        />
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 relative z-10">

        {/* Brand */}
        <div className="flex flex-col gap-4 lg:col-span-1">
          <a href="/" className="cursor-pointer">
            <img
              src="https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/a726d23d-0a32-41f4-8c5c-fdc69490c1fd/logo.png?format=1500w"
              alt="The Legal Document GENIE"
              className="h-10 w-auto object-contain object-left"
            />
          </a>
          <p className="text-sm text-white/60 leading-relaxed">
            We are a legal document preparation company that assists self-represented litigants with divorce, eviction, and business forms.
          </p>
          <a
            href="mailto:info@thelegaldocumentgenie.com"
            className="cursor-pointer flex items-center gap-2 group transition-colors"
          >
            <i className="ri-mail-line text-white group-hover:text-[#00cfff] text-xs flex-shrink-0 transition-colors"></i>
            <span className="text-xs font-bold text-white group-hover:text-[#00cfff] leading-none transition-colors">
              info@thelegaldocumentgenie.com
            </span>
          </a>
          <div className="flex items-center gap-2 mt-1">
            <a href="https://www.instagram.com/legaldocgenie" target="_blank" rel="noopener noreferrer"
              className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-[#00cfff] cursor-pointer transition-colors">
              <i className="ri-instagram-line text-sm text-white"></i>
            </a>
            <a href="https://www.tiktok.com/@legaldocgenie" target="_blank" rel="noopener noreferrer"
              className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-[#00cfff] cursor-pointer transition-colors">
              <i className="ri-tiktok-line text-sm text-white"></i>
            </a>
            <a href="https://www.facebook.com/legaldocgenie" target="_blank" rel="noopener noreferrer"
              className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-[#00cfff] cursor-pointer transition-colors">
              <i className="ri-facebook-line text-sm text-white"></i>
            </a>
          </div>
        </div>

        {/* Quick Links */}
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-black text-white mb-1 tracking-wide uppercase">Quick Links</h3>
          {[
            { label: 'Start Your Divorce Assistant', href: '/divorce-assistant', external: false },
            { label: 'How It Works', href: '/services', external: false },
            { label: 'Pricing', href: '/', external: false },
            { label: 'FAQs', href: '/faqs', external: false },
            { label: 'Contact Us', href: '/contact-us', external: false },
            { label: 'Customer Portal', href: 'https://clients.clio.com/login', external: true },
            { label: 'Español', href: 'https://translate.google.com/translate?hl=es&sl=en&u=https://thelegaldocumentgenie.com', external: true },
          ].map((link) => (
            link.external ? (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-white/60 hover:text-[#00cfff] font-medium cursor-pointer whitespace-nowrap transition-colors flex items-center gap-1.5"
              >
                <i className="ri-arrow-right-s-line text-xs"></i>
                {link.label}
              </a>
            ) : (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="text-sm text-white/60 hover:text-[#00cfff] font-medium cursor-pointer whitespace-nowrap transition-colors flex items-center gap-1.5"
              >
                <i className="ri-arrow-right-s-line text-xs"></i>
                {link.label}
              </a>
            )
          ))}
        </div>

        {/* About */}
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-black text-white mb-1 tracking-wide uppercase">About</h3>
          {[
            { label: 'About Us', href: '/about-us' },
            { label: 'What We Do', href: '/what-we-do' },
            { label: 'Why Us', href: '/why-us' },
            { label: 'What To Expect', href: '/what-to-expect' },
          ].map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="text-sm text-white/60 hover:text-[#00cfff] font-medium cursor-pointer whitespace-nowrap transition-colors flex items-center gap-1.5"
            >
              <i className="ri-arrow-right-s-line text-xs"></i>
              {link.label}
            </a>
          ))}

          {/* Browse All Legal Services — footer-only link */}
          <div className="mt-4 pt-4 border-t border-white/10">
            <a
              href="/other-legal-services"
              onClick={(e) => handleNavClick(e, '/other-legal-services')}
              className="text-sm text-[#00cfff]/80 hover:text-[#00cfff] font-semibold cursor-pointer whitespace-nowrap transition-colors flex items-center gap-1.5"
            >
              <i className="ri-folder-open-line text-xs"></i>
              Browse All Legal Services
            </a>
          </div>
        </div>

        {/* Services */}
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-black text-white mb-1 tracking-wide uppercase">Divorce Services</h3>
          {[
            { label: 'Divorce Assistant', href: '/divorce-assistant' },
            { label: 'Divorce Overview', href: '/divorces' },
            { label: 'Pricing Plans', href: '/' },
            { label: 'What To Expect', href: '/what-to-expect' },
            { label: 'FAQs', href: '/faqs' },
          ].map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="text-sm text-white/60 hover:text-[#00cfff] font-medium cursor-pointer whitespace-nowrap transition-colors flex items-center gap-1.5"
            >
              <i className="ri-arrow-right-s-line text-xs"></i>
              {link.label}
            </a>
          ))}

          {/* Small Claims — secondary service */}
          <div className="mt-3 pt-3 border-t border-white/10">
            <p className="text-xs font-black text-white/40 uppercase tracking-widest mb-2">Small Claims</p>
            {[
              { label: 'Small Claims Services', href: '/small-claims' },
              { label: 'Case Preparation', href: '/small-claims' },
            ].map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="text-sm text-white/60 hover:text-[#00cfff] font-medium cursor-pointer whitespace-nowrap transition-colors flex items-center gap-1.5 mb-2"
              >
                <i className="ri-arrow-right-s-line text-xs"></i>
                {link.label}
              </a>
            ))}
          </div>
        </div>

        {/* Newsletter */}
        <div className="flex flex-col gap-4">
          <h3 className="text-sm font-black text-white tracking-wide uppercase">Stay Updated</h3>
          <p className="text-sm text-white/60">Sign up to receive news and updates from The Legal Document Genie.</p>
          {submitted ? (
            <div className="bg-white/10 rounded-xl px-4 py-3 text-sm font-bold text-white">
              Thank you for subscribing!
            </div>
          ) : (
            <form data-readdy-form onSubmit={handleSubmit} className="flex flex-col gap-2">
              <input
                type="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                required
                className="bg-white/10 border-2 border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-[#00cfff] transition-colors"
              />
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#00cfff] text-black text-sm font-black px-4 py-2.5 rounded-xl whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Signing Up...' : 'Sign Up'}
              </button>
            </form>
          )}
          {/* LDA badge */}
          <div className="bg-white/10 rounded-xl px-4 py-3 flex items-center gap-3 mt-1">
            <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
              <i className="ri-shield-check-line text-xl text-[#00cfff]"></i>
            </div>
            <div>
              <p className="text-xs font-black text-white">Licensed &amp; Bonded</p>
              <p className="text-xs text-white/50">LDA #2018007072</p>
            </div>
          </div>
        </div>
      </div>

      {/* Sitewide LDA Disclaimer — Required California Disclosure */}
      <div className="border-t border-white/10 px-6 lg:px-10 lg:pr-52 py-5 bg-white/5 relative z-20">
        <p className="text-[12px] text-white/50 text-center leading-relaxed max-w-5xl mx-auto">
          The Legal Document Genie is a trade name of Los Angeles Legal Lab, Inc., a Registered and Bonded Legal Document Assistant (LDA #2018007072), Los Angeles County. We are not attorneys and cannot provide legal advice, legal representation, or legal strategy. We prepare legal documents only, based on information you provide. You are representing yourself.
        </p>
        <p className="text-[12px] text-white/50 text-center leading-relaxed max-w-5xl mx-auto mt-2">
          Bonded through Travelers Casualty and Surety Company of America (LDA Bond No. E926492 | Unlawful Detainer Bond No. 108101294).
        </p>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10 px-6 lg:px-10 lg:pr-52 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 relative z-10">
        <p className="text-[12px] text-white/40">&copy; 2026 Los Angeles Legal Lab, Inc. All rights reserved.</p>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-4 gap-y-2">
          <a href="/privacy-policy" onClick={(e) => handleNavClick(e, '/privacy-policy')} className="text-[12px] text-white/40 hover:text-[#00cfff] cursor-pointer whitespace-nowrap transition-colors">Privacy Policy</a>
          <a href="/terms-and-conditions" onClick={(e) => handleNavClick(e, '/terms-and-conditions')} className="text-[12px] text-white/40 hover:text-[#00cfff] cursor-pointer whitespace-nowrap transition-colors">Terms &amp; Conditions</a>
          <a href="/cookies-policy" onClick={(e) => handleNavClick(e, '/cookies-policy')} className="text-[12px] text-white/40 hover:text-[#00cfff] cursor-pointer whitespace-nowrap transition-colors">Cookies Policy</a>
          <a href="/disclaimer" onClick={(e) => handleNavClick(e, '/disclaimer')} className="text-[12px] text-white/40 hover:text-[#00cfff] cursor-pointer whitespace-nowrap transition-colors">Disclaimer</a>
          <a href="/contact-us" onClick={(e) => handleNavClick(e, '/contact-us')} className="text-[12px] text-white/40 hover:text-[#00cfff] cursor-pointer whitespace-nowrap transition-colors">Contact Us</a>
          <button
            onClick={() => window.dispatchEvent(new Event('ldg:reset-cookie-consent'))}
            className="text-[12px] text-white/40 hover:text-[#00cfff] cursor-pointer whitespace-nowrap transition-colors flex items-center gap-1 bg-transparent border-none p-0"
          >
            <i className="ri-settings-3-line text-[11px]"></i>
            Manage Cookie Preferences
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
