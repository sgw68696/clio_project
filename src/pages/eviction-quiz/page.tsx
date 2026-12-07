import { useState, useEffect } from 'react';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import EvictionIntroScreen from './components/EvictionIntroScreen';
import EvictionProgressBar from './components/EvictionProgressBar';
import EvictionQuestionStep from './components/EvictionQuestionStep';
import EvictionResultDocuments from './components/EvictionResultDocuments';
import EvictionResultPricing from './components/EvictionResultPricing';
import {
  LANDLORD_QUESTIONS,
  TENANT_QUESTIONS,
  LANDLORD_DOCUMENTS,
  TENANT_DOCUMENTS,
  LANDLORD_PRICING,
  TENANT_PRICING,
} from './data';
import type { DocumentItem, QuizAnswer, UserRole } from './types';

type Stage = 'intro' | 'questions' | 'result';

const getRecommendedLandlordDocs = (answers: QuizAnswer[]): DocumentItem[] => {
  const reason = answers.find((a) => a.questionId === 'reason')?.value;
  const noticeServed = answers.find((a) => a.questionId === 'notice_served')?.value;

  return LANDLORD_DOCUMENTS.map((doc) => {
    let selected = doc.alwaysRequired;
    if (!selected) {
      if (doc.id === 'notice_3day') selected = reason === 'nonpayment' || noticeServed === 'no_need_help';
      if (doc.id === 'ud105') selected = true;
      if (doc.id === 'writ_possession') selected = true;
    }
    return { ...doc, selected };
  });
};

const getRecommendedTenantDocs = (answers: QuizAnswer[]): DocumentItem[] => {
  const situation = answers.find((a) => a.questionId === 'situation')?.value;
  const noticeType = answers.find((a) => a.questionId === 'notice_type')?.value;
  const defense = answers.find((a) => a.questionId === 'defense')?.value;

  return TENANT_DOCUMENTS.map((doc) => {
    let selected = doc.alwaysRequired;
    if (!selected) {
      if (doc.id === 'mc025') selected = defense === 'yes_defense';
      if (doc.id === 'ud106') selected = situation === 'received_ud';
      if (doc.id === 'request_jury') selected = situation === 'received_ud';
      if (doc.id === 'habitability_notice') selected = defense === 'yes_defense';
      if (doc.id === 'pay_or_quit_response') selected = noticeType === '3day_pay';
      if (doc.id === 'request_postponement') selected = defense === 'need_time';
    }
    return { ...doc, selected };
  });
};

const EvictionQuizPage = () => {
  const [stage, setStage] = useState<Stage>('intro');
  const [role, setRole] = useState<UserRole | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);

  const questions = role === 'landlord' ? LANDLORD_QUESTIONS : TENANT_QUESTIONS;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stage, currentQ]);

  const handleStart = (selectedRole: UserRole) => {
    setRole(selectedRole);
    setStage('questions');
    setCurrentQ(0);
    setAnswers([]);
  };

  const handleSelect = (value: string) => {
    const questionId = questions[currentQ].id;
    const newAnswers = [
      ...answers.filter((a) => a.questionId !== questionId),
      { questionId, value },
    ];
    setAnswers(newAnswers);

    setTimeout(() => {
      if (currentQ < questions.length - 1) {
        setCurrentQ(currentQ + 1);
      } else {
        const docs =
          role === 'landlord'
            ? getRecommendedLandlordDocs(newAnswers)
            : getRecommendedTenantDocs(newAnswers);
        setDocuments(docs);
        setStage('result');
      }
    }, 320);
  };

  const handleBack = () => {
    if (currentQ === 0) {
      setStage('intro');
      setRole(null);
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
    setRole(null);
    setCurrentQ(0);
    setAnswers([]);
  };

  const currentAnswer =
    stage === 'questions'
      ? answers.find((a) => a.questionId === questions[currentQ].id)?.value ?? null
      : null;

  const progressCurrent = stage === 'questions' ? currentQ + 1 : questions.length;
  const progressTotal = questions.length;

  const pricingPlans = role === 'landlord' ? LANDLORD_PRICING : TENANT_PRICING;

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
            stage === 'result' && role ? '' : 'pb-10 md:pb-16'
          }`}
        >

          {/* Progress bar — shown during questions */}
          {stage === 'questions' && (
            <div className="mb-10">
              <EvictionProgressBar
                current={progressCurrent}
                total={progressTotal}
                stepLabel={`Question ${progressCurrent} of ${progressTotal}`}
              />
            </div>
          )}

          {/* Role badge — shown during questions and result */}
          {stage !== 'intro' && role && (
            <div className="flex items-center gap-2 mb-6">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#00cfff]/10 text-[#00cfff] px-3 py-1.5 rounded-full">
                <i className={role === 'landlord' ? 'ri-building-4-line' : 'ri-home-heart-line'}></i>
                {role === 'landlord' ? 'Landlord Path' : 'Tenant Path'}
              </span>
              {stage === 'result' && (
                <button
                  onClick={handleRestart}
                  className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer transition-colors whitespace-nowrap"
                >
                  Switch role
                </button>
              )}
            </div>
          )}

          {/* Intro */}
          {stage === 'intro' && <EvictionIntroScreen onStart={handleStart} />}

          {/* Questions */}
          {stage === 'questions' && (
            <EvictionQuestionStep
              question={questions[currentQ].question}
              hint={questions[currentQ].hint}
              options={questions[currentQ].options}
              selected={currentAnswer}
              onSelect={handleSelect}
              onBack={handleBack}
              stepIndex={currentQ + 1}
              totalSteps={questions.length}
            />
          )}

          {/* Result */}
          {stage === 'result' && role && (
            <div className="animate-fadeIn">
              {/* Result header */}
              <div className="text-center mb-10">
                <div className="w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-5">
                  <i className="ri-check-double-line text-2xl text-emerald-500"></i>
                </div>
                <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">Your Results</p>
                <h2 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight mb-3">
                  {role === 'landlord'
                    ? 'Here\'s how to move forward with your eviction'
                    : 'Here\'s how to respond and protect your rights'}
                </h2>
                <p className="text-sm text-gray-500 leading-relaxed max-w-md mx-auto">
                  {role === 'landlord'
                    ? 'Based on your answers, here are the California court documents typically needed for your eviction case. Review and adjust as needed.'
                    : 'Based on your answers, here are the California court documents that may apply to your situation. Review and adjust as needed.'}
                </p>
              </div>

              {/* Answer summary pills */}
              <div className="flex flex-wrap gap-2 mb-8 justify-center">
                {answers.map((a) => {
                  const q = questions.find((q) => q.id === a.questionId);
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
              <EvictionResultDocuments
                documents={documents}
                onToggle={handleToggleDoc}
                role={role}
              />

            </div>
          )}
        </div>

        {/* Pricing — rendered in a wider container so the cards aren't congested */}
        {stage === 'result' && role && (
          <div className="max-w-5xl mx-auto px-6 pb-10 md:pb-16 animate-fadeIn">
            <EvictionResultPricing
              plans={pricingPlans}
              role={role}
              answers={answers}
              documents={documents}
            />
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default EvictionQuizPage;
