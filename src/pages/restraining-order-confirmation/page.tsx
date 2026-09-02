import { useState } from 'react';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';

type IntakeStage = 'confirmation' | 'intro' | 'intake' | 'done';

const intakeQuestions = [
  {
    id: 'relationship',
    question: 'What is your relationship to the person you need protection from?',
    options: [
      { label: 'Current or former spouse / domestic partner', value: 'spouse' },
      { label: 'Current or former dating partner', value: 'dating' },
      { label: 'Family member (parent, sibling, child)', value: 'family' },
      { label: 'Roommate or cohabitant', value: 'roommate' },
    ],
  },
  {
    id: 'situation',
    question: 'What best describes your current situation?',
    options: [
      { label: 'Physical abuse or threats of violence', value: 'physical' },
      { label: 'Harassment or stalking', value: 'harassment' },
      { label: 'Emotional or verbal abuse', value: 'emotional' },
      { label: 'Combination of the above', value: 'combination' },
    ],
  },
  {
    id: 'children',
    question: 'Are there minor children involved?',
    options: [
      { label: 'Yes — I need child protection included', value: 'yes' },
      { label: 'No — this is for myself only', value: 'no' },
    ],
  },
  {
    id: 'urgency',
    question: 'How urgent is your situation?',
    options: [
      { label: 'Immediate — I need this as fast as possible', value: 'immediate' },
      { label: 'Urgent — within the next 24–48 hours', value: 'urgent' },
      { label: 'Soon — within the next few days', value: 'soon' },
    ],
  },
];

const RestrainingOrderConfirmationPage = () => {
  const [stage, setStage] = useState<IntakeStage>('confirmation');
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);

  const handleSelectOption = (value: string) => {
    setSelected(value);
    setTimeout(() => {
      const questionId = intakeQuestions[currentQ].id;
      const newAnswers = { ...answers, [questionId]: value };
      setAnswers(newAnswers);
      setSelected(null);

      if (currentQ < intakeQuestions.length - 1) {
        setCurrentQ(currentQ + 1);
      } else {
        setStage('done');
      }
    }, 320);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafcff]">
      <Navbar />

      <main className="flex-1 pt-[88px]">
        {/* Top strip */}
        <div className="w-full bg-[#00cfff]/10 border-b border-[#00cfff]/20 px-6 py-3 flex items-center justify-center gap-2">
          <i className="ri-shield-check-line text-[#00cfff] text-sm"></i>
          <p className="text-xs text-gray-600 font-medium">
            Your information is secure and used only to prepare your documents.
          </p>
        </div>

        <div className="max-w-2xl mx-auto px-6 py-12 md:py-20">

          {/* ── CONFIRMATION SCREEN ── */}
          {stage === 'confirmation' && (
            <div className="flex flex-col items-center text-center gap-6 animate-fadeIn">
              <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center">
                <i className="ri-shield-check-line text-3xl text-emerald-500"></i>
              </div>
              <div>
                <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">Purchase Confirmed</p>
                <h1 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
                  You're Protected — Let's Get This Prepared
                </h1>
                <p className="text-sm text-gray-500 leading-relaxed max-w-md mx-auto">
                  We'll guide you through a few quick questions so we can prepare your restraining order documents correctly.
                </p>
              </div>

              <div className="w-full bg-white rounded-2xl border border-gray-100 p-7 flex flex-col gap-4 text-left">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#00cfff]/10 flex-shrink-0">
                    <i className="ri-time-line text-[#00cfff] text-lg"></i>
                  </div>
                  <div>
                    <p className="text-sm font-black text-gray-900">Takes about 2–3 minutes</p>
                    <p className="text-xs text-gray-400">Answer a few questions so we can prepare your restraining order correctly.</p>
                  </div>
                </div>
                <div className="h-px bg-gray-100"></div>
                <div className="flex flex-col gap-2">
                  {[
                    'Your answers help us prepare the right forms',
                    'All information is kept strictly confidential',
                    'You can contact us anytime with questions',
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2 text-xs text-gray-500">
                      <i className="ri-check-line text-[#00cfff] font-black flex-shrink-0"></i>
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setStage('intro')}
                className="bg-gray-900 text-white font-black px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-sm rounded-xl"
              >
                Complete Your Intake Now &rarr;
              </button>

              <p className="text-xs text-gray-400">
                Need help? <a href="/contact-us" className="text-gray-700 font-semibold hover:underline cursor-pointer">Contact us anytime</a>
              </p>
            </div>
          )}

          {/* ── INTRO SCREEN ── */}
          {stage === 'intro' && (
            <div className="flex flex-col items-center text-center gap-6 animate-fadeIn">
              <div className="w-14 h-14 rounded-full bg-[#00cfff]/10 flex items-center justify-center">
                <i className="ri-file-list-3-line text-[#00cfff] text-2xl"></i>
              </div>
              <div>
                <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">Intake Form</p>
                <h2 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight mb-4">
                  This will take about 2–3 minutes.
                </h2>
                <p className="text-sm text-gray-500 leading-relaxed max-w-md mx-auto">
                  Answer a few questions so we can prepare your restraining order correctly. There are no wrong answers — just tell us about your situation.
                </p>
              </div>

              <div className="w-full bg-[#00cfff]/5 rounded-2xl border border-[#00cfff]/20 p-6 flex flex-col gap-3 text-left">
                <p className="text-xs font-black text-gray-700 uppercase tracking-wider">What to expect:</p>
                {[
                  `${intakeQuestions.length} short questions about your situation`,
                  'No legal jargon — plain English throughout',
                  'Your answers go directly to our preparation team',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2 text-sm text-gray-600">
                    <i className="ri-check-line text-[#00cfff] font-black flex-shrink-0"></i>
                    {item}
                  </div>
                ))}
              </div>

              <button
                onClick={() => setStage('intake')}
                className="bg-gray-900 text-white font-black px-10 py-4 whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-sm rounded-xl"
              >
                Begin Intake &rarr;
              </button>
            </div>
          )}

          {/* ── INTAKE QUESTIONS ── */}
          {stage === 'intake' && (
            <div className="animate-fadeIn">
              {/* Progress */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-400">
                    Question {currentQ + 1} of {intakeQuestions.length}
                  </span>
                  <span className="text-xs font-semibold text-gray-400">
                    {Math.round(((currentQ + 1) / intakeQuestions.length) * 100)}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#00cfff] rounded-full transition-all duration-500"
                    style={{ width: `${((currentQ + 1) / intakeQuestions.length) * 100}%` }}
                  ></div>
                </div>
              </div>

              <div className="flex flex-col gap-6">
                <div>
                  <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">
                    Intake Question {currentQ + 1}
                  </p>
                  <h2 className="text-xl md:text-2xl font-black text-gray-900 leading-tight">
                    {intakeQuestions[currentQ].question}
                  </h2>
                </div>

                <div className="flex flex-col gap-3">
                  {intakeQuestions[currentQ].options.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => handleSelectOption(opt.value)}
                      className={`w-full text-left px-5 py-4 rounded-xl border-2 cursor-pointer transition-all text-sm font-semibold ${
                        selected === opt.value
                          ? 'border-gray-900 bg-gray-900 text-white'
                          : 'border-gray-100 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {currentQ > 0 && (
                  <button
                    onClick={() => setCurrentQ(currentQ - 1)}
                    className="text-xs text-gray-400 hover:text-gray-700 cursor-pointer transition-colors flex items-center gap-1 self-start"
                  >
                    <i className="ri-arrow-left-line"></i> Back
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ── DONE SCREEN ── */}
          {stage === 'done' && (
            <div className="flex flex-col items-center text-center gap-6 animate-fadeIn">
              <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center">
                <i className="ri-check-double-line text-3xl text-emerald-500"></i>
              </div>
              <div>
                <p className="text-xs font-semibold tracking-widest text-emerald-500 uppercase mb-3">Intake Complete</p>
                <h2 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
                  We've Got Everything We Need
                </h2>
                <p className="text-sm text-gray-500 leading-relaxed max-w-md mx-auto">
                  Our team will begin preparing your restraining order documents right away. You'll receive them based on your selected package turnaround time.
                </p>
              </div>

              <div className="w-full bg-white rounded-2xl border border-gray-100 p-7 flex flex-col gap-4 text-left">
                <p className="text-sm font-black text-gray-900">What happens next:</p>
                {[
                  'Our specialists review your intake answers',
                  'We prepare your California court forms correctly',
                  'You receive your documents with filing instructions',
                  'We\'re available if you have any questions along the way',
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 text-sm text-gray-600">
                    <div className="w-6 h-6 flex items-center justify-center rounded-full bg-[#00cfff]/10 flex-shrink-0 mt-0.5">
                      <span className="text-xs font-black text-[#00cfff]">{i + 1}</span>
                    </div>
                    {item}
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href="/contact-us"
                  className="bg-gray-900 text-white font-black px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-sm rounded-xl"
                >
                  Contact Us With Questions
                </a>
                <a
                  href="/"
                  className="bg-gray-100 text-gray-700 font-bold px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-gray-200 transition-colors text-sm rounded-xl"
                >
                  Return to Home
                </a>
              </div>

              <p className="text-xs text-gray-400 mt-2">
                Licensed &amp; Bonded · LDA #2018007072 · All of California
              </p>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default RestrainingOrderConfirmationPage;
