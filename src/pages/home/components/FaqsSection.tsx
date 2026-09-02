import { useState } from 'react';

const faqs = [
  { q: 'Are you attorneys and do you provide legal advice?', a: 'Great question! We are NOT attorneys. We are a document preparation company legally bonded and registered with Los Angeles County (LDA # 2018007072). We prepare the legal forms — the same forms attorneys would complete but at a fraction of the price. If you need legal advice, please contact your local bar association.' },
  { q: 'Do I have to come to your office?', a: 'All of our services can be done remotely. We are set up to complete the services for you so that you do not have to come to the office.' },
  { q: 'Do you charge by the hour?', a: 'No. While our services are highly specialized and technical, we charge ONE flat fee. No hourly billing, no surprises.' },
  { q: 'Can you tell me a little about the process?', a: 'You sign up through our website by choosing your service. Once you make a purchase you will be asked to complete an intake form. Depending upon the complexity of your matter, we can complete your paperwork in as fast as 48 hours.' },
  { q: 'Do you have Spanish-speaking staff?', a: 'You are in luck! Many members of our staff are bilingual and we are happy to assist you in Spanish as well.' },
  { q: 'Why should I choose The Legal Document Genie?', a: 'Our hours are very flexible. We are a lifestyle firm — our employees work flexible hours which means we are responsive to the needs of our customers. Our staff is located throughout California and is highly trained.' },
  { q: 'Are court filing fees included in your prices?', a: 'Court filing fees are NOT included in our prices. However, in some cases, fee waivers are available and can be filed with the appropriate court.' },
  { q: 'What are your hours?', a: 'Unlike most attorneys and other legal document preparation firms, we are open 24 hours/7 days a week. We work around your schedule, you don\'t have to work around ours.' },
  { q: 'I live outside of California — can you still help?', a: 'Right now, we are only doing legal document preparation in the State of California, but we will be expanding to other states soon.' },
];

const FaqsSection = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const toggle = (i: number) => setOpenIndex(openIndex === i ? null : i);

  return (
    <section className="w-full bg-[#f0fbff] py-24 px-6 lg:px-10">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col gap-3 mb-12">
          <span className="text-xs font-black tracking-[0.2em] uppercase text-[#00cfff]">FAQs</span>
          <h2 className="text-4xl lg:text-5xl font-black text-[#111] leading-tight">Questions? We&apos;ve Got Answers.</h2>
        </div>
        <div className="flex flex-col gap-3">
          {faqs.map((faq, i) => (
            <div key={i} className={`rounded-2xl border-2 overflow-hidden transition-colors ${openIndex === i ? 'border-[#00cfff]' : 'border-gray-100'}`}>
              <button
                className="w-full flex items-center justify-between px-6 py-5 text-left cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => toggle(i)}
              >
                <h4 className="text-sm font-black text-[#111] pr-4">{faq.q}</h4>
                <div className="w-7 h-7 flex items-center justify-center flex-shrink-0 rounded-full bg-gray-100 text-gray-500">
                  <i className={`${openIndex === i ? 'ri-subtract-line' : 'ri-add-line'} text-base`}></i>
                </div>
              </button>
              {openIndex === i && (
                <div className="px-6 pb-6 text-sm text-gray-500 leading-relaxed border-t border-gray-100 pt-4">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FaqsSection;
