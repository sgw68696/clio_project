import { useState } from 'react';

interface ServiceFaqSectionProps {
  eyebrow: string;
  heading: string;
  faqs: { q: string; a: string }[];
}

const ServiceFaqSection = ({ eyebrow, heading, faqs }: ServiceFaqSectionProps) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="w-full bg-white py-16 px-6 lg:px-10">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <p className="text-xs font-black tracking-[0.2em] uppercase text-[#009ab8] mb-3">
            {eyebrow}
          </p>
          <h2 className="text-3xl lg:text-4xl font-black text-gray-900 leading-tight">{heading}</h2>
        </div>

        <div className="flex flex-col gap-2.5">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={faq.q}
                className="rounded-xl border bg-white overflow-hidden transition-colors"
                style={{ borderColor: isOpen ? '#00cfff' : '#eef0f3' }}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer hover:bg-[#fafcff] transition-colors"
                >
                  <h3 className="text-sm font-black text-gray-900 pr-2">{faq.q}</h3>
                  <div
                    className={`w-7 h-7 flex items-center justify-center rounded-full flex-shrink-0 transition-colors ${
                      isOpen ? 'bg-[#00cfff] text-gray-900' : 'bg-gray-50 text-gray-500'
                    }`}
                  >
                    <i className={`${isOpen ? 'ri-subtract-line' : 'ri-add-line'} text-sm`}></i>
                  </div>
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-xs lg:text-sm text-gray-600 leading-relaxed">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ServiceFaqSection;