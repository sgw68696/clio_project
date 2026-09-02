import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import { Link } from 'react-router-dom';

const sections = [
  {
    id: 'who-we-are',
    title: '1. Who We Are',
    content: `The Legal Document Genie ("we," "us," or "our") is a California-registered Legal Document Assistant (LDA) business, registered with Los Angeles County (LDA #2018007072) and operating at thelegaldocumentgenie.com. We prepare legal documents for self-represented individuals in matters including divorce, eviction, and mediation.

We are not a law firm. We do not provide legal advice, legal representation, or attorney-client relationships. This Privacy Policy governs how we collect, use, and protect your personal information when you use our website and services.`,
  },
  {
    id: 'information-we-collect',
    title: '2. Information We Collect',
    content: null,
    subsections: [
      {
        title: 'a. Information You Provide Directly',
        body: `When you contact us, place an order, or engage our services, we may collect:

• Full name
• Email address
• Phone number
• Mailing address
• Payment information (processed securely through Shopify — we do not store your payment card data)`,
      },
      {
        title: 'b. Sensitive Personal Information (Collected via Clio Only)',
        body: `To prepare your legal documents, sensitive personal information is required. This includes:

• Social Security number
• Date of birth
• Government-issued identification details
• Financial information relevant to your case
• Information about minor children, if applicable

This information is entered directly by you into our secure client portal, powered by Clio. We do not collect or store sensitive personal information on our own servers or website.`,
      },
      {
        title: 'c. Information We Collect Automatically',
        body: `When you visit our website (hosted by Readdy.ai), we may automatically collect:

• IP address and general location
• Browser type and device information
• Pages visited and time spent on site
• Referring URLs

This information is used solely for website functionality and improvement purposes.`,
      },
    ],
  },
  {
    id: 'how-we-use',
    title: '3. How We Use Your Information',
    content: `We use the information we collect to:

• Prepare and complete your requested legal documents
• Process your order and communicate with you about your case
• Send service-related updates and notifications
• Send marketing or promotional communications (only if you have opted in)
• Comply with applicable California law and LDA regulations
• Improve our website and services

We do not use your information for any purpose beyond what is described above without your explicit consent.`,
  },
  {
    id: 'sensitive-info',
    title: '4. Sensitive Personal Information — Specific Protections',
    content: `Sensitive personal information collected through our Clio client portal is:

• Never sold to third parties
• Never used for marketing or advertising purposes
• Never shared with any party not directly involved in preparing your documents
• Used solely to complete the legal document preparation you have requested

You have the right to limit the use of your sensitive personal information. To exercise this right, contact us at info@thelegaldocumentgenie.com.`,
  },
  {
    id: 'third-party',
    title: '5. Third-Party Service Providers',
    content: `We work with the following trusted third-party platforms to operate our business. Each is responsible for the security of the data it handles on our behalf:

Shopify — Payment processing and order management. Shopify handles all payment transactions. We do not store your credit card information.

Clio — Secure client intake forms and case management. Sensitive personal information is entered and stored within Clio's platform.

Zapier — Workflow automation between our platforms. Zapier may transmit non-sensitive information (such as name and email) between our systems to initiate your case.

Readdy.ai — Website hosting and platform. Your browsing activity on our site is subject to Readdy.ai's data practices as our hosting provider.

Email/Marketing Platform — We use a third-party email service provider to manage our newsletter and marketing communications. Only your name and email address are shared with this provider, and only if you have opted in.

We do not authorize any of these providers to use your information for their own marketing purposes.`,
  },
  {
    id: 'marketing',
    title: '6. Marketing Communications',
    content: `If you subscribe to our newsletter or opt in to marketing communications, we may send you:

• Service updates and announcements
• Educational content about the legal document preparation process
• Promotional offers

You may opt out at any time by clicking the unsubscribe link in any email or by contacting us directly at info@thelegaldocumentgenie.com. Opting out of marketing communications will not affect service-related communications about your active case.`,
  },
  {
    id: 'california-rights',
    title: '7. Your California Privacy Rights (CCPA/CPRA)',
    content: `As a California-based business serving California residents, we are committed to compliance with the California Consumer Privacy Act (CCPA) and the California Privacy Rights Act (CPRA). California residents have the following rights:

Right to Know — You may request information about the categories and specific pieces of personal information we have collected about you and how we use it.

Right to Delete — You may request deletion of your personal information, subject to certain legal exceptions.

Right to Correct — You may request correction of inaccurate personal information we hold about you.

Right to Opt Out of Sale or Sharing — We do not sell or share your personal information. No opt-out is necessary, but you may contact us to confirm this practice.

Right to Limit Use of Sensitive Personal Information — You may request that we limit the use of your sensitive personal information to what is necessary to provide the services you have requested.

Right to Non-Discrimination — We will not discriminate against you for exercising any of these rights.

To exercise any of these rights, contact us at: info@thelegaldocumentgenie.com. We will respond within 45 days as required by law. We may request that you verify your identity before processing your request.`,
  },
  {
    id: 'data-security',
    title: '8. Data Security',
    content: `We take the security of your information seriously. We implement reasonable administrative, technical, and physical safeguards to protect your personal information from unauthorized access, disclosure, alteration, or destruction.

Sensitive personal information is handled exclusively through Clio, a platform purpose-built for legal practice management with industry-standard security controls. Payment information is processed exclusively through Shopify's secure infrastructure.

No method of transmission over the internet is 100% secure. While we strive to protect your information, we cannot guarantee absolute security.`,
  },
  {
    id: 'data-retention',
    title: '9. Data Retention',
    content: `We retain your personal information only as long as necessary to:

• Fulfill the services you have requested
• Comply with California LDA recordkeeping requirements
• Resolve disputes and enforce our agreements
• Meet applicable legal and regulatory obligations

When your information is no longer needed for these purposes, we will delete or de-identify it in accordance with applicable law.`,
  },
  {
    id: 'no-sale',
    title: '10. No Sale of Personal Information',
    content: `We do not sell, rent, trade, or otherwise share your personal information with third parties for monetary or other valuable consideration. This applies to all categories of personal information, including sensitive personal information.`,
  },
  {
    id: 'childrens-privacy',
    title: '11. Children\'s Privacy',
    content: `Our services are not directed to individuals under the age of 18. We do not knowingly collect personal information from minors. If you believe a minor has submitted information through our website, please contact us immediately at info@thelegaldocumentgenie.com.`,
  },
  {
    id: 'third-party-links',
    title: '12. Links to Third-Party Websites',
    content: `Our website may contain links to third-party websites. We are not responsible for the privacy practices of those sites and encourage you to review their privacy policies before submitting any information.`,
  },
  {
    id: 'lda-disclosure',
    title: '13. LDA Disclosure',
    content: `The Legal Document Genie is a Legal Document Assistant registered with Los Angeles County (LDA #2018007072), as required by California Business and Professions Code §6400 et seq. We are not attorneys. We cannot give legal advice, represent you in court, or select legal documents for you. All document selections are made by you, the client.`,
  },
  {
    id: 'updates',
    title: '14. Updates to This Policy',
    content: `We may update this Privacy Policy from time to time to reflect changes in our practices or applicable law. When we make material changes, we will update the Effective Date at the top of this page. Your continued use of our services after any changes constitutes your acceptance of the revised policy.`,
  },
  {
    id: 'contact',
    title: '15. Contact Us',
    content: `If you have questions, concerns, or requests regarding this Privacy Policy, please contact us:

The Legal Document Genie
Email: info@thelegaldocumentgenie.com
Website: thelegaldocumentgenie.com
Los Angeles County LDA Registration No. 2018007072`,
  },
];

const PrivacyPolicyPage = () => {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />

      {/* Hero */}
      <section className="pt-[80px] bg-[#f7feff] border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 text-center">
          <div className="inline-flex items-center gap-2 bg-[#00cfff]/10 text-[#009ab8] text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-5">
            <i className="ri-shield-check-line text-sm"></i>
            Legal Document GENIE
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-4 tracking-tight">Privacy Policy</h1>
          <p className="text-gray-500 text-sm mb-1">Effective Date: April 9, 2026</p>
          <p className="text-gray-400 text-xs">Los Angeles County LDA Registration No. 2018007072</p>
        </div>
      </section>

      {/* Main content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-6 lg:px-10 py-14">

        {/* Intro note */}
        <div className="bg-[#f7feff] border border-[#00cfff]/30 rounded-xl px-6 py-5 mb-10 flex gap-4 items-start">
          <div className="w-9 h-9 flex items-center justify-center flex-shrink-0">
            <i className="ri-information-line text-xl text-[#00cfff]"></i>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800 mb-1">We are not a law firm.</p>
            <p className="text-sm text-gray-600 leading-relaxed">
              The Legal Document Genie is a California-registered Legal Document Assistant (LDA #2018007072). We prepare legal documents for self-represented individuals — we do not provide legal advice or representation. Questions? <a href="mailto:info@thelegaldocumentgenie.com" className="text-[#009ab8] font-semibold hover:underline cursor-pointer">Contact us anytime</a>.
            </p>
          </div>
        </div>

        {/* Table of Contents */}
        <nav className="bg-gray-50 rounded-xl px-6 py-5 mb-12 border border-gray-100">
          <h2 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Table of Contents</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="text-sm text-gray-600 hover:text-[#009ab8] cursor-pointer transition-colors flex items-start gap-1.5"
                >
                  <i className="ri-arrow-right-s-line text-xs mt-0.5 flex-shrink-0 text-gray-400"></i>
                  <span>{s.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* Sections */}
        <div className="flex flex-col gap-12">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-24">
              <h2 className="text-xl font-black text-gray-900 mb-4 pb-3 border-b border-gray-100">
                {section.title}
              </h2>

              {section.content && (
                <div className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                  {section.content}
                </div>
              )}

              {section.subsections && (
                <div className="flex flex-col gap-6 mt-2">
                  {section.subsections.map((sub) => (
                    <div key={sub.title}>
                      <h3 className="text-sm font-black text-gray-800 mb-2">{sub.title}</h3>
                      <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{sub.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Contact CTA */}
        <div className="mt-16 bg-gray-900 rounded-2xl px-8 py-10 text-center">
          <div className="w-12 h-12 flex items-center justify-center mx-auto mb-4">
            <i className="ri-mail-send-line text-3xl text-[#00cfff]"></i>
          </div>
          <h3 className="text-xl font-black text-white mb-2">Have questions about your privacy?</h3>
          <p className="text-sm text-white/60 mb-6 max-w-md mx-auto">
            We're happy to explain how we handle your data. Reach out anytime and we'll respond promptly.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="mailto:info@thelegaldocumentgenie.com"
              className="whitespace-nowrap cursor-pointer bg-[#00cfff] text-black font-black text-sm px-6 py-3 rounded-md hover:bg-[#00b8e6] transition-colors"
            >
              Email Us
            </a>
            <Link
              to="/contact-us"
              className="whitespace-nowrap cursor-pointer bg-white/10 text-white font-bold text-sm px-6 py-3 rounded-md hover:bg-white/20 transition-colors"
            >
              Contact Page
            </Link>
          </div>
        </div>

        {/* Related links */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-gray-500">
          <Link to="/terms-and-conditions" className="hover:text-[#009ab8] cursor-pointer transition-colors flex items-center gap-1.5">
            <i className="ri-file-text-line text-xs"></i>
            Terms &amp; Conditions
          </Link>
          <span className="hidden sm:block text-gray-300">|</span>
          <Link to="/disclaimer" className="hover:text-[#009ab8] cursor-pointer transition-colors flex items-center gap-1.5">
            <i className="ri-alert-line text-xs"></i>
            Disclaimer
          </Link>
          <span className="hidden sm:block text-gray-300">|</span>
          <Link to="/faqs" className="hover:text-[#009ab8] cursor-pointer transition-colors flex items-center gap-1.5">
            <i className="ri-question-line text-xs"></i>
            FAQs
          </Link>
          <span className="hidden sm:block text-gray-300">|</span>
          <Link to="/contact-us" className="hover:text-[#009ab8] cursor-pointer transition-colors flex items-center gap-1.5">
            <i className="ri-customer-service-line text-xs"></i>
            Contact Us
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default PrivacyPolicyPage;
