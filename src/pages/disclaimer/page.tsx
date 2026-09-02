import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import { Link } from 'react-router-dom';

const sections = [
  {
    id: 'not-a-law-firm',
    title: '1. We Are Not a Law Firm',
    content: `The Legal Document GENIE is a legal document preparation service operated by a Licensed Document Assistant (LDA), registration number #2018007072, in the State of California. We are NOT a law firm and do NOT provide legal advice, legal representation, or legal counsel of any kind.

Nothing on this website, in our services, in any communications from us, or in any documents we prepare constitutes legal advice. The information and services we provide are for general informational and document preparation purposes only.

Use of our services does NOT create an attorney-client relationship between you and The Legal Document GENIE, or between you and any of our employees, agents, or contractors.`,
  },
  {
    id: 'lda-disclosure',
    title: '2. Licensed Document Assistant (LDA) Disclosure',
    content: `As required by California Business and Professions Code Section 6400 et seq., we make the following disclosures:

• The Legal Document GENIE is registered as a Legal Document Assistant in the State of California. LDA Registration #2018007072.
• We are NOT attorneys and CANNOT give legal advice.
• We can only provide self-help services at your specific direction.
• We cannot tell you whether you need a particular legal document.
• We cannot explain what the legal consequences of signing a legal document will be.
• We are not permitted to practice law, and the services we provide are not a substitute for the advice of an attorney.
• We are bonded as required by California law.

If you need legal advice about your specific situation, please consult a licensed California attorney.`,
  },
  {
    id: 'no-guarantee',
    title: '3. No Guarantee of Legal Outcomes',
    content: `The Legal Document GENIE makes no representations, warranties, or guarantees regarding:

• The accuracy, completeness, or legal sufficiency of any documents we prepare
• The acceptance of any documents by any court, government agency, or other authority
• Any legal outcomes resulting from use of our services or documents we prepare
• Whether our services or documents are appropriate for your specific legal situation

All document preparation is based solely on the information you provide to us. We are not responsible for verifying the accuracy of the information you provide. If the information you provide is inaccurate, incomplete, or misleading, we cannot be held responsible for any resulting errors in the documents we prepare or for any legal consequences thereof.

Outcomes in legal proceedings depend on many factors beyond document preparation, including but not limited to the specific facts of your case, applicable law, judicial interpretation, and the actions of other parties. We cannot and do not guarantee any particular outcome.`,
  },
  {
    id: 'court-filing',
    title: '4. Court Filing & Deadlines',
    content: `You are solely responsible for:

• Filing all documents with the correct court or government agency
• Meeting all applicable filing deadlines and statutes of limitations
• Paying all court filing fees, service fees, and other costs
• Serving all documents on all required parties in the manner required by law
• Ensuring documents are complete and correct before filing
• Following all applicable court rules and local rules

Missing a filing deadline or statute of limitations may permanently bar you from pursuing your legal matter. The Legal Document GENIE is not responsible for any deadlines, filing requirements, or legal procedures. We strongly encourage you to consult with a licensed attorney to understand all deadlines and requirements applicable to your specific situation.`,
  },
  {
    id: 'accuracy',
    title: '5. Accuracy of Information on This Website',
    content: `The information contained on this website is provided for general informational purposes only. While we make reasonable efforts to keep the information current and accurate, we make no representations or warranties of any kind, express or implied, about the completeness, accuracy, reliability, suitability, or availability of the information, products, services, or related graphics contained on this website.

Laws and court procedures change frequently. Information on this website may not reflect the most current legal developments. You should not rely on information on this website as a substitute for legal advice from a licensed attorney.

Any reliance you place on information from this website is strictly at your own risk.`,
  },
  {
    id: 'third-party',
    title: '6. Third-Party Links & Resources',
    content: `This website may contain links to third-party websites, resources, or services. These links are provided for your convenience only. The Legal Document GENIE has no control over the content of those sites and accepts no responsibility for them or for any loss or damage that may arise from your use of them.

Inclusion of any link does not imply endorsement by The Legal Document GENIE of the linked site, and we are not responsible for the accuracy or content of any third-party website.`,
  },
  {
    id: 'scope',
    title: '7. Scope of Our Services',
    content: `Our document preparation services are limited to documents for use in California courts and California government agencies unless otherwise expressly stated. We do not prepare documents for use in federal court proceedings, or in courts or agencies outside of California, unless specifically indicated.

We serve self-represented litigants only. We do not provide services to attorneys or to parties who are represented by attorneys in the same matter for which they are seeking our assistance.

Our services are available only to individuals who are 18 years of age or older and who have the legal capacity to enter into a binding agreement.`,
  },
  {
    id: 'limitation',
    title: '8. Limitation of Liability',
    content: `TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, THE LEGAL DOCUMENT GENIE AND ITS OFFICERS, DIRECTORS, EMPLOYEES, AGENTS, AND LICENSORS SHALL NOT BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING FROM YOUR USE OF OUR SERVICES OR WEBSITE, INCLUDING BUT NOT LIMITED TO:

• Adverse legal outcomes or court decisions
• Rejection of documents by any court or agency
• Missed filing deadlines or statutes of limitations
• Errors or omissions in documents based on information you provided
• Any decisions made in reliance on information from our website

OUR TOTAL LIABILITY TO YOU SHALL NOT EXCEED THE AMOUNT YOU ACTUALLY PAID TO US FOR THE SPECIFIC SERVICE GIVING RISE TO THE CLAIM.`,
  },
  {
    id: 'contact-disclaimer',
    title: '9. Questions & Contact',
    content: `If you have any questions about this disclaimer or about the scope of our services, please contact us before purchasing:

The Legal Document GENIE
Email: info@thelegaldocumentgenie.com
Website: thelegaldocumentgenie.com
LDA Registration: #2018007072 — State of California

We are happy to explain exactly what we can and cannot do for you, so you can make an informed decision about whether our services are right for your situation.`,
  },
];

const DisclaimerPage = () => {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />

      {/* Hero */}
      <section className="pt-[80px] bg-[#fff8f0] border-b border-orange-100">
        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 text-center">
          <div className="inline-flex items-center gap-2 bg-orange-100 text-orange-700 text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-5">
            <i className="ri-alert-line text-sm"></i>
            Important Notice
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-4 tracking-tight">Disclaimer</h1>
          <p className="text-gray-500 text-sm max-w-xl mx-auto">Please read this disclaimer carefully before using our services. It explains important limitations on what we can and cannot do for you.</p>
        </div>
      </section>

      {/* Main content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-6 lg:px-10 py-14">

        {/* Key callout */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-6 py-5 mb-10 flex gap-4 items-start">
          <div className="w-9 h-9 flex items-center justify-center flex-shrink-0">
            <i className="ri-scales-line text-xl text-amber-500"></i>
          </div>
          <div>
            <p className="text-sm font-black text-amber-800 mb-1">We are NOT a law firm</p>
            <p className="text-sm text-amber-700 leading-relaxed">
              The Legal Document GENIE is a Licensed Document Assistant (LDA #2018007072), not an attorney or law firm. We prepare legal documents — we do not give legal advice. For advice specific to your situation, please consult a licensed California attorney.
            </p>
          </div>
        </div>

        {/* Table of Contents */}
        <nav className="bg-gray-50 rounded-xl px-6 py-5 mb-12 border border-gray-100">
          <h2 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Contents</h2>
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
            <p className="text-sm text-gray-600">LDA Registration #2018007072 — State of California. Registered, bonded, and in full compliance with California Business &amp; Professions Code §6400 et seq.</p>
          </div>
        </div>

        {/* Contact CTA */}
        <div className="mt-8 bg-gray-900 rounded-2xl px-8 py-10 text-center">
          <div className="w-12 h-12 flex items-center justify-center mx-auto mb-4">
            <i className="ri-customer-service-line text-3xl text-[#00cfff]"></i>
          </div>
          <h3 className="text-xl font-black text-white mb-2">Not sure if we can help you?</h3>
          <p className="text-sm text-white/60 mb-6 max-w-md mx-auto">
            Reach out before you purchase — we'll honestly tell you whether our services are right for your situation.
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
          <Link to="/terms-and-conditions" className="hover:text-[#009ab8] cursor-pointer transition-colors flex items-center gap-1.5">
            <i className="ri-file-text-line text-xs"></i>
            Terms &amp; Conditions
          </Link>
          <span className="hidden sm:block text-gray-300">|</span>
          <Link to="/faqs" className="hover:text-[#009ab8] cursor-pointer transition-colors flex items-center gap-1.5">
            <i className="ri-question-line text-xs"></i>
            FAQs
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default DisclaimerPage;
