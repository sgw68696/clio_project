import { useState, useEffect } from 'react';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import ROIntroScreen from './components/ROIntroScreen';
import ROProgressBar from './components/ROProgressBar';
import ROQuestionStep from './components/ROQuestionStep';
import ROResultDocuments from './components/ROResultDocuments';
import ROResultPricing from './components/ROResultPricing';
import { RO_QUESTIONS, RO_DOCUMENTS, RO_PRICING } from './data';
import type { DocumentItem, QuizAnswer } from './types';

type Stage = 'intro' | 'questions' | 'result';

const getRecommendedDocs = (answers: QuizAnswer[]): DocumentItem[] => {
  const situationType = answers.find((a) => a.questionId === 'situation_type')?.value;
  const urgency = answers.find((a) => a.questionId === 'urgency')?.value;

  return RO_DOCUMENTS.map((doc) => {
    let selected = doc.alwaysRequired;
    if (!selected) {
      if (doc.id === 'dv140') selected = situationType === 'domestic_violence';
      if (doc.id === 'dv145') selected = situationType === 'domestic_violence' && urgency === 'immediate';
      if (doc.id === 'dv120') selected = true;
    }
    return { ...doc, selected };
  });
};

const getSituationLabel = (answers: QuizAnswer[]): string => {
  const situationType = answers.find((a) => a.questionId === 'situation_type')?.value;
  const urgency = answers.find((a) => a.questionId === 'urgency')?.value;

  if (urgency === 'immediate') return 'an immediate safety situation';
  if (situationType === 'domestic_violence') return 'domestic violence';
  if (situationType === 'harassment') return 'harassment or stalking';
  if (situationType === 'workplace_violence') return 'workplace violence';
  if (situationType === 'elder_abuse') return 'elder abuse';
  return 'a situation requiring legal protection';
};

const getRecommendedPlan = (answers: QuizAnswer[]): string => {
  const urgency = answers.find((a) => a.questionId === 'urgency')?.value;
  const support = answers.find((a) => a.questionId === 'support_needed')?.value;
  const complexity = answers.find((a) => a.questionId === 'complexity')?.value;

  if (urgency === 'immediate' || support === 'full_support' || complexity === 'ongoing') {
    return 'Genie VIP';
  }
  if (urgency === 'soon' || support === 'help_reviewing' || complexity === 'multiple') {
    return 'Genie Take This Off My Hands';
  }
  return "Genie, Let's Get Started";
};

const ROQuizPage = () => {
  const [stage, setStage] = useState<Stage>('intro');
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stage, currentQ]);

  const handleStart = () => {
    setStage('questions');
    setCurrentQ(0);
    setAnswers([]);
  };

  const handleSelect = (value: string) => {
    const questionId = RO_QUESTIONS[currentQ].id;
    const newAnswers = [
      ...answers.filter((a) => a.questionId !== questionId),
      { questionId, value },
    ];
    setAnswers(newAnswers);

    setTimeout(() => {
      if (currentQ < RO_QUESTIONS.length - 1) {
        setCurrentQ(currentQ + 1);
      } else {
        setDocuments(getRecommendedDocs(newAnswers));
        setStage('result');
      }
    }, 320);
  };

  const handleBack = () => {
    if (currentQ === 0) {
      setStage('intro');
    } else {
      setCurrentQ(currentQ - 1);
    }
  };

  const handleToggleDoc = (id: string) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === id && !d.alwaysRequired ? { ...d, selected: !d.selected } : d))
    );
  };

  const handleRestart = () => {
    setStage('intro');
    setCurrentQ(0);
    setAnswers([]);
    setDocuments([]);
  };

  const currentAnswer =
    stage === 'questions'
      ? answers.find((a) => a.questionId === RO_QUESTIONS[currentQ].id)?.value ?? null
      : null;

  const urgency = answers.find((a) => a.questionId === 'urgency')?.value;
  const isUrgent = urgency === 'immediate' || urgency === 'soon';
  const recommendedPlanName = getRecommendedPlan(answers);

  return (
    <div className="min-h-screen flex flex-col bg-[#fafcff]">
      <Navbar />

      <main className="flex-1 pt-[88px]">
        {/* Top strip */}
        <div className="w-full bg-[#00cfff]/10 border-b border-[#00cfff]/20 px-6 py-3 flex items-center justify-center gap-2">
          <i className="ri-shield-check-line text-[#00cfff] text-sm"></i>
          <p className="text-xs text-gray-600 font-medium">
            This tool helps identify documents only. We do not provide legal advice.
          </p>
        </div>

        <div className="max-w-2xl mx-auto px-6 py-10 md:py-16">

          {/* Progress bar */}
          {stage === 'questions' && (
            <div className="mb-10">
              <ROProgressBar
                current={currentQ + 1}
                total={RO_QUESTIONS.length}
                stepLabel={`Question ${currentQ + 1} of ${RO_QUESTIONS.length}`}
              />
            </div>
          )}

          {/* Intro */}
          {stage === 'intro' && <ROIntroScreen onStart={handleStart} />}

          {/* Questions */}
          {stage === 'questions' && (
            <ROQuestionStep
              question={RO_QUESTIONS[currentQ].question}
              hint={RO_QUESTIONS[currentQ].hint}
              options={RO_QUESTIONS[currentQ].options}
              selected={currentAnswer}
              onSelect={handleSelect}
              onBack={handleBack}
              stepIndex={currentQ + 1}
              totalSteps={RO_QUESTIONS.length}
            />
          )}

          {/* Result */}
          {stage === 'result' && (
            <div className="animate-fadeIn">

              {/* ── 1. SUMMARY SECTION ── */}
              <div className="text-center mb-8">
                <div className="w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-5">
                  <i className="ri-check-double-line text-2xl text-emerald-500"></i>
                </div>
                <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">
                  Your Results
                </p>
                <h2 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight mb-4">
                  Here's What You Need to Get Protected
                </h2>
                <p className="text-sm text-gray-500 leading-relaxed max-w-md mx-auto">
                  Based on your answers, you may need to file a restraining order to protect yourself from{' '}
                  <strong className="text-gray-700">{getSituationLabel(answers)}</strong>. Acting quickly is important to avoid delays or mistakes that could impact your case.
                </p>
              </div>

              {/* Answer summary pills */}
              <div className="flex flex-wrap gap-2 mb-8 justify-center">
                {answers.map((a) => {
                  const q = RO_QUESTIONS.find((q) => q.id === a.questionId);
                  const opt = q?.options.find((o) => o.value === a.value);
                  return (
                    <span
                      key={a.questionId}
                      className="text-xs bg-white border border-gray-100 text-gray-600 px-3 py-1.5 rounded-full flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <i className={`${opt?.icon ?? 'ri-checkbox-circle-line'} text-[#00cfff]`}></i>
                      {opt?.label ?? a.value}
                    </span>
                  );
                })}
                <button
                  onClick={handleRestart}
                  className="text-xs text-gray-400 hover:text-gray-700 px-3 py-1.5 rounded-full border border-dashed border-gray-200 cursor-pointer transition-colors whitespace-nowrap flex items-center gap-1"
                >
                  <i className="ri-refresh-line"></i>
                  Start over
                </button>
              </div>

              {/* ── 2. URGENCY SECTION ── */}
              <div className={`mb-10 rounded-2xl px-6 py-5 flex items-start gap-4 border-2 ${
                isUrgent
                  ? 'bg-red-50 border-red-200'
                  : 'bg-amber-50 border-amber-200'
              }`}>
                <div className={`w-10 h-10 flex items-center justify-center rounded-full flex-shrink-0 ${
                  isUrgent ? 'bg-red-100' : 'bg-amber-100'
                }`}>
                  <i className={`ri-alarm-warning-line text-xl ${isUrgent ? 'text-red-500' : 'text-amber-500'}`}></i>
                </div>
                <div>
                  <p className={`text-sm font-black mb-1 ${isUrgent ? 'text-red-700' : 'text-amber-700'}`}>
                    Why Acting Quickly Matters
                  </p>
                  <p className={`text-xs leading-relaxed ${isUrgent ? 'text-red-600' : 'text-amber-600'}`}>
                    Delays or incorrect paperwork can slow down your protection. Many people make mistakes when filing alone — which can lead to rejection or delays. Getting your documents prepared correctly the first time is critical.
                  </p>
                </div>
              </div>

              {/* ── 3. DOCUMENT CHECKLIST ── */}
              <div className="mb-10">
                <div className="flex flex-col gap-2 mb-5">
                  <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase">
                    Your Document Checklist
                  </p>
                  <h3 className="text-xl font-black text-gray-900">
                    California Court Forms for Your Case
                  </h3>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    These are the forms typically required for your situation. You can toggle optional documents on or off.
                  </p>
                </div>
                <ROResultDocuments documents={documents} onToggle={handleToggleDoc} />
              </div>

              {/* ── 4. PRICING + RECOMMENDATION ── */}
              <ROResultPricing
                plans={RO_PRICING}
                answers={answers}
                documents={documents}
                recommendedPlanName={recommendedPlanName}
              />

              {/* Compliance note */}
              <div className="mt-10 p-5 bg-gray-50 rounded-xl border border-gray-100 flex items-start gap-3">
                <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                  <i className="ri-information-line text-lg text-gray-400"></i>
                </div>
                <p className="text-xs text-gray-500 leading-relaxed">
                  <strong className="text-gray-700">Important:</strong> We prepare your documents based on the information you provide. We are not a law firm and do not provide legal advice or represent you in court. The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072) in California. Most customers use this service to complete their filings quickly and correctly.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ROQuizPage;
