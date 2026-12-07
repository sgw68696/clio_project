import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import PackagePricingSection from '@/components/feature/family-law/PackagePricingSection';
import JourneyStepsSection from '@/components/feature/family-law/JourneyStepsSection';
import CheckoutProgress from '@/components/feature/family-law/CheckoutProgress';
import FormLibrarySection from '@/components/feature/family-law/FormLibrarySection';
import FormsChosenPanel from '@/components/feature/family-law/FormsChosenPanel';
import CourtResourcesBlock from '@/components/feature/family-law/CourtResourcesBlock';
import FormSelectionModal from '@/components/feature/family-law/FormSelectionModal';
import ServiceEducationSection from '@/components/feature/family-law/ServiceEducationSection';
import ServiceFaqSection from '@/components/feature/family-law/ServiceFaqSection';
import ServiceIntroBand from '@/components/feature/family-law/ServiceIntroBand';
import LdaDisclosureSection from '@/components/feature/family-law/LdaDisclosureSection';
import StickyJourneyBar from '@/components/feature/family-law/StickyJourneyBar';
import { CHILD_CUSTODY_PACKAGES, FILING_FEES_STATEMENT, ADDITIONAL_FORMS_STATEMENT } from '@/components/feature/family-law/packages';
import { useFamilyLawProducts } from '@/hooks/useFamilyLawProducts';
import { usePersistedState } from '@/hooks/usePersistedState';
import { CUSTODY_FORMS, CUSTODY_STAGES, CUSTODY_EDUCATION, CUSTODY_FAQS } from '@/pages/child-custody/data';
import type { ChosenForm, FamilyForm } from '@/components/feature/family-law/types';

const ChildCustodyPage = () => {
  const { resolvePackage, loading, error, retry } = useFamilyLawProducts();

  const [checkedIds, setCheckedIds] = usePersistedState<string[]>('ldg-custody-documents', []);
  const [customForms, setCustomForms] = usePersistedState<string[]>('ldg-custody-custom-forms', []);
  const [selectedPackageId, setSelectedPackageId] = usePersistedState<string | null>(
    'ldg-custody-package',
    null
  );
  const [statementOpen, setStatementOpen] = useState(false);

  const selectedPackage = useMemo(
    () => CHILD_CUSTODY_PACKAGES.find((pkg) => pkg.id === selectedPackageId) ?? null,
    [selectedPackageId]
  );

  const resolution = selectedPackage
    ? resolvePackage(selectedPackage)
    : ({ status: 'loading' } as const);

  const chosenForms: ChosenForm[] = useMemo(() => {
    const standard = CUSTODY_FORMS.filter((form) => checkedIds.includes(form.id)).map((form) => ({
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

  const scrollToFormLibrary = () => {
    setTimeout(() => {
      const target = document.getElementById('form-library');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className={`flex-1 ${selectedPackage ? 'pb-24 sm:pb-20' : ''}`}>
        {/* Hero */}
        <section className="w-full bg-[#f7fdff] border-b border-[#00cfff]/20">
          <div className="max-w-6xl mx-auto px-6 lg:px-10 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-14 items-center">
            <div>
              <div className="flex flex-wrap gap-2 mb-5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#00cfff]/20 text-gray-900 px-3 py-1.5 rounded-full whitespace-nowrap">
                  <i className="ri-shield-check-line text-[#009ab8]"></i> LDA #2025055500
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#00cfff]/20 text-gray-900 px-3 py-1.5 rounded-full whitespace-nowrap">
                  <i className="ri-file-list-3-line text-[#009ab8]"></i> You choose every form
                </span>
              </div>

              <p className="text-[11px] font-black tracking-[0.2em] uppercase text-[#009ab8] mb-3">
                California Child Custody &amp; Visitation
              </p>

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-black text-gray-900 leading-[1.12] tracking-tight">
                Custody paperwork, prepared the way you direct it
              </h1>

              <p className="text-sm sm:text-base text-gray-600 leading-relaxed max-w-xl mt-5">
                We prepare the California custody, visitation and support documents you choose — with
                human quality control, filing assistance and status tracking included in every
                package.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 mt-7">
                <a
                  href="#packages"
                  className="inline-flex items-center justify-center gap-2 bg-[#00cfff] text-gray-900 font-black text-sm px-8 py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors"
                >
                  Get Started With Genie
                  <i className="ri-arrow-right-line"></i>
                </a>
                <span className="text-xs font-semibold text-gray-500 leading-relaxed">
                  Takes about a minute to choose your support level
                </span>
              </div>

              <p className="text-xs text-gray-500 leading-relaxed mt-5">
                Working through a divorce as well?{' '}
                <Link to="/divorces" className="text-[#009ab8] font-bold hover:underline cursor-pointer">
                  See the uncontested divorce service
                </Link>
                .
              </p>
            </div>

            <div className="w-full max-w-md mx-auto lg:mx-0">
              <div className="w-full h-[280px] sm:h-[360px] rounded-2xl overflow-hidden border-[6px] border-white">
                <img
                  src="https://readdy.ai/api/search-image?query=warm%20candid%20photograph%20of%20a%20parent%20and%20young%20child%20drawing%20together%20at%20a%20bright%20kitchen%20table%20with%20calm%20natural%20window%20light%2C%20soft%20cream%20and%20pale%20cyan%20color%20palette%2C%20hopeful%20reassuring%20mood%2C%20minimal%20tidy%20home%2C%20gentle%20editorial%20photography%2C%20shallow%20depth%20of%20field%2C%20no%20text&width=900&height=1100&seq=custody-hero-2027&orientation=portrait"
                  alt="A parent and child at a table together"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="mt-3 bg-white rounded-lg px-4 py-3 flex items-center gap-3 border border-[#00cfff]/25">
                <div className="w-9 h-9 flex items-center justify-center rounded-full bg-[#00cfff]/20 flex-shrink-0">
                  <i className="ri-user-heart-line text-[#009ab8]"></i>
                </div>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                  We never choose forms for you, and we never advise you about custody decisions.
                </p>
              </div>
            </div>
          </div>
        </section>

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
          serviceLabel="custody case"
          selectedPackageName={selectedPackage ? selectedPackage.name : null}
          documentCount={chosenForms.length}
          onReview={() => setStatementOpen(true)}
        />

        <ServiceIntroBand
          eyebrow="About this service"
          heading="Custody paperwork, prepared exactly as you direct it"
          body="Whether you are starting a custody case or changing an existing order, we prepare the California custody, visitation and support forms you choose. You decide what to file — we make sure it is prepared carefully and completely."
          points={[
            'Complete preparation of the documents you choose',
            'Human quality review before anything is filed',
            'You approve every draft and sign what the court requires',
            'Filing assistance and status updates included',
          ]}
          note="We never choose forms for you and we never advise you about custody decisions."
        />

        <PackagePricingSection
          packages={CHILD_CUSTODY_PACKAGES}
          selectedId={selectedPackageId}
          onSelect={(pkg) => {
            setSelectedPackageId(pkg.id);
            scrollToFormLibrary();
          }}
          nextStepLabel="Continue to Step 2: Select Your Documents"
          loadingNote={
            error ? 'Package checkout is briefly unavailable — please refresh before purchasing.' : undefined
          }
        />

        {/* Inclusions */}
        <section className="w-full bg-[#f7fdff] py-14 px-6 lg:px-10">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-[#00cfff]/20 p-6">
              <h3 className="text-sm font-black text-gray-900 mb-1.5">Additional forms from $149</h3>
              <p className="text-xs text-gray-600 leading-relaxed">{ADDITIONAL_FORMS_STATEMENT}</p>
            </div>
            <div className="bg-white rounded-xl border border-[#00cfff]/20 p-6">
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
                <CourtResourcesBlock
                  paperworkLabel="custody"
                  note="If you want advice about custody for your own children, an independent licensed attorney can help. Bring their list back to us and we will prepare exactly those documents."
                />
                <FormLibrarySection
                title="Forms Commonly Used in a California Custody Case"
                intro="These forms are commonly used in custody matters, grouped by stage. Check the documents you have chosen and we will prepare exactly those. Nothing is selected for you."
                stages={CUSTODY_STAGES}
                forms={CUSTODY_FORMS}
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
              />
            </div>

            <div className="mt-8 flex items-start gap-2">
              <i className="ri-lock-line text-[#009ab8] text-sm mt-0.5"></i>
              <p className="text-[11px] text-gray-500 leading-relaxed max-w-3xl">
                Your information is submitted through a secure portal, and nothing is filed until
                you review and approve every draft.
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

        <ServiceEducationSection
          eyebrow="Understand Before You Choose"
          heading="What custody and visitation paperwork actually involves"
          intro="Plain-language explanations of the general process and the forms — so you can choose your documents with confidence instead of guessing."
          items={CUSTODY_EDUCATION}
          stages={CUSTODY_STAGES}
          timelineLabel="The general stages of a California custody request"
          timelineNote="Many California counties require parents to meet with a mediator or attend child custody recommending counseling before a custody hearing. That requirement comes from the court, not from us."
        />

        {/* Compliance */}
        <section className="w-full bg-white px-6 lg:px-10 pb-16">
          <div className="max-w-6xl mx-auto rounded-2xl bg-gray-900 p-8 lg:p-10">
            <p className="text-[10px] font-black tracking-[0.2em] uppercase text-[#00cfff] mb-3">
              How We Work
            </p>
            <h2 className="text-2xl lg:text-3xl font-black text-white leading-tight">
              A document preparation service, at your direction
            </h2>
            <p className="text-sm text-white/65 leading-relaxed mt-4 max-w-3xl">
              The Legal Document Genie is a registered and bonded Legal Document Assistant
              (LDA #2025055500). We are not a law firm. Our AI assistants and human Genie specialists
              do not provide legal advice, select legal forms for you, recommend legal strategies, or
              make individualized legal determinations. Everything we prepare is based on the
              information and instructions you give us, under a written agreement and the disclosures
              required by California law.
            </p>
          </div>
        </section>

        <ServiceFaqSection
          eyebrow="Common Questions"
          heading="Custody questions, answered plainly"
          faqs={CUSTODY_FAQS}
        />

        {/* Final CTA */}
        <section className="w-full bg-white px-6 lg:px-10 pb-20">
          <div className="max-w-4xl mx-auto rounded-2xl bg-[#00cfff] px-8 py-12 flex flex-col items-center text-center">
            <h2 className="text-2xl lg:text-3xl font-black text-gray-900 leading-tight max-w-xl">
              You do not have to figure out the paperwork alone.
            </h2>
            <p className="text-sm text-black/70 leading-relaxed max-w-lg mt-3">
              Choose the level of support that fits your life. The documents you choose are prepared
              either way.
            </p>
            <a
              href="#packages"
              className="inline-flex items-center justify-center gap-2 bg-gray-900 text-white font-black text-sm px-8 py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors mt-6"
            >
              Get Started With Genie
              <i className="ri-arrow-up-line"></i>
            </a>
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
      />

      <Footer />

      {statementOpen && selectedPackage && (
        <FormSelectionModal
          forms={chosenForms}
          serviceName="Child Custody & Visitation"
          packageName={selectedPackage.name}
          packagePrice={selectedPackage.price}
          resolution={resolution}
          onClose={() => setStatementOpen(false)}
          onEditList={() => {
            setStatementOpen(false);
            scrollToFormLibrary();
          }}
          onRetry={retry}
        />
      )}
    </div>
  );
};

export default ChildCustodyPage;
