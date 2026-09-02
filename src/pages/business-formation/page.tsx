import { useRef, useCallback, useState } from 'react';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import EntityQuiz from '@/pages/business-formation/components/EntityQuiz';
import BFHeroSection from '@/pages/business-formation/components/BFHeroSection';
import BFProblemSection from '@/pages/business-formation/components/BFProblemSection';
import BFQuizPromoSection from '@/pages/business-formation/components/BFQuizPromoSection';
import BFTestimonialsSection from '@/pages/business-formation/components/BFTestimonialsSection';
import BFHowItWorksSection from '@/pages/business-formation/components/BFHowItWorksSection';
import BFPackagesSection from '@/pages/business-formation/components/BFPackagesSection';
import BFPriceAnchorSection from '@/pages/business-formation/components/BFPriceAnchorSection';
import BFFinalCtaSection from '@/pages/business-formation/components/BFFinalCtaSection';
import BFGuidedQuizModal from '@/pages/business-formation/components/BFGuidedQuizModal';

type TierKey = 'foundation' | 'fullbuild' | 'empire' | null;

const BusinessFormationPage = () => {
  const quizSectionRef = useRef<HTMLDivElement>(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState<TierKey>(null);

  const openQuiz = useCallback(() => setQuizOpen(true), []);
  const closeQuiz = useCallback(() => setQuizOpen(false), []);

  const handleSelectEntity = useCallback((entity: 'llc' | 'scorp' | 'soleprop') => {
    // Map entity type to package tier
    const tierMap: Record<string, TierKey> = {
      llc: 'fullbuild',
      scorp: 'empire',
      soleprop: 'foundation',
    };
    setSelectedTier(tierMap[entity] ?? 'fullbuild');
    setTimeout(() => {
      const el = document.getElementById('packages');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* Guided Quiz Modal */}
      <BFGuidedQuizModal isOpen={quizOpen} onClose={closeQuiz} />

      {/* 1. HERO — above the fold, full-bleed */}
      <BFHeroSection onStartQuiz={openQuiz} />

      {/* 2. TRUST + PROBLEM */}
      <BFProblemSection />

      {/* 3. QUIZ PROMO — most important section, visually dominant */}
      <BFQuizPromoSection onStartQuiz={openQuiz} quizRef={quizSectionRef} />

      {/* QUIZ WIDGET — embedded directly below the promo */}
      <div className="w-full bg-black" ref={quizSectionRef}>
        <EntityQuiz onSelectEntity={handleSelectEntity} />
      </div>

      {/* 4. SOCIAL PROOF */}
      <BFTestimonialsSection />

      {/* 5. HOW IT WORKS */}
      <BFHowItWorksSection onStartQuiz={openQuiz} />

      {/* 6. PACKAGES — lower on page, after trust is built */}
      <BFPackagesSection onStartQuiz={openQuiz} selectedTier={selectedTier} />

      {/* 7. PRICE ANCHOR */}
      <BFPriceAnchorSection onStartQuiz={openQuiz} />

      {/* 8. FINAL CTA */}
      <BFFinalCtaSection onStartQuiz={openQuiz} />

      <Footer />
    </div>
  );
};

export default BusinessFormationPage;
