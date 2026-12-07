import { useState, useEffect, useCallback } from 'react';
import ROProgressBar from './ROProgressBar';
import ROQuestionStep from './ROQuestionStep';
import ROResultDocuments from './ROResultDocuments';
import ROResultPricing from './ROResultPricing';
import { RO_QUESTIONS, RO_DOCUMENTS, RO_PRICING } from '../data';
import type { DocumentItem, QuizAnswer } from '../types';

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

const getRecommendedPlan = (answers: QuizAnswer[]) => {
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

interface ROQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ROQuizModal = ({ isOpen, onClose }: ROQuizModalProps) => {
  const [stage, setStage] = useState<Stage>('intro');
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);

  const handleClose = useCallback(() => {
    onClose();
    // Reset after animation
    setTimeout(() => {
      setStage('intro');
      setCurrentQ(0);
      setAnswers([]);
      setDocuments([]);
    }, 300);
  }, [onClose]);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Escape key to close
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, handleClose]);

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal panel */}
      <div className="relative z-10 flex flex-col h-full bg-[#fafcff] overflow-hidden">
        {/* Header bar */}
        <div className="flex-shrink-0 w-full bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 flex items-center justify-center rounded-full bg-[#00cfff]/10">
              <i className="ri-shield-check-line text-[#00cfff] text-base"></i>
            </div>
            <div>
              <p className="text-sm font-black text-gray-900">Restraining Order Assessment</p>
              <p className="text-xs text-gray-400">Free · 2 minutes · Confidential</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-gray-600 text-lg"></i>
          </button>
        </div>

        {/* Disclaimer strip */}
        <div className="flex-shrink-0 w-full bg-[#00cfff]/10 border-b border-[#00cfff]/20 px-6 py-2.5 flex items-center justify-center gap-2">
          <i className="ri-information-line text-[#00cfff] text-xs"></i>
          <p className="text-xs text-gray-600">
            This tool helps identify documents only. We do not provide legal advice.
          </p>
        </div>

        {/* Progress bar */}
        {stage === 'questions' && (
          <div className="flex-shrink-0 px-6 pt-5 pb-0 max-w-2xl mx-auto w-full">
            <ROProgressBar
              current={currentQ + 1}
              total={RO_QUESTIONS.length}
              stepLabel={`Question ${currentQ + 1} of ${RO_QUESTIONS.length}`}
            />
          </div>
        )}

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          <div className={`${stage === 'result' ? 'max-w-4xl' : 'max-w-2xl'} mx-auto px-6 py-8 md:py-12`}>

            {/* ── INTRO ── */}
            {stage === 'intro' && (
              <div className="flex flex-col items-center text-center gap-8">
                <div className="w-16 h-16 rounded-full bg-[#00cfff]/10 flex items-center justify-center">
                  <i className="ri-shield-check-line text-[#00cfff] text-3xl"></i>
                </div>
                <div>
                  <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">
                    Free Document Assessment
                  </p>
                  <h2 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-4">
                    Find Out Exactly What You Need to Get Protected
                  </h2>
                  <p className="text-sm text-gray-500 leading-relaxed max-w-md mx-auto">
                    Answer 5 quick questions about your situation. We'll identify the exact California court documents you need and recommend the right package for you.
                  </p>
                </div>

                <div className="w-full bg-white rounded-2xl border border-gray-100 p-6 flex flex-col gap-4 text-left max-w-md">
                  {[
                    { icon: 'ri-time-line', label: 'Takes about 2 minutes', sub: '5 simple questions — no legal jargon' },
                    { icon: 'ri-shield-check-line', label: 'Completely confidential', sub: 'Your answers are never shared' },
                    { icon: 'ri-file-list-3-line', label: 'Personalized document list', sub: 'Based on your specific situation' },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#00cfff]/10 flex-shrink-0">
                        <i className={`${item.icon} text-[#00cfff] text-lg`}></i>
                      </div>
                      <div>
                        <p className="text-sm font-black text-gray-900">{item.label}</p>
                        <p className="text-xs text-gray-400">{item.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleStart}
                  className="bg-gray-900 text-white font-black px-12 py-4 rounded-xl whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors text-sm"
                >
                  Start My Assessment &rarr;
                </button>

                <p className="text-xs text-gray-400">
                  We do not provide legal advice. We prepare documents based on your answers.
                </p>
              </div>
            )}

            {/* ── QUESTIONS ── */}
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

            {/* ── RESULT ── */}
            {stage === 'result' && (
              <div>
                {/* 1. Summary */}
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

                {/* Answer summary chips */}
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

                {/* 2. Urgency */}
                <div className={`mb-10 rounded-2xl px-6 py-5 flex items-start gap-4 border-2 ${
                  isUrgent ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'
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

                {/* 3. Document checklist */}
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

                {/* 4. Pricing + recommendation */}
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
        </div>
      </div>
    </div>
  );
};

export default ROQuizModal;
