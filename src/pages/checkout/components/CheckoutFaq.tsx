import { useState } from 'react';

interface FaqItem {
  q: string;
  a: string;
  icon: string;
}

const FAQS: FaqItem[] = [
  {
    icon: 'ri-time-line',
    q: 'How long does the process take?',
    a: 'Most clients receive their completed documents within 3–5 business days after submitting their intake form. If you need them sooner, Genie VIP includes priority 24–48 hour turnaround. We\'ll always keep you updated on progress along the way.',
  },
  {
    icon: 'ri-refund-2-line',
    q: 'What is your refund policy?',
    a: 'We offer a full 7-day money-back guarantee. If you\'re not satisfied for any reason within 7 days of your purchase, just contact us and we\'ll issue a complete refund — no questions asked, no hoops to jump through.',
  },
  {
    icon: 'ri-file-list-3-line',
    q: 'What happens after I complete my order?',
    a: 'Right after checkout, you\'ll receive a confirmation email. Within 1 business day, your dedicated case coordinator will reach out to send you a short intake form. Once you fill that out, we get to work preparing your documents. You\'ll review everything before anything is filed.',
  },
  {
    icon: 'ri-edit-line',
    q: 'Can I make changes after submitting?',
    a: 'Absolutely. Nothing is filed without your explicit approval. You\'ll have a full review period to request edits, ask questions, or adjust any details. We don\'t move forward until you\'re completely comfortable.',
  },
  {
    icon: 'ri-scales-3-line',
    q: 'Is this the same as hiring a lawyer?',
    a: 'No — and that\'s actually the point. We\'re a licensed Legal Document Assistant (LDA #2018007072), which means we prepare official California Courts forms based on your inputs at a fraction of attorney costs. We don\'t provide legal advice, but we handle all the paperwork accurately and efficiently.',
  },
  {
    icon: 'ri-question-answer-line',
    q: 'What if my situation is complicated?',
    a: 'That\'s what Genie Take This Off My Hands and Genie VIP are designed for. Complex asset division, child custody arrangements, or contested elements — our team has handled it all. If we ever feel your situation requires an attorney, we\'ll tell you honestly rather than take your money.',
  },
  {
    icon: 'ri-lock-2-line',
    q: 'Is my personal information secure?',
    a: 'Yes. All data is transmitted over encrypted connections and stored securely. We never sell or share your personal information with third parties. Your case details are only accessible to your assigned coordinator.',
  },
];

const CheckoutFaq = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (i: number) => setOpenIndex(openIndex === i ? null : i);

  return (
    <section className="w-full max-w-5xl mx-auto px-6 pb-16 pt-4">
      {/* Section header */}
      <div className="text-center mb-10">
        <p className="text-xs font-black tracking-widest text-[#00cfff] uppercase mb-2">Before You Checkout</p>
        <h2 className="text-2xl md:text-3xl font-black text-gray-900 mb-3">Common questions, honest answers</h2>
        <p className="text-sm text-gray-400 max-w-lg mx-auto leading-relaxed">
          Still on the fence? Here are the things most people want to know before they complete their order.
        </p>
      </div>

      {/* Accordion */}
      <div className="flex flex-col gap-3 max-w-3xl mx-auto">
        {FAQS.map((faq, i) => {
          const isOpen = openIndex === i;
          return (
            <div
              key={i}
              className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                isOpen ? 'border-[#00cfff]/40 bg-white' : 'border-gray-100 bg-white hover:border-gray-200'
              }`}
            >
              <button
                type="button"
                onClick={() => toggle(i)}
                className="w-full flex items-center gap-4 px-5 py-4 text-left cursor-pointer group"
              >
                {/* Icon */}
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                  isOpen ? 'bg-[#00cfff]/15' : 'bg-gray-50 group-hover:bg-gray-100'
                }`}>
                  <i className={`${faq.icon} text-base ${isOpen ? 'text-[#00cfff]' : 'text-gray-400'}`}></i>
                </div>

                {/* Question */}
                <span className={`flex-1 text-sm font-black leading-snug transition-colors ${
                  isOpen ? 'text-gray-900' : 'text-gray-700'
                }`}>
                  {faq.q}
                </span>

                {/* Chevron */}
                <div className={`w-6 h-6 flex items-center justify-center flex-shrink-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}>
                  <i className={`ri-arrow-down-s-line text-lg ${isOpen ? 'text-[#00cfff]' : 'text-gray-300'}`}></i>
                </div>
              </button>

              {/* Answer */}
              <div
                className={`transition-all duration-200 ease-in-out overflow-hidden ${
                  isOpen ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0'
                }`}
              >
                <p className="px-5 pb-5 pl-[72px] text-sm text-gray-500 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom CTA nudge */}
      <div className="mt-10 text-center">
        <p className="text-sm text-gray-400 leading-relaxed">
          Still have a question not covered here?{' '}
          <a
            href="mailto:support@legaldocumentgenie.com"
            className="text-gray-700 font-semibold underline underline-offset-2 hover:text-gray-900 cursor-pointer transition-colors"
          >
            Email us directly
          </a>{' '}
          — we usually respond within a few hours.
        </p>
      </div>
    </section>
  );
};

export default CheckoutFaq;
