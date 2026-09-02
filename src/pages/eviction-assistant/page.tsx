import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import EvictionHeroSection from '@/pages/eviction-assistant/components/EvictionHeroSection';
import EvictionProblemSection from '@/pages/eviction-assistant/components/EvictionProblemSection';
import EvictionHowItWorksSection from '@/pages/eviction-assistant/components/EvictionHowItWorksSection';
import EvictionPricingSection from '@/pages/eviction-assistant/components/EvictionPricingSection';
import EvictionFinalCtaSection from '@/pages/eviction-assistant/components/EvictionFinalCtaSection';
import EvictionComplianceSection from '@/pages/eviction-assistant/components/EvictionComplianceSection';

const EvictionAssistantPage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <EvictionHeroSection />
        <EvictionProblemSection />
        <EvictionHowItWorksSection />
        <EvictionPricingSection />
        <EvictionFinalCtaSection />
        <EvictionComplianceSection />
      </main>
      <Footer />
    </div>
  );
};

export default EvictionAssistantPage;
