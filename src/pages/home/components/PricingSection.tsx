import { useNavigate } from 'react-router-dom';
import PackagePricingSection from '@/components/feature/family-law/PackagePricingSection';
import { PACKAGES } from '@/components/feature/family-law/packages';
import type { FamilyLawPackage } from '@/components/feature/family-law/types';

const PricingSection = () => {
  const navigate = useNavigate();

  /**
   * Sends the customer into the guided service journey with their package
   * already chosen, so their documents, agreement and checkout happen in order.
   */
  const handleSelect = (pkg: FamilyLawPackage) => {
    try {
      sessionStorage.setItem('ldg-divorce-package', JSON.stringify(pkg.id));
    } catch {
      // Storage unavailable — the customer can still choose again on the page.
    }
    navigate('/divorces#packages');
  };

  return (
    <div id="pricing-section" className="scroll-mt-24">
      <PackagePricingSection
        packages={PACKAGES}
        onSelect={handleSelect}
        ctaLabel="Start with this package"
        selectedLabel="Chosen"
        subtitle="Every package includes complete document preparation and filing assistance. The difference is how much personal support and priority you receive."
      />
    </div>
  );
};

export default PricingSection;