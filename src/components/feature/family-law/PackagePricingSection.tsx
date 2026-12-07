import type { FamilyLawPackage } from '@/components/feature/family-law/types';
import {
  PACKAGES,
  CORE_INCLUSION_STATEMENT,
  CORE_SERVICE_NOTE,
  SHARED_INCLUSIONS,
} from '@/components/feature/family-law/packages';

interface PackagePricingSectionProps {
  packages?: FamilyLawPackage[];
  selectedId?: string | null;
  onSelect?: (pkg: FamilyLawPackage) => void;
  ctaLabel?: string;
  selectedLabel?: string;
  disabled?: boolean;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  loadingNote?: string;
  /** Shown under the chosen card so the path forward is explicit. */
  nextStepLabel?: string;
  nextStepHref?: string;
}

const PackagePricingSection = ({
  packages = PACKAGES,
  selectedId = null,
  onSelect,
  ctaLabel = 'Choose this package',
  selectedLabel = 'Your package',
  disabled = false,
  eyebrow = 'Step 1 of 3 · Choose Your Genie',
  title = 'Choose the level of support that feels right',
  subtitle = 'The documents we prepare are the same in every package. What changes is how much personal attention and priority you receive.',
  loadingNote,
  nextStepLabel,
  nextStepHref = '#form-library',
}: PackagePricingSectionProps) => {
  return (
    <section id="packages" className="w-full bg-white py-16 px-6 lg:px-10 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <span className="text-xs font-black tracking-[0.2em] uppercase text-[#009ab8] mb-3">
            {eyebrow}
          </span>
          <h2 className="text-3xl lg:text-4xl font-black text-gray-900 leading-tight max-w-3xl">
            {title}
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed max-w-2xl mt-3">{subtitle}</p>
        </div>

        {/* Core inclusion banner */}
        <div className="mb-10 rounded-2xl bg-[#00cfff]/10 border border-[#00cfff]/40 px-6 py-5">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <div className="w-11 h-11 flex items-center justify-center rounded-full bg-[#00cfff] flex-shrink-0">
              <i className="ri-check-double-line text-black text-xl"></i>
            </div>
            <div className="flex-1">
              <p className="text-sm font-black text-gray-900 leading-snug">{CORE_INCLUSION_STATEMENT}</p>
              <p className="text-xs text-gray-600 leading-relaxed mt-1">{CORE_SERVICE_NOTE}</p>
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-3">
                {SHARED_INCLUSIONS.map((item) => (
                  <span key={item} className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
                    <i className="ri-check-line text-[#009ab8]"></i>
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Cards — Level 2 sits in the centre and carries the emphasis */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch" data-product-shop>
          {packages.map((pkg, index) => {
            const isSelected = selectedId === pkg.id;
            const isHighlighted = pkg.popular;

            return (
              <div
                key={pkg.id}
                className={`relative flex flex-col rounded-2xl border-2 overflow-hidden transition-all ${
                  isHighlighted
                    ? 'bg-gray-900 border-[#00cfff] lg:-my-3 lg:mx-0 z-10'
                    : 'bg-white border-gray-200'
                } ${isSelected && !isHighlighted ? 'border-[#00cfff]' : ''}`}
              >
                {isHighlighted && (
                  <div className="bg-[#00cfff] text-black text-[10px] font-black tracking-[0.18em] uppercase px-4 py-2 flex items-center justify-center gap-1.5">
                    <i className="ri-star-fill text-[10px]"></i>
                    {pkg.badge || 'BEST VALUE'}
                  </div>
                )}

                <div className={`p-7 pb-6 ${isHighlighted ? 'pt-6' : ''}`}>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span
                      className={`text-[10px] font-black tracking-[0.18em] uppercase ${
                        isHighlighted ? 'text-white/45' : 'text-gray-400'
                      }`}
                    >
                      {pkg.level || `Level ${index + 1}`}
                    </span>
                    {pkg.category && (
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full whitespace-nowrap ${
                          isHighlighted
                            ? 'bg-[#00cfff]/15 text-[#00cfff]'
                            : 'bg-[#00cfff]/10 text-[#009ab8]'
                        }`}
                      >
                        {pkg.category}
                      </span>
                    )}
                  </div>

                  <h3
                    className={`font-black leading-tight ${
                      isHighlighted ? 'text-2xl text-white' : 'text-xl text-gray-900'
                    }`}
                  >
                    {pkg.name}
                  </h3>

                  <div className="flex items-end gap-1.5 mt-4">
                    <span
                      className={`text-4xl font-black leading-none ${
                        isHighlighted ? 'text-[#00cfff]' : 'text-gray-900'
                      }`}
                    >
                      {pkg.price}
                    </span>
                    <span
                      className={`text-xs font-semibold mb-1 ${
                        isHighlighted ? 'text-white/45' : 'text-gray-400'
                      }`}
                    >
                      one-time
                    </span>
                  </div>

                  <p
                    className={`text-xs leading-relaxed mt-3 ${
                      isHighlighted ? 'text-white/70' : 'text-gray-600'
                    }`}
                  >
                    {pkg.summary || pkg.headline}
                  </p>

                  {isHighlighted && pkg.highlightNote && (
                    <div className="mt-4 rounded-lg bg-white/5 border border-white/10 px-3.5 py-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <i className="ri-heart-3-line text-[#00cfff] text-xs"></i>
                        <p className="text-[10px] font-black tracking-widest uppercase text-[#00cfff]">
                          Why people choose this one
                        </p>
                      </div>
                      <p className="text-[11px] text-white/60 leading-relaxed">{pkg.highlightNote}</p>
                    </div>
                  )}

                  <p
                    className={`text-[11px] font-semibold leading-relaxed mt-4 ${
                      isHighlighted ? 'text-white/50' : 'text-gray-500'
                    }`}
                  >
                    {pkg.bestFor}
                  </p>
                </div>

                <div className={`h-px mx-7 ${isHighlighted ? 'bg-white/15' : 'bg-gray-100'}`}></div>

                <div className="p-7 pt-6 flex-1">
                  <p
                    className={`text-[10px] font-black tracking-widest uppercase mb-3 ${
                      isHighlighted ? 'text-white/40' : 'text-gray-400'
                    }`}
                  >
                    What&apos;s included
                  </p>
                  <ul className="flex flex-col gap-2.5">
                    {pkg.includes.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <i
                          className={`ri-check-line text-sm flex-shrink-0 mt-0.5 ${
                            isHighlighted ? 'text-[#00cfff]' : 'text-[#00b8e6]'
                          }`}
                        ></i>
                        <span
                          className={`leading-relaxed ${
                            isHighlighted ? 'text-xs text-white/75' : 'text-xs text-gray-600'
                          }`}
                        >
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {pkg.disclaimer && (
                    <p
                      className={`text-[10px] leading-relaxed mt-4 pt-3 border-t ${
                        isHighlighted ? 'border-white/10 text-white/35' : 'border-gray-100 text-gray-400'
                      }`}
                    >
                      {pkg.disclaimer}
                    </p>
                  )}
                </div>

                <div className="p-7 pt-0">
                  <button
                    type="button"
                    onClick={() => onSelect?.(pkg)}
                    disabled={disabled}
                    className={`w-full font-black rounded-md whitespace-nowrap cursor-pointer transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-[#00cfff] text-gray-900 text-sm py-3.5'
                        : isHighlighted
                          ? 'bg-[#00cfff] text-gray-900 text-base py-4 hover:bg-[#00b8e6]'
                          : 'bg-gray-900 text-white text-sm py-3.5 hover:bg-gray-800'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <i className="ri-check-line"></i>
                        {selectedLabel}
                      </>
                    ) : (
                      <>
                        {ctaLabel}
                        <i className="ri-arrow-right-line"></i>
                      </>
                    )}
                  </button>
                  <p
                    className={`text-[11px] text-center mt-2.5 ${
                      isHighlighted ? 'text-white/30' : 'text-gray-400'
                    }`}
                  >
                    Choose your documents next; checkout follows after review.
                  </p>
                  {isSelected && nextStepLabel && (
                    <a
                      href={nextStepHref}
                      className="mt-2 w-full inline-flex items-center justify-center gap-1.5 bg-white text-gray-900 border border-gray-300 text-[12px] font-black py-2.5 rounded-md whitespace-nowrap cursor-pointer hover:border-[#00cfff] transition-colors"
                    >
                      {nextStepLabel}
                      <i className="ri-arrow-right-line"></i>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-7 text-center text-xs text-gray-500 leading-relaxed max-w-3xl mx-auto">
          Not sure yet? You can change your package before you check out — your document list stays
          with you either way.
        </p>

        {loadingNote && (
          <p className="mt-4 text-center text-xs text-gray-400 leading-relaxed">{loadingNote}</p>
        )}
      </div>
    </section>
  );
};

export default PackagePricingSection;
