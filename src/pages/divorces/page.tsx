import { useMemo, useState } from 'react';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import DivorceHero from '@/pages/divorces/components/DivorceHero';
import DivorceEducationSection from '@/pages/divorces/components/DivorceEducationSection';
import DivorceFaqSection from '@/pages/divorces/components/DivorceFaqSection';
import PackagePricingSection from '@/components/feature/family-law/PackagePricingSection';
import JourneyStepsSection from '@/components/feature/family-law/JourneyStepsSection';
import CheckoutProgress from '@/components/feature/family-law/CheckoutProgress';
import FormLibrarySection from '@/components/feature/family-law/FormLibrarySection';
import FormsChosenPanel from '@/components/feature/family-law/FormsChosenPanel';
import CourtResourcesBlock from '@/components/feature/family-law/CourtResourcesBlock';
import FormSelectionModal from '@/components/feature/family-law/FormSelectionModal';
import ServiceIntroBand from '@/components/feature/family-law/ServiceIntroBand';
import LdaDisclosureSection from '@/components/feature/family-law/LdaDisclosureSection';
import StickyJourneyBar from '@/components/feature/family-law/StickyJourneyBar';
import { PACKAGES, FILING_FEES_STATEMENT, ADDITIONAL_FORMS_STATEMENT } from '@/components/feature/family-law/packages';
import { useFamilyLawProducts } from '@/hooks/useFamilyLawProducts';
import { usePersistedState } from '@/hooks/usePersistedState';
import { DIVORCE_FORMS, DIVORCE_STAGES } from '@/pages/divorces/data';
import type { ChosenForm, FamilyForm } from '@/components/feature/family-law/types';

const DivorcePage = () => {
  const { resolvePackage, loading, error, retry } = useFamilyLawProducts();

  const [checkedIds, setCheckedIds] = usePersistedState<string[]>('ldg-divorce-documents', []);
  const [customForms, setCustomForms] = usePersistedState<string[]>('ldg-divorce-custom-forms', []);
  const [selectedPackageId, setSelectedPackageId] = usePersistedState<string | null>(
    'ldg-divorce-package',
    null
  );
  const [statementOpen, setStatementOpen] = useState(false);

  const selectedPackage = useMemo(
    () => PACKAGES.find((pkg) => pkg.id === selectedPackageId) ?? null,
    [selectedPackageId]
  );

  // Always resolve — returns { status: 'loading' } when catalog is not yet ready.
  const resolution = selectedPackage
    ? resolvePackage(selectedPackage)
    : ({ status: 'loading' } as const);

  const chosenForms: ChosenForm[] = useMemo(() => {
    const standard = DIVORCE_FORMS.filter((form) => checkedIds.includes(form.id)).map((form) => ({
      id: form.id,
      code: form.code,
      name: form.name,
    }));

    const custom = customForms.map((value, index) => ({
      id: `custom-${index}`,
      code: 'Your form',
      name: value,
      isCustom: true,
    }));

    return [...standard, ...custom];
  }, [checkedIds, customForms]);

  const handleToggleForm = (form: FamilyForm) => {
    setCheckedIds((prev) =>
      prev.includes(form.id) ? prev.filter((id) => id !== form.id) : [...prev, form.id]
    );
  };

  const handleRemoveChosen = (id: string) => {
    if (id.startsWith('custom-')) {
      const index = Number(id.replace('custom-', ''));
      setCustomForms((prev) => prev.filter((_, i) => i !== index));
      return;
    }
    setCheckedIds((prev) => prev.filter((item) => item !== id));
  };

  const handleSelectPackage = (id: string) => {
    setSelectedPackageId(id);
    setTimeout(() => {
      const target = document.getElementById('form-library');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  const handleEditList = () => {
    setStatementOpen(false);
    setTimeout(() => {
      const target = document.getElementById('form-library');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className={`flex-1 ${selectedPackage ? 'pb-24 sm:pb-20' : ''}`}>
        <DivorceHero />

        {/* Compliance strip */}
        <div className="w-full bg-gray-900 px-6 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-center gap-2">
            <i className="ri-shield-check-line text-[#00cfff] text-sm"></i>
            <p className="text-[11px] text-white/70 font-medium text-center leading-relaxed">
              We are not attorneys. We prepare the forms you choose, at your direction, and we do not
              give legal advice or select forms for you.
            </p>
          </div>
        </div>

        <JourneyStepsSection
          serviceLabel="uncontested divorce"
          selectedPackageName={selectedPackage ? selectedPackage.name : null}
          documentCount={chosenForms.length}
          onReview={() => setStatementOpen(true)}
        />

        <ServiceIntroBand
          eyebrow="About this service"
          heading="A complete uncontested divorce, prepared at your direction"
          body="An uncontested divorce is one where you and your spouse agree on the terms and neither of you is asking a judge to decide them. We prepare the California forms you choose from start to finish, then assist with filing within your agreed scope."
          points={[
            'Complete preparation of the documents you choose',
            'Human quality review before anything is filed',
            'You approve every draft and sign what the court requires',
            'Filing assistance and status updates included',
          ]}
          note="The general stages of a California divorce are explained below, whenever you want to read them."
        />

        <PackagePricingSection
          selectedId={selectedPackageId}
          onSelect={(pkg) => handleSelectPackage(pkg.id)}
          ctaLabel="Choose this package"
          selectedLabel="Your package"
          nextStepLabel="Continue to Step 2: Select Your Documents"
          loadingNote={
            error ? 'Package checkout is briefly unavailable — please refresh before purchasing.' : undefined
          }
        />

        {/* Inclusions */}
        <section className="w-full bg-[#f7fdff] py-14 px-6 lg:px-10">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-[#00cfff]/20 p-6">
              <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#00cfff]/20 mb-4">
                <i className="ri-check-double-line text-[#009ab8]"></i>
              </div>
              <h3 className="text-sm font-black text-gray-900 mb-1.5">The same complete service</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Complete document preparation within the agreed scope, human quality control,
                applicable filing assistance and status tracking — in all three packages.
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#00cfff]/20 p-6">
              <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#00cfff]/20 mb-4">
                <i className="ri-add-circle-line text-[#009ab8]"></i>
              </div>
              <h3 className="text-sm font-black text-gray-900 mb-1.5">Additional forms from $149</h3>
              <p className="text-xs text-gray-600 leading-relaxed">{ADDITIONAL_FORMS_STATEMENT}</p>
            </div>
            <div className="bg-white rounded-xl border border-[#00cfff]/20 p-6">
              <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#00cfff]/20 mb-4">
                <i className="ri-bank-line text-[#009ab8]"></i>
              </div>
              <h3 className="text-sm font-black text-gray-900 mb-1.5">Filing fees are separate</h3>
              <p className="text-xs text-gray-600 leading-relaxed">{FILING_FEES_STATEMENT}</p>
            </div>
          </div>
        </section>

        {/* Form library */}
        <section id="form-library" className="w-full bg-white border-y border-gray-100 scroll-mt-24">
          <div className="max-w-6xl mx-auto px-6 lg:px-10 py-16">
            <CheckoutProgress active="documents" className="mb-8" />

            <div className="mb-7">
              <p className="text-xs font-black tracking-[0.2em] uppercase text-[#009ab8] mb-2">
                Step 2 of 3
              </p>
              <h2 className="text-2xl lg:text-3xl font-black text-gray-900 leading-tight">
                Select Your Documents
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed max-w-2xl mt-2">
                Check the forms you have decided to file. Your package stays with you — you never
                need to choose it again.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-start">
              <div className="min-w-0 flex flex-col gap-6">
                <CourtResourcesBlock />
                <FormLibrarySection
                title="Forms Commonly Used in a California Divorce"
                intro="These are forms that are commonly used, grouped by stage. Read the plain-language description, check the forms you have chosen, and we will prepare exactly those documents. Nothing is selected for you, and we cannot advise you about which forms apply to your situation."
                stages={DIVORCE_STAGES}
                forms={DIVORCE_FORMS}
                checkedIds={checkedIds}
                onToggle={handleToggleForm}
                customForms={customForms}
                onAddCustom={(value) =>
                  setCustomForms((prev) => (prev.includes(value) ? prev : [...prev, value]))
                }
                onRemoveCustom={(index) =>
                  setCustomForms((prev) => prev.filter((_, i) => i !== index))
                }
                />
              </div>

      <FormsChosenPanel
                chosen={chosenForms}
                onRemove={handleRemoveChosen}
                onContinue={() => setStatementOpen(true)}
                packageName={selectedPackage ? `${selectedPackage.name} — ${selectedPackage.price}` : null}
                packageNote="Choose a package above to continue."
                catalogLoading={loading}
              />
            </div>

            <div className="mt-8 flex items-start gap-2">
              <i className="ri-lock-line text-[#009ab8] text-sm mt-0.5"></i>
              <p className="text-[11px] text-gray-500 leading-relaxed max-w-3xl">
                If an independent licensed attorney has already told you which documents to file,
                give us that instruction instead and we will prepare exactly those documents. Your
                information is submitted through a secure portal.
              </p>
            </div>

            {loading && (
              <p className="mt-6 text-xs text-gray-400 flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-[#00cfff] border-t-transparent rounded-full animate-spin"></span>
                Connecting to our packages...
              </p>
            )}
          </div>
        </section>

        <DivorceEducationSection />

        {/* Compliance */}
        <section className="w-full bg-white px-6 lg:px-10 pb-16">
          <div className="max-w-6xl mx-auto rounded-2xl bg-gray-900 p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
            <div>
              <p className="text-[10px] font-black tracking-[0.2em] uppercase text-[#00cfff] mb-3">
                How We Work
              </p>
              <h2 className="text-2xl lg:text-3xl font-black text-white leading-tight">
                A document preparation service, at your direction
              </h2>
              <p className="text-sm text-white/65 leading-relaxed mt-4">
                The Legal Document Genie is a registered and bonded Legal Document Assistant
                (LDA #2025055500). We are not a law firm. Our AI assistants and human Genie
                specialists do not provide legal advice, select legal forms for you, recommend legal
                strategies, or make individualized legal determinations.
              </p>
              <p className="text-sm text-white/65 leading-relaxed mt-3">
                Everything we prepare is based on the information and instructions you give us, under
                a written agreement and the disclosures required by California law.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              {[
                'You choose every form',
                'Human quality-control review',
                'Written scope before work begins',
                'Corrections of our errors at no charge',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2.5 rounded-lg bg-white/5 px-4 py-3"
                >
                  <i className="ri-check-line text-[#00cfff] text-sm"></i>
                  <span className="text-xs font-bold text-white/80">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <DivorceFaqSection />

        {/* Final CTA */}
        <section className="w-full bg-white px-6 lg:px-10 pb-20">
          <div className="max-w-4xl mx-auto rounded-2xl bg-[#00cfff] px-8 py-12 flex flex-col items-center text-center">
            <div className="w-12 h-12 flex items-center justify-center rounded-full bg-black/10 mb-4">
              <i className="ri-sparkling-2-line text-2xl text-gray-900"></i>
            </div>
            <h2 className="text-2xl lg:text-3xl font-black text-gray-900 leading-tight max-w-xl">
              You do not have to figure out the paperwork alone.
            </h2>
            <p className="text-sm text-black/70 leading-relaxed max-w-lg mt-3">
              Choose the level of support that fits your life. The documents you choose are prepared
              either way.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <a
                href="#packages"
                className="inline-flex items-center justify-center gap-2 bg-gray-900 text-white font-black text-sm px-8 py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
              >
                Get Started With Genie
                <i className="ri-arrow-up-line"></i>
              </a>
              <a
                href="/contact-us"
                className="inline-flex items-center justify-center gap-2 bg-white/70 text-gray-900 font-black text-sm px-8 py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-white transition-colors border border-white"
              >
                Ask us a question
              </a>
            </div>
            <p className="text-[11px] text-black/50 mt-4">
              Licensed &amp; bonded · LDA #2025055500 · All of California
            </p>
          </div>
        </section>

        <LdaDisclosureSection />
      </main>

      <StickyJourneyBar
        packageLabel={
          selectedPackage ? `${selectedPackage.name} — ${selectedPackage.price}` : null
        }
        hasDocuments={chosenForms.length > 0}
        onReview={() => setStatementOpen(true)}
        catalogLoading={loading}
      />

      <Footer />

      {statementOpen && selectedPackage && (
        <FormSelectionModal
          forms={chosenForms}
          serviceName="Uncontested Divorce"
          packageName={selectedPackage.name}
          packagePrice={selectedPackage.price}
          resolution={resolution}
          onClose={() => setStatementOpen(false)}
          onEditList={handleEditList}
          onRetry={retry}
        />
      )}
    </div>
  );
};

export default DivorcePage;