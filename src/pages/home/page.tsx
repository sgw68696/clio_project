import Navbar from '@/components/feature/Navbar';
import GrandOpeningBanner from '@/pages/home/components/GrandOpeningBanner';
import NewsletterPopup from '@/components/feature/NewsletterPopup';
import HeroSection from '@/pages/home/components/HeroSection';
import ServicesCardsSection from '@/pages/home/components/ServicesCardsSection';
import OtherServicesSection from '@/pages/home/components/OtherServicesSection';
import EmotionalSection from '@/pages/home/components/EmotionalSection';
import ProcessSection from '@/pages/home/components/ProcessSection';
import PricingSection from '@/pages/home/components/PricingSection';
import TestimonialsSection from '@/pages/home/components/TestimonialsSection';
import HomeFaqSection from '@/pages/home/components/HomeFaqSection';
import FinalCtaSection from '@/pages/home/components/FinalCtaSection';
import ComplianceSection from '@/pages/home/components/ComplianceSection';
import Footer from '@/components/feature/Footer';

const HomePage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <GrandOpeningBanner />
      <NewsletterPopup />
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <ServicesCardsSection />
        <OtherServicesSection />
        <EmotionalSection />
        <ProcessSection />
        <PricingSection />
        <TestimonialsSection />
        <HomeFaqSection />
        <FinalCtaSection />
        <ComplianceSection />
      </main>
      <Footer />
    </div>
  );
};

export default HomePage;
