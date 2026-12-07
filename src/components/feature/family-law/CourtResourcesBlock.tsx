import { COURT_RESOURCES } from '@/components/feature/family-law/packages';
import { LDA_INFO } from '@/components/feature/family-law/lda';

interface CourtResourcesBlockProps {
  /** Used in the headline, e.g. "divorce", "custody", "restraining order". */
  paperworkLabel?: string;
  note?: string;
  className?: string;
}

/**
 * Compact help card shown at the top of the document step.
 * Calling us is the first, most visible option; free court resources follow
 * as a quiet list so nobody has to read through them to move forward.
 */
const CourtResourcesBlock = ({
  paperworkLabel = 'divorce',
  note = 'Already have a list from an attorney? Give us their instructions and we will prepare exactly those documents.',
  className = '',
}: CourtResourcesBlockProps) => {
  return (
    <div className={`rounded-xl border border-[#00cfff]/50 bg-[#f7fdff] px-5 py-5 ${className}`}>
      <div className="flex items-start gap-3.5">
        <div className="w-9 h-9 flex items-center justify-center rounded-full bg-[#00cfff] flex-shrink-0">
          <i className="ri-phone-line text-gray-900 text-base"></i>
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-black text-gray-900 leading-snug">
            Not sure which {paperworkLabel} paperwork you need?
          </h3>
          <p className="text-sm font-bold text-gray-900 mt-1">Give us a call.</p>
          <p className="text-xs text-gray-600 leading-relaxed mt-1">
            If you need legal advice about which forms apply to your situation, we work with a
            referral network of independent attorneys and can help you connect with one. Once
            you&apos;ve chosen your forms, we can prepare them at your direction.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-2.5">
        <a
          href={`tel:${LDA_INFO.phone}`}
          className="inline-flex items-center justify-center gap-2 bg-gray-900 text-white text-sm font-black px-5 py-3 rounded-md whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
        >
          <i className="ri-phone-fill"></i>
          Call Us
          <span className="font-bold text-white/60">{LDA_INFO.phone}</span>
        </a>
        <p className="text-[11px] text-gray-500 leading-relaxed">
          Prefer to write? Email{' '}
          <a
            href={`mailto:${LDA_INFO.email}`}
            className="font-bold text-[#009ab8] hover:text-[#007d94] cursor-pointer transition-colors"
          >
            {LDA_INFO.email}
          </a>
        </p>
      </div>

      <div className="mt-4 pt-3.5 border-t border-[#00cfff]/30">
        <p className="text-[10px] font-black tracking-widest uppercase text-gray-400 mb-2">
          Free self-help resources
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {COURT_RESOURCES.map((resource) => (
            <a
              key={resource.url}
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#009ab8] hover:text-[#007d94] cursor-pointer transition-colors"
              title={resource.description}
            >
              {resource.label}
              <i className="ri-external-link-line text-[10px]"></i>
            </a>
          ))}
        </div>
        <p className="text-[11px] text-gray-500 leading-relaxed mt-2.5">{note}</p>
      </div>
    </div>
  );
};

export default CourtResourcesBlock;