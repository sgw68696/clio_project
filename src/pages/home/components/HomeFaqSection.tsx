import { useState } from 'react';

const faqs = [
  {
    q: 'Do I need a lawyer to get divorced in California?',
    a: 'Not necessarily. If you and your spouse agree on the major issues — such as property division, spousal support, and child custody — you can represent yourself in court. This is called a "pro per" or self-represented divorce. We prepare the documents you choose, at your direction, and help you file them confidently without an attorney.',
  },
  {
    q: 'What documents are used in a California divorce?',
    a: 'California divorce uses standardized forms published by the California Courts. Common forms include the Petition (FL-100), Summons (FL-110), Declaration of Disclosure (FL-140), and the Judgment (FL-180), among others. You choose which forms you want prepared — or you can give us a list from an independent licensed attorney. We cannot tell you which forms apply to your situation, but free court resources are available if you are not sure.',
  },
  {
    q: 'Is this legal advice?',
    a: 'No. We are a legal document preparation service, not a law firm. We do not provide legal advice, represent you in court, or tell you what decisions to make. We prepare your documents based on the information you provide. If you need legal advice, we encourage you to consult a licensed California attorney.',
  },
  {
    q: 'How long does the divorce process take?',
    a: 'California has a mandatory six-month waiting period from the date your spouse is served. However, the total timeline depends on how quickly you complete and file your documents, and how busy your local court is. Having correctly prepared documents from the start helps avoid delays caused by rejected filings.',
  },
  {
    q: 'What if my spouse won\'t cooperate?',
    a: 'If your spouse refuses to respond or participate, California law allows you to proceed with a default divorce. We can help you prepare the documents for a default judgment. However, if your situation is contested or complex, we recommend consulting with a licensed attorney.',
  },
  {
    q: 'How much does it cost compared to hiring an attorney?',
    a: 'The average uncontested divorce handled by an attorney in California costs between $5,000 and $17,000. Our packages start at $1,799, and every package includes document preparation and human quality review.',
  },
];

const HomeFaqSection = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="w-full bg-gray-50 py-20 px-6 lg:px-10">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-sm font-semibold tracking-widest text-[#00cfff] uppercase mb-4">Common Questions</p>
          <h2 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-base text-gray-500 leading-relaxed">
            Honest answers to the questions we hear most often.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl border border-gray-100 overflow-hidden"
            >
              <button
                className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left cursor-pointer"
                onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
              >
                <span className="text-sm font-black text-gray-900 leading-snug">{faq.q}</span>
                <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
                  <i className={`ri-${openIndex === idx ? 'subtract' : 'add'}-line text-lg text-[#00cfff]`}></i>
                </div>
              </button>
              {openIndex === idx && (
                <div className="px-6 pb-5">
                  <p className="text-sm text-gray-500 leading-relaxed">{faq.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <p className="text-sm text-gray-500 mb-3">Still have questions?</p>
          <a
            href="/faqs"
            className="inline-block text-sm font-black text-[#00cfff] border-b-2 border-[#00cfff] pb-0.5 cursor-pointer hover:text-gray-900 hover:border-gray-900 transition-colors whitespace-nowrap"
          >
            View All FAQs &rarr;
          </a>
        </div>
      </div>
    </section>
  );
};

export default HomeFaqSection;
