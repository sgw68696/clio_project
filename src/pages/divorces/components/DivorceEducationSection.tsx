import { useState } from 'react';
import { DIVORCE_EDUCATION, DIVORCE_STAGES } from '@/pages/divorces/data';

const DivorceEducationSection = () => {
  const [openId, setOpenId] = useState<string | null>(DIVORCE_EDUCATION[0].id);

  return (
    <section className="w-full bg-white py-16 px-6 lg:px-10">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-black tracking-[0.2em] uppercase text-[#009ab8] mb-3">
            Understand Before You Choose
          </p>
          <h2 className="text-3xl lg:text-4xl font-black text-gray-900 leading-tight">
            What a California uncontested divorce actually involves
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed mt-3">
            Plain-language explanations of the process, the general stages and the forms — so you can
            shop with confidence instead of guessing.
          </p>
        </div>

        {/* Stage timeline */}
        <div className="rounded-2xl bg-[#f7fdff] border border-[#00cfff]/25 p-6 lg:p-7 mb-10">
          <p className="text-[10px] font-black tracking-[0.2em] uppercase text-gray-400 mb-5">
            The general stages of a California divorce
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {DIVORCE_STAGES.map((stage, index) => (
              <div key={stage.id} className="relative flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 flex items-center justify-center rounded-full bg-gray-900 text-white text-[11px] font-black flex-shrink-0">
                    {index + 1}
                  </div>
                  {index < DIVORCE_STAGES.length - 1 && (
                    <div className="hidden lg:block flex-1 h-px bg-[#00cfff]/40"></div>
                  )}
                </div>
                <p className="text-xs font-black text-gray-900 leading-snug">{stage.title}</p>
                <p className="text-[11px] text-gray-500 leading-relaxed">{stage.description}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-gray-500 leading-relaxed mt-5 pt-4 border-t border-[#00cfff]/20">
            California requires a waiting period: a marriage cannot be final sooner than six months
            from the date the other spouse is served or responds. We can prepare your documents at
            your direction, but we cannot change or shorten that period.
          </p>
        </div>

        {/* Accordion */}
        <div className="flex flex-col gap-2.5">
          {DIVORCE_EDUCATION.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-xl border transition-colors ${
                  isOpen ? 'border-[#00cfff] bg-white' : 'border-gray-150 bg-[#fafcff] hover:border-gray-200'
                }`}
                style={{ borderColor: isOpen ? '#00cfff' : '#eef0f3' }}
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full flex items-center justify-between gap-4 px-5 lg:px-6 py-4 text-left cursor-pointer"
                >
                  <h3 className="text-sm lg:text-[15px] font-black text-gray-900 pr-2">
                    {item.question}
                  </h3>
                  <div
                    className={`w-7 h-7 flex items-center justify-center rounded-full flex-shrink-0 transition-colors ${
                      isOpen ? 'bg-[#00cfff] text-gray-900' : 'bg-white text-gray-500'
                    }`}
                  >
                    <i className={`${isOpen ? 'ri-subtract-line' : 'ri-add-line'} text-sm`}></i>
                  </div>
                </button>
                {isOpen && (
                  <div className="px-5 lg:px-6 pb-5 pt-1 flex flex-col gap-2.5 border-t border-gray-100 mt-0">
                    {item.paragraphs.map((paragraph) => (
                      <p key={paragraph.slice(0, 40)} className="text-xs lg:text-sm text-gray-600 leading-relaxed">
                        {paragraph}
                      </p>
                    ))}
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

export default DivorceEducationSection;