import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import { Link } from 'react-router-dom';

const sections = [
  {
    id: 'how-you-agree',
    title: '1. How You Agree to These Terms',
    content: `These Terms of Service govern all services provided by The Legal Document Genie. You agree to these Terms in two steps:

At checkout: By placing your order on our Shopify store, you confirm you have read and agree to these Terms and acknowledge that this is a document preparation service, not legal advice.

Before work begins: You will receive a separate written Client Agreement through our secure client portal. California law (Business & Professions Code §6410) requires that a written contract be signed before any document preparation work begins. No work will start until that agreement is signed.

If you do not agree to these Terms, do not place an order or use our services.`,
  },
  {
    id: 'who-we-are',
    title: '2. Who We Are',
    content: `The Legal Document Genie is a trade name of Los Angeles Legal Lab, Inc., a California Legal Document Assistant business, registered and bonded with Los Angeles County (LDA #2018007072). We are bonded through Travelers Casualty and Surety Company of America (LDA Bond No. E926492; Unlawful Detainer Bond No. 108101294). We operate at thelegaldocumentgenie.com and provide non-attorney legal document preparation services to self-represented individuals in California.

We are not a law firm. No attorney-client relationship is created by using our services. Our services do not constitute the practice of law.`,
  },
  {
    id: 'nature-of-services',
    title: '3. Nature of Our Services',
    content: `The Legal Document Genie provides the following services only:
• Preparation of legal documents based exclusively on information you provide
• General procedural information about the court filing process
• Delivery of completed documents with filing instructions

We do not provide and are expressly prohibited by law from providing:
• Legal advice of any kind
• Legal strategy or recommendations
• Interpretation of laws as they apply to your situation
• Representation in court or before any tribunal
• Selection of legal documents on your behalf — you select all documents

You, as the client, are solely responsible for selecting the documents you need, reviewing all completed documents before filing, and all decisions and outcomes related to your legal matter.`,
  },
  {
    id: 'right-to-cancel',
    title: '4. Your Right to Cancel — Statutory Notice',
    content: `IMPORTANT: Under California Business & Professions Code §6411, you have the right to cancel this agreement within 24 hours of signing the written Client Agreement (completed in our secure client portal) and receive a full refund of any fees paid, provided no work has begun. To cancel, contact us immediately at info@thelegaldocumentgenie.com.

After the 24-hour cancellation window has passed or work has begun (whichever comes first), the refund policy in Section 9 applies.`,
  },
  {
    id: 'fee-disclosure',
    title: '5. Fee Disclosure',
    content: `In compliance with California Business & Professions Code §6410, all fees are disclosed to you before work begins. Our services are offered on a flat-fee basis as follows:

Uncontested Divorce:
• Genie, Let's Get Started — $1,799
• Genie Take This Off My Hands — $2,600
• Genie VIP — $3,400

Child Custody:
• Genie, Let's Get Started — $1,799
• Genie Take This Off My Hands — $2,600
• Genie VIP — $3,400

Domestic Violence Restraining Order:
• Genie, Let's Get Started — $1,997
• Genie Take This Off My Hands — $2,997
• Genie VIP — $3,997

These are fees for our document preparation services, not legal representation or court fees. Government filing fees and third-party costs are separate where applicable. Domestic violence restraining order requests do not require a court filing fee. Clients may request complimentary preparation of an FW-001 fee waiver application where applicable. A full itemized description of each package is provided at the point of purchase and in your written Client Agreement.

We reserve the right to update pricing at any time. Pricing in effect at the time of your purchase governs your order.

Buy Now Pay Later options (Klarna, Shop Pay Installments, Affirm) may be available at checkout. Use of these services is subject to the terms of the respective third-party provider.`,
  },
  {
    id: 'client-responsibilities',
    title: '6. Client Responsibilities',
    content: `By using our services, you agree and confirm that:
• You are representing yourself in your legal matter as a self-represented litigant
• You are not retaining The Legal Document Genie as your attorney or legal representative
• You have selected the documents you need — we have not selected them for you
• All information you provide to us is accurate, truthful, and complete
• You will review all completed documents carefully before filing them with any court
• You are responsible for all decisions made in connection with your legal matter
• You are responsible for ensuring your documents comply with current court requirements
• You will notify us promptly of any errors or omissions in your documents

We are not responsible for errors resulting from inaccurate or incomplete information you provide.`,
  },
  {
    id: 'two-step-contract',
    title: '7. Two-Step Contract Process',
    content: `Step 1 — Checkout Agreement (Shopify)
When you complete your purchase, you confirm agreement to these Terms by clicking the order confirmation button. The following disclosure appears at checkout:
"By placing your order, you agree to our Terms of Service and acknowledge that The Legal Document Genie is a registered LDA, not a law firm, and does not provide legal advice."

Step 2 — Written Client Agreement (Secure Client Portal)
Following your purchase, you will receive access to our secure client portal where you will sign a written Client Agreement as required by California Business & Professions Code §6410. This agreement will include:
• An itemized statement of all services and fees
• Your acknowledgment of the LDA disclosure
• Your 24-hour cancellation rights notice
• Your confirmation that you have selected your own documents
• Bond disclosure information

No document preparation work will begin until your written Client Agreement is signed in the secure client portal.`,
  },
  {
    id: 'sensitive-information',
    title: '8. Sensitive Information',
    content: `To prepare your legal documents, you will provide sensitive personal information including Social Security numbers, dates of birth, financial information, and information about your case. This information is:
• Entered directly by you into our secure client portal
• Not stored on our own servers or website
• Used solely for the purpose of preparing your legal documents
• Never sold, shared for marketing purposes, or disclosed to unauthorized parties

By providing this information, you consent to its use for document preparation purposes as described in our Privacy Policy.`,
  },
  {
    id: 'refund-policy',
    title: '9. Refund Policy',
    content: `Our refund policy is as follows:

Full refund: Available if you cancel within 24 hours of signing your written Client Agreement AND before any work has begun, as provided under California Business & Professions Code §6411.

Partial refund: May be considered at our discretion if work has begun but is not complete, based on the proportion of work completed.

No refund: Once document preparation is complete and documents have been delivered to you.

We do not issue refunds for:
• Court rejection of documents due to inaccurate or incomplete information you provided
• Legal outcomes or court decisions
• Your decision to change legal strategy after work has begun
• Delays caused by court processing times

To request a refund, contact us at info@thelegaldocumentgenie.com within the applicable window.`,
  },
  {
    id: 'no-guarantee',
    title: '10. No Guarantee of Results',
    content: `The Legal Document Genie does not guarantee:
• Court acceptance or approval of any document
• Any particular outcome in your legal matter
• That completed documents will be free of error if based on inaccurate information you provided
• Collection of any judgment or award

Legal outcomes depend on many factors beyond document preparation, including judicial discretion, opposing parties, and applicable law. We prepare documents only.`,
  },
  {
    id: 'third-party-providers',
    title: '11. Third-Party Service Providers',
    content: `We use the following third-party platforms to operate our services. Your use of these platforms is subject to their respective terms and privacy policies:
• Shopify — payment processing and order management
• Zapier — workflow automation between platforms
• Readdy.ai — website hosting
• Buy Now Pay Later providers (Klarna, Shop Pay Installments, Affirm) — financing options

We are not responsible for the performance, security, or terms of these third-party platforms.`,
  },
  {
    id: 'disclaimer-warranties',
    title: '12. Disclaimer of Warranties',
    content: `All services are provided "as is" and "as available." To the fullest extent permitted by California law, The Legal Document Genie makes no warranties, express or implied, regarding:
• Court acceptance of any completed document
• Fitness of any document for any particular legal purpose
• Uninterrupted or error-free service availability

Nothing in this section limits your statutory rights as a California consumer.`,
  },
  {
    id: 'limitation-liability',
    title: '13. Limitation of Liability',
    content: `To the fullest extent permitted by California law, The Legal Document Genie's total liability for any claim arising from our services shall not exceed the amount you paid for the specific service giving rise to the claim.

We are not liable for:
• Legal outcomes or court decisions
• Financial losses resulting from your legal matter
• Indirect, consequential, or punitive damages
• Errors resulting from inaccurate or incomplete information you provided

Nothing in this section is intended to limit any rights you have under California consumer protection law or the California Legal Document Assistant Act.`,
  },
  {
    id: 'indemnification',
    title: '14. Indemnification',
    content: `You agree to indemnify and hold harmless The Legal Document Genie, its owners, employees, and agents from any claims, damages, or expenses (including reasonable legal fees) arising from:
• Inaccurate or false information you provided
• Your use or misuse of completed documents
• Your violation of any court rule or applicable law`,
  },
  {
    id: 'governing-law',
    title: '15. Governing Law and Dispute Resolution',
    content: `These Terms are governed by the laws of the State of California, without regard to conflict of law principles. Any dispute arising from these Terms or our services shall be resolved in the state or federal courts located in Los Angeles County, California, and you consent to personal jurisdiction in those courts.

Nothing in this section limits your right to file a complaint with the Los Angeles County LDA program, the California Department of Consumer Affairs, or any other applicable regulatory body.`,
  },
  {
    id: 'changes-to-terms',
    title: '16. Changes to These Terms',
    content: `We may update these Terms from time to time. Material changes will be posted on our website with an updated Effective Date. Your continued use of our services after changes are posted constitutes acceptance of the updated Terms. For active client matters, the Terms in effect at the time of your written Client Agreement govern your case.`,
  },
  {
    id: 'contact-us',
    title: '17. Contact Us',
    content: `For questions about these Terms, to exercise your cancellation rights, or to submit a complaint:

The Legal Document Genie (Los Angeles Legal Lab, Inc.)
Email: info@thelegaldocumentgenie.com
Website: thelegaldocumentgenie.com
Los Angeles County LDA Registration No. 2018007072`,
  },
];

const TermsAndConditionsPage = () => {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />

      {/* Hero */}
      <section className="pt-[80px] bg-[#f7feff] border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 text-center">
          <div className="inline-flex items-center gap-2 bg-[#00cfff]/10 text-[#009ab8] text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-5">
            <i className="ri-file-text-line text-sm"></i>
            Legal Document GENIE
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-3 tracking-tight">Terms of Service &amp; Client Agreement</h1>
          <p className="text-gray-500 text-sm mb-1">Los Angeles Legal Lab, Inc.</p>
          <p className="text-gray-500 text-sm mb-1">Effective Date: April 9, 2026</p>
          <p className="text-gray-400 text-xs mb-1">Los Angeles County LDA Registration No. 2018007072</p>
          <p className="text-gray-400 text-xs mb-1">Bonding Company: Travelers Casualty and Surety Company of America</p>
          <p className="text-gray-400 text-xs">LDA Bond No. E926492 &nbsp;|&nbsp; Unlawful Detainer Bond No. 108101294</p>
        </div>
      </section>

      {/* Main content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-6 lg:px-10 py-14">

        {/* Required California Disclosure Banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-6 py-5 mb-8 flex gap-4 items-start">
          <div className="w-9 h-9 flex items-center justify-center flex-shrink-0">
            <i className="ri-alert-line text-xl text-amber-500"></i>
          </div>
          <div>
            <p className="text-sm font-black text-amber-800 mb-2 uppercase tracking-wide">Required California Disclosure (Business &amp; Professions Code §6410)</p>
            <p className="text-sm text-amber-700 leading-relaxed">
              The Legal Document Genie is a trade name of <strong>Los Angeles Legal Lab, Inc.</strong>, a Registered and Bonded Legal Document Assistant (LDA), registered with Los Angeles County (LDA #2018007072). Bonded through Travelers Casualty and Surety Company of America — LDA Bond No. E926492 | Unlawful Detainer Bond No. 108101294.
            </p>
            <p className="text-sm text-amber-700 leading-relaxed mt-2">
              We are <strong>NOT attorneys</strong>. We <strong>CANNOT</strong> give legal advice, represent you in court, or tell you what to do in your legal matter. We prepare legal documents only, based solely on the information you provide. You are representing yourself. If you need legal advice, you must consult a licensed California attorney.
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
              <div className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                {section.content}
              </div>
            </section>
          ))}
        </div>

        {/* LDA Badge */}
        <div className="mt-14 bg-[#f7feff] border border-[#00cfff]/30 rounded-xl px-6 py-5 flex flex-col sm:flex-row items-center gap-5">
          <div className="w-14 h-14 flex items-center justify-center flex-shrink-0 bg-[#00cfff]/10 rounded-full">
            <i className="ri-shield-check-line text-2xl text-[#00cfff]"></i>
          </div>
          <div>
            <p className="text-sm font-black text-gray-800 mb-1">Licensed &amp; Bonded Legal Document Assistant</p>
            <p className="text-sm text-gray-600">LDA Registration #2018007072 — Los Angeles County, California. Bonded through Travelers Casualty and Surety Company of America. LDA Bond No. E926492 | Unlawful Detainer Bond No. 108101294. In full compliance with California Business &amp; Professions Code §6400.</p>
          </div>
        </div>

        {/* Contact CTA */}
        <div className="mt-8 bg-gray-900 rounded-2xl px-8 py-10 text-center">
          <div className="w-12 h-12 flex items-center justify-center mx-auto mb-4">
            <i className="ri-question-answer-line text-3xl text-[#00cfff]"></i>
          </div>
          <h3 className="text-xl font-black text-white mb-2">Questions about these Terms?</h3>
          <p className="text-sm text-white/60 mb-6 max-w-md mx-auto">
            We're happy to clarify anything. Contact us and we'll respond promptly.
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
          <Link to="/privacy-policy" className="hover:text-[#009ab8] cursor-pointer transition-colors flex items-center gap-1.5">
            <i className="ri-shield-check-line text-xs"></i>
            Privacy Policy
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

export default TermsAndConditionsPage;
