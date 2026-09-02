import { useState } from 'react';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import { useNavigate } from 'react-router-dom';

const sections = [
  {
    id: 'what-are-cookies',
    title: '1. What Are Cookies?',
    content: `Cookies are small text files that are placed on your device (computer, tablet, or mobile phone) when you visit a website. They are widely used to make websites work more efficiently, to remember your preferences, and to provide information to website owners about how their site is being used.

Cookies do not contain personally identifiable information on their own, but they may be linked to personal information that you have provided to us.`,
  },
  {
    id: 'how-we-use',
    title: '2. How We Use Cookies',
    content: `The Legal Document Genie uses cookies for the following purposes:

• **Essential Cookies** — These are necessary for the website to function properly. They enable core features such as page navigation, secure areas, and shopping cart functionality. The website cannot function properly without these cookies.

• **Analytics Cookies** — We use analytics tools to understand how visitors interact with our website. This helps us improve the user experience, identify popular pages, and understand where our visitors come from. The data collected is aggregated and anonymous.

• **Preference Cookies** — These cookies remember your choices and settings (such as your cookie consent decision) so you don't have to re-enter them each time you visit.

• **Marketing Cookies** — We may use cookies to deliver relevant advertisements and track the effectiveness of our marketing campaigns. These cookies may be set by us or by third-party advertising partners.`,
  },
  {
    id: 'types-of-cookies',
    title: '3. Types of Cookies We Use',
    content: '',
    table: [
      { name: 'ldg_cookie_consent', type: 'Preference', purpose: 'Stores your cookie consent decision (accepted or declined)', duration: '1 year', party: 'First-party' },
      { name: 'Google Analytics (_ga, _gid)', type: 'Analytics', purpose: 'Tracks website usage and visitor behavior in aggregate', duration: '2 years / 24 hours', party: 'Third-party (Google)' },
      { name: 'Shopify (_shopify_*)', type: 'Essential', purpose: 'Enables shopping cart, checkout, and secure transactions', duration: 'Session / 1 year', party: 'Third-party (Shopify)' },
      { name: 'YouTube (VISITOR_INFO1_LIVE)', type: 'Marketing', purpose: 'Tracks YouTube video views embedded on our site', duration: '6 months', party: 'Third-party (Google/YouTube)' },
      { name: 'Session cookies', type: 'Essential', purpose: 'Maintains your session state as you navigate the site', duration: 'Session (deleted when browser closes)', party: 'First-party' },
    ],
  },
  {
    id: 'third-party',
    title: '4. Third-Party Cookies',
    content: `Some cookies on our website are set by third-party services that appear on our pages. We do not control these cookies and they are subject to the privacy policies of the respective third parties:

• **Google Analytics** — Used to analyze website traffic and usage. See Google's Privacy Policy at https://policies.google.com/privacy.

• **Shopify** — Our e-commerce platform sets cookies to enable shopping cart and checkout functionality. See Shopify's Cookie Policy at https://www.shopify.com/legal/cookies.

• **YouTube** — We embed YouTube videos on our site. YouTube may set cookies when you interact with embedded videos. See Google's Privacy Policy at https://policies.google.com/privacy.

We recommend reviewing the privacy policies of these third parties to understand how they use your data.`,
  },
  {
    id: 'your-choices',
    title: '5. Your Cookie Choices',
    content: `You have several options for managing cookies:

**Cookie Consent Banner**
When you first visit our website, you will see a cookie consent banner. You can choose to "Accept All" cookies or "Decline" non-essential cookies. You can change your preference at any time by clearing your browser's local storage and revisiting the site.

**Browser Settings**
Most web browsers allow you to control cookies through their settings. You can:
• View cookies stored on your device
• Delete individual or all cookies
• Block cookies from specific websites
• Block all third-party cookies
• Set your browser to notify you when a cookie is being set

Please note that restricting cookies may impact the functionality of our website. Essential cookies cannot be disabled without affecting core site features.

**Browser-Specific Instructions**
• Chrome: Settings → Privacy and Security → Cookies and other site data
• Firefox: Settings → Privacy & Security → Cookies and Site Data
• Safari: Preferences → Privacy → Manage Website Data
• Edge: Settings → Cookies and site permissions → Cookies and site data`,
  },
  {
    id: 'do-not-track',
    title: '6. Do Not Track',
    content: `Some browsers include a "Do Not Track" (DNT) feature that signals to websites that you do not want your online activity tracked. Our website does not currently respond to DNT signals, as there is no industry-wide standard for how websites should respond to these signals.

We will update this policy if a standard is established and we implement a response to DNT signals.`,
  },
  {
    id: 'updates',
    title: '7. Updates to This Policy',
    content: `We may update this Cookies Policy from time to time to reflect changes in technology, legislation, or our data practices. When we make changes, we will update the "Last Updated" date at the top of this page.

We encourage you to review this policy periodically to stay informed about how we use cookies. Your continued use of our website after any changes constitutes your acceptance of the updated policy.`,
  },
  {
    id: 'contact',
    title: '8. Contact Us',
    content: `If you have any questions about our use of cookies or this Cookies Policy, please contact us:

**The Legal Document Genie**
Los Angeles Legal Lab, Inc.
Registered Legal Document Assistant — LDA #2018007072
Email: info@thelegaldocumentgenie.com

You may also visit our Privacy Policy page for more information about how we handle your personal data.`,
  },
];

const CookiesPolicyPage = () => {
  const navigate = useNavigate();
  const [bannerTriggered, setBannerTriggered] = useState(false);

  const handleManagePreferences = () => {
    window.dispatchEvent(new Event('ldg:reset-cookie-consent'));
    setBannerTriggered(true);
    setTimeout(() => setBannerTriggered(false), 3000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* Hero */}
      <div className="w-full bg-gray-900 pt-[80px]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#00cfff]/20 flex-shrink-0">
              <i className="ri-shield-check-line text-[#00cfff] text-xl"></i>
            </div>
            <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">Legal &amp; Privacy</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight mb-4">
            Cookies Policy
          </h1>
          <p className="text-white/60 text-sm sm:text-base leading-relaxed max-w-2xl">
            This policy explains how The Legal Document Genie uses cookies and similar tracking technologies on our website, and what choices you have regarding their use.
          </p>
          <p className="text-white/40 text-xs mt-4 font-semibold">
            Last Updated: April 10, 2026 &nbsp;·&nbsp; Effective: April 10, 2026
          </p>
        </div>
      </div>

      {/* Quick nav */}
      <div className="w-full bg-gray-50 border-b border-gray-100 sticky top-[80px] z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-3 overflow-x-auto">
          <div className="flex items-center gap-1 min-w-max">
            {sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="text-xs font-semibold text-gray-500 hover:text-gray-900 px-3 py-1.5 rounded-full hover:bg-gray-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                {s.title.replace(/^\d+\.\s/, '')}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 w-full py-12 sm:py-16 px-4 sm:px-6 lg:px-10">
        <div className="max-w-4xl mx-auto">

          {/* Intro notice */}
          <div className="bg-[#f0fdf4] border border-emerald-200 rounded-2xl p-5 sm:p-6 mb-10">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 flex items-center justify-center rounded-full bg-emerald-100 flex-shrink-0">
                <i className="ri-information-line text-emerald-600 text-lg"></i>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black text-gray-900 mb-1">Your Privacy Matters to Us</p>
                <p className="text-sm text-gray-600 leading-relaxed">
                  We are committed to being transparent about how we use cookies. You can review and update your cookie consent choice at any time — just click the button below and the consent banner will reappear.
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-4">
                  <button
                    onClick={handleManagePreferences}
                    className="whitespace-nowrap cursor-pointer inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-700 text-white text-xs font-black px-4 py-2.5 rounded-lg transition-colors"
                  >
                    <i className="ri-settings-3-line text-sm"></i>
                    {bannerTriggered ? 'Banner reopened — scroll down!' : 'Manage Cookie Preferences'}
                  </button>
                  <a href="/privacy-policy" onClick={(e) => { e.preventDefault(); navigate('/privacy-policy'); }} className="text-xs font-bold text-emerald-700 hover:text-emerald-900 underline underline-offset-2 cursor-pointer whitespace-nowrap">
                    View Privacy Policy →
                  </a>
                  <a href="/terms-and-conditions" onClick={(e) => { e.preventDefault(); navigate('/terms-and-conditions'); }} className="text-xs font-bold text-emerald-700 hover:text-emerald-900 underline underline-offset-2 cursor-pointer whitespace-nowrap">
                    View Terms &amp; Conditions →
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Sections */}
          <div className="flex flex-col gap-10 sm:gap-12">
            {sections.map((section) => (
              <div key={section.id} id={section.id} className="scroll-mt-32">
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 mb-4 pb-3 border-b border-gray-100">
                  {section.title}
                </h2>

                {/* Table section */}
                {section.table && (
                  <div className="overflow-x-auto rounded-xl border border-gray-100">
                    <table className="w-full min-w-[600px] text-sm">
                      <thead>
                        <tr className="bg-gray-900 text-white">
                          <th className="text-left px-4 py-3 text-xs font-black uppercase tracking-wider">Cookie Name</th>
                          <th className="text-left px-4 py-3 text-xs font-black uppercase tracking-wider">Type</th>
                          <th className="text-left px-4 py-3 text-xs font-black uppercase tracking-wider">Purpose</th>
                          <th className="text-left px-4 py-3 text-xs font-black uppercase tracking-wider">Duration</th>
                          <th className="text-left px-4 py-3 text-xs font-black uppercase tracking-wider">Party</th>
                        </tr>
                      </thead>
                      <tbody>
                        {section.table.map((row, i) => (
                          <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                            <td className="px-4 py-3 text-xs font-mono text-gray-700 font-semibold">{row.name}</td>
                            <td className="px-4 py-3">
                              <span className={`text-xs font-bold px-2 py-1 rounded-full whitespace-nowrap ${
                                row.type === 'Essential' ? 'bg-emerald-100 text-emerald-700' :
                                row.type === 'Analytics' ? 'bg-amber-100 text-amber-700' :
                                row.type === 'Preference' ? 'bg-sky-100 text-sky-700' :
                                'bg-rose-100 text-rose-700'
                              }`}>
                                {row.type}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-600 leading-relaxed">{row.purpose}</td>
                            <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{row.duration}</td>
                            <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{row.party}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Text content */}
                {section.content && (
                  <div className="text-sm text-gray-600 leading-relaxed space-y-3">
                    {section.content.split('\n\n').map((para, i) => {
                      // Bold text handling
                      const parts = para.split(/(\*\*[^*]+\*\*)/g);
                      return (
                        <p key={i} className={para.startsWith('•') ? 'pl-2' : ''}>
                          {parts.map((part, j) =>
                            part.startsWith('**') && part.endsWith('**')
                              ? <strong key={j} className="text-gray-900 font-black">{part.slice(2, -2)}</strong>
                              : <span key={j}>{part}</span>
                          )}
                        </p>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Cookie type legend */}
          <div className="mt-12 bg-gray-50 rounded-2xl p-6 border border-gray-100">
            <h3 className="text-sm font-black text-gray-900 mb-4">Cookie Type Legend</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { type: 'Essential', color: 'bg-emerald-100 text-emerald-700', desc: 'Required for the site to work' },
                { type: 'Analytics', color: 'bg-amber-100 text-amber-700', desc: 'Help us understand usage' },
                { type: 'Preference', color: 'bg-sky-100 text-sky-700', desc: 'Remember your settings' },
                { type: 'Marketing', color: 'bg-rose-100 text-rose-700', desc: 'Deliver relevant ads' },
              ].map((item) => (
                <div key={item.type} className="flex flex-col gap-1.5">
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full w-fit ${item.color}`}>{item.type}</span>
                  <p className="text-xs text-gray-500 leading-snug">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="mt-10 bg-gray-900 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
            <div className="flex-1 text-center sm:text-left">
              <p className="text-white font-black text-base mb-1">Questions About Our Cookie Use?</p>
              <p className="text-white/60 text-sm leading-relaxed">
                We're happy to explain how we use cookies and what data we collect. Reach out anytime.
              </p>
            </div>
            <a
              href="/contact-us"
              onClick={(e) => { e.preventDefault(); navigate('/contact-us'); }}
              className="bg-[#00cfff] text-black font-black text-sm px-7 py-3.5 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors flex-shrink-0"
            >
              Contact Us
            </a>
          </div>

          {/* LDA disclaimer */}
          <p className="mt-8 text-xs text-gray-400 text-center leading-relaxed max-w-2xl mx-auto">
            The Legal Document Genie is a trade name of Los Angeles Legal Lab, Inc., a Registered and Bonded Legal Document Assistant (LDA #2018007072), Los Angeles County. We are not attorneys and cannot provide legal advice.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CookiesPolicyPage;
