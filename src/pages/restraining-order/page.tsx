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
import { FILING_FEES_STATEMENT, ADDITIONAL_FORMS_STATEMENT, RESTRAINING_ORDER_PACKAGE_NAMES } from '@/components/feature/family-law/packages';
import { useFamilyLawProducts } from '@/hooks/useFamilyLawProducts';
import { usePersistedState } from '@/hooks/usePersistedState';
import { RO_FORMS, RO_STAGES, RO_EDUCATION, RO_FAQS } from '@/pages/restraining-order/data';
import type { ChosenForm, FamilyForm, FamilyLawPackage } from '@/components/feature/family-law/types';

const SUPPORT_PACKAGES: FamilyLawPackage[] = [
  {
    id: 'ro-basic',
    level: 'Level 1',
    name: RESTRAINING_ORDER_PACKAGE_NAMES[0],
    category: 'Standard',
    price: '$1,997',
    amount: 1997,
    headline: 'Your documents prepared, correctly and completely',
    summary:
      'Complete preparation of the documents you choose, with human quality review and plain-language filing instructions.',
    bestFor: 'Best for people who already know which documents they are filing.',
    includes: [
      'Customer-directed preparation of the documents you choose',
      'Preparation using the information you provide',
      'Human quality-control review',
      'Plain-language filing instructions',
      'Document status notifications',
      'Standard processing time',
    ],
    popular: false,
    icon: 'ri-shield-line',
    shopifyHandle: 'basic-protection',
    handleKeywords: ['basic-protection'],
  },
  {
    id: 'ro-urgent',
    level: 'Level 2',
    name: RESTRAINING_ORDER_PACKAGE_NAMES[1],
    category: 'Priority',
    price: '$2,997',
    amount: 2997,
    headline: 'Complete preparation with priority handling',
    summary:
      'Complete preparation with a scheduled intake call, priority handling and additional live support along the way.',
    bestFor: 'Best for people who need their documents prepared quickly and want support along the way.',
    highlightNote:
      'When you are already frightened, waiting on paperwork is the hardest part. This package puts a real person on your file and moves it to the front of our queue.',
    badge: 'BEST VALUE',
    includes: [
      `Everything in ${RESTRAINING_ORDER_PACKAGE_NAMES[0]}`,
      'Priority document preparation',
      'A scheduled intake appointment with a Genie specialist',
      'Additional live assistance during preparation',
      'Priority administrative support',
      'Document status notifications',
    ],
    popular: true,
    icon: 'ri-shield-check-line',
    shopifyHandle: 'urgent-protection',
    handleKeywords: ['urgent-protection'],
  },
  {
    id: 'ro-emergency',
    level: 'Level 3',
    name: RESTRAINING_ORDER_PACKAGE_NAMES[2],
    category: 'Rush',
    price: '$3,997',
    amount: 3997,
    headline: 'A dedicated Genie, with the fastest handling we offer',
    summary:
      'Everything in Level 2, plus a dedicated specialist, extended intake and rush internal handling.',
    bestFor: 'Best for urgent situations where you want a single person coordinating everything.',
    includes: [
      `Everything in ${RESTRAINING_ORDER_PACKAGE_NAMES[1]}`,
      'A dedicated human Genie specialist assigned to you',
      'Extended intake appointment',
      'Rush document processing when possible',
      'Additional scheduled support calls',
      'Proactive administrative updates',
    ],
    popular: false,
    icon: 'ri-shield-flash-line',
    shopifyHandle: 'fast-protection',
    handleKeywords: ['fast-protection'],
  },
];

const RestrainingOrderPage = () => {
  const { resolvePackage, loading, error, retry } = useFamilyLawProducts();

  const [checkedIds, setCheckedIds] = usePersistedState<string[]>('ldg-ro-documents', []);
  const [customForms, setCustomForms] = usePersistedState<string[]>('ldg-ro-custom-forms', []);
  const [selectedPackageId, setSelectedPackageId] = usePersistedState<string | null>(
    'ldg-ro-package',
    null
  );
  const [statementOpen, setStatementOpen] = useState(false);

  const selectedPackage = useMemo(
    () => SUPPORT_PACKAGES.find((pkg) => pkg.id === selectedPackageId) ?? null,
    [selectedPackageId]
  );

  const resolution = selectedPackage
    ? resolvePackage(selectedPackage)
    : ({ status: 'loading' } as const);

  const chosenForms: ChosenForm[] = useMemo(() => {
    const standard = RO_FORMS.filter((form) => checkedIds.includes(form.id)).map((form) => ({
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
        {/* Immediate safety notice */}
        <div className="w-full bg-gray-900 px-6 py-2.5">
          <p className="max-w-6xl mx-auto text-[11px] text-white/70 text-center leading-relaxed">
            If you are in immediate danger, call 911. The National Domestic Violence Hotline is
            available 24/7 at 1-800-799-7233.
          </p>
        </div>

        {/* Hero */}
        <section className="w-full bg-[#00cfff] relative overflow-hidden">
          <div className="absolute top-0 right-0 w-72 h-72 rounded-full bg-white/20 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
          <div className="relative max-w-6xl mx-auto px-6 lg:px-10 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-14 items-center">
            <div>
              <div className="flex flex-wrap gap-2 mb-5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-black/10 text-black px-3 py-1.5 rounded-full whitespace-nowrap">
                  <i className="ri-shield-check-line"></i> LDA #2025055500
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-black/10 text-black px-3 py-1.5 rounded-full whitespace-nowrap">
                  <i className="ri-file-list-3-line"></i> You choose every form
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-black/10 text-black px-3 py-1.5 rounded-full whitespace-nowrap">
                  <i className="ri-user-unfollow-line"></i> Not an attorney
                </span>
              </div>

              <p className="text-[11px] font-black tracking-[0.2em] uppercase text-black/50 mb-3">
                California Domestic Violence Restraining Orders
              </p>

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-black text-gray-900 leading-[1.12] tracking-tight">
                Protection paperwork, prepared carefully and at your direction
              </h1>

              <p className="text-sm sm:text-base text-black/70 leading-relaxed max-w-xl mt-5">
                You&apos;re going through enough. Let Genie handle the paperwork. We prepare the
                California restraining order documents you choose — with human quality control,
                filing assistance and status tracking included in every package. You decide what to
                file; we make sure it is done right.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 mt-7">
                <a
                  href="#packages"
                  className="inline-flex items-center justify-center gap-2 bg-gray-900 text-white font-black text-sm px-8 py-4 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
                >
                  Get Started With Genie
                  <i className="ri-arrow-right-line"></i>
                </a>
                <span className="text-xs font-semibold text-black/60 leading-relaxed">
                  Takes about a minute to choose your support level
                </span>
              </div>
            </div>

            <div className="w-full max-w-md mx-auto lg:mx-0">
              <div className="w-full h-[280px] sm:h-[350px] rounded-2xl overflow-hidden border-[6px] border-white/70">
                <img
                  src="https://readdy.ai/api/search-image?query=calm%20woman%20sitting%20near%20a%20bright%20window%20with%20a%20warm%20cup%20of%20tea%20and%20a%20notebook%2C%20quiet%20strength%20and%20relief%20in%20her%20expression%2C%20soft%20cream%20and%20pale%20cyan%20palette%2C%20minimal%20peaceful%20interior%2C%20gentle%20natural%20light%2C%20supportive%20editorial%20photography%2C%20shallow%20depth%20of%20field&width=900&height=1100&seq=ro-hero-2027&orientation=portrait"
                  alt="A person sitting calmly with a notebook near a window"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="mt-3 bg-white rounded-lg px-4 py-3 flex items-center gap-3">
                <div className="w-9 h-9 flex items-center justify-center rounded-full bg-[#00cfff]/15 flex-shrink-0">
                  <i className="ri-heart-3-line text-[#009ab8]"></i>
                </div>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                  We never choose forms for you and we never advise you about what to request.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Compliance strip */}
        <div className="w-full bg-white/60 border-b border-[#00cfff]/20 px-6 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-center gap-2">
            <i className="ri-shield-check-line text-[#009ab8] text-sm"></i>
            <p className="text-[11px] text-gray-600 font-medium text-center leading-relaxed">
              We are not attorneys. We prepare the forms you choose, at your direction, and we do not
              give legal advice or select forms for you.
            </p>
          </div>
        </div>

        <JourneyStepsSection
          serviceLabel="restraining order case"
          selectedPackageName={selectedPackage ? selectedPackage.name : null}
          documentCount={chosenForms.length}
          onReview={() => setStatementOpen(true)}
        />

        <ServiceIntroBand
          eyebrow="About this service"
          heading="Protection paperwork, prepared carefully and at your direction"
          body="We prepare the California domestic violence restraining order documents you choose, with human quality review and filing assistance included. You decide what to file; we make sure it is done properly."
          points={[
            'Complete preparation of the documents you choose',
            'Human quality review before anything is filed',
            'Filing assistance and status updates included',
            'You approve every draft and sign what the court requires',
          ]}
          note="Genie is a document preparation service — not an emergency service, and not a substitute for calling 911 if you are in danger."
        />

        <PackagePricingSection
          packages={SUPPORT_PACKAGES}
          selectedId={selectedPackageId}
          onSelect={(pkg) => {
            setSelectedPackageId(pkg.id);
            scrollToFormLibrary();
          }}
          title="Levels of Support for Your Documents"
          subtitle="Every package includes complete document preparation for the forms you choose. What changes is how much priority and personal attention you receive."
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
                  paperworkLabel="restraining order"
                  note="If you want advice about your own situation, an independent licensed attorney can help. If you are in immediate danger, call 911."
                />
                <FormLibrarySection
                title="Forms Commonly Used in a Restraining Order Case"
                intro="These forms are commonly used in domestic violence restraining order matters, grouped by stage. Check the documents you have chosen and we will prepare exactly those. Nothing is selected for you, and we cannot advise you about what to request."
                stages={RO_STAGES}
                forms={RO_FORMS}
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
                you review and approve every draft. Genie cannot provide emergency protection — if
                you are in danger, call 911.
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

        {/* Related services */}
        <section className="w-full bg-white px-6 lg:px-10 pb-16">
          <div className="max-w-6xl mx-auto rounded-2xl border border-gray-150 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4" style={{ borderColor: '#eef0f3' }}>
            <div>
              <h3 className="text-sm font-black text-gray-900">Also preparing a divorce or custody case?</h3>
              <p className="text-xs text-gray-500 leading-relaxed mt-1">
                The same customer-directed document preparation is available for uncontested divorce
                and child custody matters.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/divorces"
                className="inline-flex items-center gap-1.5 bg-gray-900 text-white text-xs font-black px-5 py-3 rounded-md whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
              >
                Uncontested divorce
                <i className="ri-arrow-right-line"></i>
              </Link>
              <Link
                to="/child-custody"
                className="inline-flex items-center gap-1.5 bg-white border border-gray-200 text-gray-900 text-xs font-black px-5 py-3 rounded-md whitespace-nowrap cursor-pointer hover:border-gray-300 transition-colors"
              >
                Custody &amp; visitation
                <i className="ri-arrow-right-line"></i>
              </Link>
            </div>
          </div>
        </section>

        <ServiceEducationSection
          eyebrow="Understand Before You Choose"
          heading="What a California restraining order case involves"
          intro="Clear explanations of the general process and the forms, so you can choose your documents knowing what to expect."
          items={RO_EDUCATION}
          stages={RO_STAGES}
          timelineLabel="The general stages of a restraining order case"
          timelineNote="Hearing dates, review timing and any mediation step are set by the court. We cannot promise a particular date or outcome, and we cannot represent you at a hearing."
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
              information and instructions you give us.
            </p>
          </div>
        </section>

        <ServiceFaqSection
          eyebrow="Common Questions"
          heading="Restraining order questions, answered plainly"
          faqs={RO_FAQS}
        />

        {/* Final CTA */}
        <section className="w-full bg-white px-6 lg:px-10 pb-20">
          <div className="max-w-4xl mx-auto rounded-2xl bg-[#00cfff] px-8 py-12 flex flex-col items-center text-center">
            <h2 className="text-2xl lg:text-3xl font-black text-gray-900 leading-tight max-w-xl">
              You do not have to handle the paperwork alone.
            </h2>
            <p className="text-sm text-black/70 leading-relaxed max-w-lg mt-3">
              Choose the level of support that fits your situation. The documents you choose are
              prepared either way.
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
          serviceName="Domestic Violence Restraining Order"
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

export default RestrainingOrderPage;
