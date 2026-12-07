import { useState, useEffect } from 'react';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import ProgressBar from './components/ProgressBar';
import IntroScreen from './components/IntroScreen';
import QuestionStep from './components/QuestionStep';
import ResultDocuments from './components/ResultDocuments';
import ResultPricing from './components/ResultPricing';
import ShopifyProductGrid from './components/ShopifyProductGrid';
import MediationSuggestion from './components/MediationSuggestion';
import SituationSummary from './components/SituationSummary';
import { QUESTIONS, ALL_DOCUMENTS, PRICING_PLANS } from './data';
import type { DocumentItem, QuizAnswer } from './types';

type Stage = 'intro' | 'questions' | 'result';

// Detect if the user's answers suggest a cooperative / low-conflict situation
// that could benefit from mediation
const isMediationCandidate = (answers: QuizAnswer[]): boolean => {
  const contested = answers.find((a) => a.questionId === 'contested')?.value;
  const assets = answers.find((a) => a.questionId === 'assets')?.value;

  // Cooperative signals: fully agreed OR mostly agreed
  const cooperativeContest = contested === 'yes' || contested === 'mostly';

  // Low-asset complexity: minimal or no shared assets
  const lowAssets = assets === 'minimal' || assets === 'no';

  // Show mediation suggestion when cooperative AND (low assets OR fully agreed)
  return cooperativeContest && (lowAssets || contested === 'yes');
};

const getRecommendedDocs = (answers: QuizAnswer[]): DocumentItem[] => {
  const hasChildren = answers.find((a) => a.questionId === 'children')?.value === 'yes';
  const hasAssets =
    answers.find((a) => a.questionId === 'assets')?.value === 'yes_property' ||
    answers.find((a) => a.questionId === 'assets')?.value === 'yes_other';

  return ALL_DOCUMENTS.map((doc) => {
    let selected = doc.alwaysRequired;
    if (!selected) {
      if (doc.id === 'fl120') selected = true;
      if (doc.id === 'fl142') selected = hasAssets;
      if (doc.id === 'fl150') selected = hasAssets;
      if (doc.id === 'fl341') selected = hasChildren;
      if (doc.id === 'fl342') selected = hasChildren;
    }
    return { ...doc, selected };
  });
};

const DivorceAssistantPage = () => {
  const [stage, setStage] = useState<Stage>('intro');
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>(ALL_DOCUMENTS);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stage, currentQ]);

  const handleStart = () => {
    setStage('questions');
    setCurrentQ(0);
    setAnswers([]);
  };

  const handleSelect = (value: string) => {
    const questionId = QUESTIONS[currentQ].id;
    const newAnswers = [
      ...answers.filter((a) => a.questionId !== questionId),
      { questionId, value },
    ];
    setAnswers(newAnswers);

    // Auto-advance after short delay
    setTimeout(() => {
      if (currentQ < QUESTIONS.length - 1) {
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
  };

  const currentAnswer =
    stage === 'questions'
      ? answers.find((a) => a.questionId === QUESTIONS[currentQ].id)?.value ?? null
      : null;

  // Progress: questions stage = 1-based step out of total
  const progressCurrent = stage === 'questions' ? currentQ + 1 : QUESTIONS.length;
  const progressTotal = QUESTIONS.length;

  return (
    <div className="min-h-screen flex flex-col bg-[#fafcff]">
      <Navbar />

      <main className="flex-1 pt-[88px]">
        {/* Top strip */}
        <div className="w-full bg-[#00cfff]/10 border-b border-[#00cfff]/20 px-6 py-3 flex items-center justify-center gap-2">
          <i className="ri-shield-check-line text-[#00cfff] text-sm"></i>
          <p className="text-xs text-gray-600 font-medium">
            This tool helps you identify documents only. We do not provide legal advice.
          </p>
        </div>

        <div
          className={`max-w-2xl mx-auto px-6 pt-10 md:pt-16 ${
            stage === 'result' ? '' : 'pb-10 md:pb-16'
          }`}
        >

          {/* Progress bar — shown during questions */}
          {stage === 'questions' && (
            <div className="mb-10">
              <ProgressBar
                current={progressCurrent}
                total={progressTotal}
                stepLabel={`Question ${progressCurrent} of ${progressTotal}`}
              />
            </div>
          )}

          {/* Intro */}
          {stage === 'intro' && (
            <>
              <IntroScreen onStart={handleStart} />

              {/* How This Works — California compliance disclosure */}
              <div className="mt-10 rounded-2xl border border-[#00cfff]/20 bg-white px-8 py-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                    <i className="ri-file-list-3-line text-xl text-[#00cfff]"></i>
                  </div>
                  <h2 className="text-base font-black text-gray-900 tracking-tight">How This Works</h2>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed mb-4">
                  We help you prepare your California divorce or legal separation documents step-by-step.
                </p>
                <p className="text-sm text-gray-500 leading-relaxed">
                  The Legal Document Genie is a Registered Legal Document Assistant{' '}
                  <span className="font-semibold text-gray-700">(LDA #2018007072)</span>, not a law firm.
                  We prepare documents based on the information you provide so you can move your case
                  forward without confusion.
                </p>
              </div>
            </>
          )}

          {/* Questions */}
          {stage === 'questions' && (
            <QuestionStep
              question={QUESTIONS[currentQ].question}
              hint={QUESTIONS[currentQ].hint}
              options={QUESTIONS[currentQ].options}
              selected={currentAnswer}
              onSelect={handleSelect}
              onBack={handleBack}
              stepIndex={currentQ + 1}
              totalSteps={QUESTIONS.length}
            />
          )}

          {/* Result */}
          {stage === 'result' && (
            <div className="animate-fadeIn">
              {/* Result header */}
              <div className="text-center mb-10">
                <div className="w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-5">
                  <i className="ri-check-double-line text-2xl text-emerald-500"></i>
                </div>
                <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">Your Results</p>
                <h2 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight mb-3">
                  Here&apos;s how you can move forward
                </h2>
                <p className="text-sm text-gray-500 leading-relaxed max-w-md mx-auto">
                  Based on your answers, here are the California court documents typically needed for your situation. Review and adjust as needed.
                </p>
              </div>

              {/* Situation summary — human-readable interpretation of answers */}
              <SituationSummary answers={answers} />

              {/* Answer summary pills */}
              <div className="flex flex-wrap gap-2 mb-8 justify-center">
                {answers.map((a) => {
                  const q = QUESTIONS.find((q) => q.id === a.questionId);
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

              {/* Documents */}
              <ResultDocuments documents={documents} onToggle={handleToggleDoc} />

              {/* Mediation suggestion — shown only for cooperative/low-conflict answers */}
              <MediationSuggestion visible={isMediationCandidate(answers)} />
            </div>
          )}
        </div>

        {stage === 'result' && (
          <>
            {/* Main service packages — wider container so the 3 cards aren't congested */}
            <div className="max-w-5xl mx-auto px-6 animate-fadeIn">
              <ResultPricing plans={PRICING_PLANS} answers={answers} documents={documents} />
            </div>

            <div className="max-w-5xl mx-auto px-6 pb-10 md:pb-16 animate-fadeIn">
              {/* Product Grid — Shopify-connected document packages */}
              <ShopifyProductGrid />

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
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default DivorceAssistantPage;
