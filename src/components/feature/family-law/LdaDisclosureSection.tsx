import {
  LDA_INFO,
  LDA_STATUTORY_DISCLAIMER,
  LDA_REGISTRATION_NOTE,
} from '@/components/feature/family-law/lda';

interface LdaDisclosureSectionProps {
  className?: string;
}

const LdaDisclosureSection = ({ className = '' }: LdaDisclosureSectionProps) => {
  const rows = [
    { label: 'Business', value: LDA_INFO.legalName },
    { label: 'Trade name', value: LDA_INFO.tradeName },
    { label: 'Registered officer', value: LDA_INFO.officer },
    { label: 'LDA registration', value: `#${LDA_INFO.ldaNumber}` },
    { label: 'County', value: LDA_INFO.county },
    { label: 'Registration expires', value: LDA_INFO.expires },
    { label: 'Address', value: LDA_INFO.address },
    { label: 'Telephone', value: LDA_INFO.phone },
    { label: 'Email', value: LDA_INFO.email },
  ];

  return (
    <section
      id="lda-disclosures"
      className={`w-full bg-white px-6 lg:px-10 py-12 scroll-mt-24 ${className}`}
    >
      <div className="max-w-6xl mx-auto border-t-2 border-gray-200 pt-9">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-[10px] font-black tracking-[0.2em] uppercase text-[#009ab8] mb-1.5">
              Required California disclosures
            </p>
            <h2 className="text-xl lg:text-2xl font-black text-gray-900 leading-tight">
              Legal Disclosures &amp; Registration
            </h2>
            <p className="text-xs text-gray-500 leading-relaxed mt-2">
              We are a registered Legal Document Assistant business. We are not a law firm, and
              registering with the county is not an approval or endorsement of our services.
            </p>
          </div>
          <p className="lg:max-w-sm text-sm font-black text-gray-900 leading-snug border-l-2 border-[#00cfff] pl-4">
            {LDA_STATUTORY_DISCLAIMER}
          </p>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-3 mt-7">
          {rows.map((row) => (
            <div key={row.label} className="min-w-0 flex flex-col gap-0.5">
              <dt className="text-[10px] font-black tracking-widest uppercase text-gray-400">
                {row.label}
              </dt>
              <dd className="text-xs font-semibold text-gray-800 leading-snug break-words">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        <p className="text-[11px] text-gray-500 leading-relaxed mt-5 pt-4 border-t border-gray-100">
          {LDA_REGISTRATION_NOTE}
        </p>

        <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3">
          <a
            href="https://selfhelp.courts.ca.gov"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#009ab8] hover:text-[#007d94] cursor-pointer transition-colors whitespace-nowrap"
          >
            California Courts Self Help
            <i className="ri-external-link-line text-[10px]"></i>
          </a>
          <a
            href="https://www.calbar.ca.gov/public/find-legal-professionals/find-lawyer-referral-service"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#009ab8] hover:text-[#007d94] cursor-pointer transition-colors whitespace-nowrap"
          >
            Find independent legal help
            <i className="ri-external-link-line text-[10px]"></i>
          </a>
        </div>
      </div>
    </section>
  );
};

export default LdaDisclosureSection;