import { LDA_INFO, LDA_STATUTORY_DISCLAIMER } from '@/components/feature/family-law/lda';
import { getLdaAgreementAcknowledgments } from '@/lib/lda-agreements';

interface LdaContractBlockProps {
  serviceName: string;
  packageName: string;
  packagePrice: string;
  agreedFee: boolean;
  onAgreedFee: (value: boolean) => void;
  agreedDisclosures: boolean;
  onAgreedDisclosures: (value: boolean) => void;
  agreedCancellation: boolean;
  onAgreedCancellation: (value: boolean) => void;
  agreedESign: boolean;
  onAgreedESign: (value: boolean) => void;
  signerName: string;
  onSignerNameChange: (value: string) => void;
  signDate: string;
  onSignDateChange: (value: string) => void;
}

const CheckRow = ({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: React.ReactNode;
}) => (
  <label className="flex items-start gap-3 cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-0.5 w-4 h-4 accent-[#00cfff] cursor-pointer flex-shrink-0"
    />
    <span className="text-xs text-gray-700 leading-relaxed">{children}</span>
  </label>
);

const LdaContractBlock = ({
  serviceName,
  packageName,
  packagePrice,
  agreedFee,
  onAgreedFee,
  agreedDisclosures,
  onAgreedDisclosures,
  agreedCancellation,
  onAgreedCancellation,
  agreedESign,
  onAgreedESign,
  signerName,
  onSignerNameChange,
  signDate,
  onSignDateChange,
}: LdaContractBlockProps) => {
  const acknowledgments = getLdaAgreementAcknowledgments(packagePrice);

  return (
    <section className="rounded-xl border border-gray-200 bg-white">
      <div className="px-5 py-4 border-b border-gray-100">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-900 flex-shrink-0">
            <i className="ri-file-shield-2-line text-sm text-[#00cfff]"></i>
          </div>
          <div>
            <h3 className="text-sm font-black text-gray-900 leading-snug">
              California LDA service agreement
            </h3>
            <p className="text-[11px] text-gray-500 leading-relaxed mt-1">
              Required before we begin any document preparation. You will receive a copy of the
              signed agreement by email.
            </p>
          </div>
        </div>
      </div>

      <div className="px-5 py-4 flex flex-col gap-4">
        {/* Registered provider */}
        <div className="rounded-lg bg-[#f7fdff] border border-[#00cfff]/25 px-4 py-3">
          <p className="text-[10px] font-black tracking-widest uppercase text-gray-400 mb-1.5">
            Registered Legal Document Assistant
          </p>
          <p className="text-xs text-gray-800 leading-relaxed">
            <strong className="font-bold">{LDA_INFO.legalName}</strong> dba{' '}
            <strong className="font-bold">{LDA_INFO.tradeName}</strong>
            <br />
            Legal Document Assistant #{LDA_INFO.ldaNumber} · {LDA_INFO.county} · expires{' '}
            {LDA_INFO.expires}
            <br />
            {LDA_INFO.address} · {LDA_INFO.phone} · {LDA_INFO.email}
          </p>
          <p className="text-xs font-bold text-gray-900 leading-relaxed mt-2">
            {LDA_STATUTORY_DISCLAIMER}
          </p>
        </div>

        {/* Services and fee */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-lg border border-gray-100 px-4 py-3 min-w-0">
            <p className="text-[10px] font-black tracking-widest uppercase text-gray-400 mb-1">
              Services and scope
            </p>
            <p className="text-xs text-gray-700 leading-relaxed">
              Preparation of the {serviceName.toLowerCase()} documents you listed and directed us to
              prepare, under the <strong className="font-bold">{packageName}</strong> package, plus
              human quality review and filing assistance within that scope.
            </p>
          </div>
          <div className="rounded-lg border border-gray-100 px-4 py-3 min-w-0">
            <p className="text-[10px] font-black tracking-widest uppercase text-gray-400 mb-1">
              Service fee
            </p>
            <p className="text-lg font-black text-gray-900 leading-tight">{packagePrice}</p>
            <p className="text-[11px] text-gray-500 leading-relaxed mt-1">
              Flat fee for the agreed scope. Government filing fees and third-party costs are separate
              and paid by you directly unless the court waives them.
            </p>
          </div>
        </div>

        {/* Cancellation */}
        <div className="rounded-lg border border-gray-100 px-4 py-3">
          <p className="text-[10px] font-black tracking-widest uppercase text-gray-400 mb-1">
            Cancellation rights
          </p>
          <p className="text-xs text-gray-700 leading-relaxed">
            You may cancel this agreement at any time in writing to {LDA_INFO.email}. If you cancel
            before we begin preparing your documents, amounts paid for services not yet performed are
            refunded. Work already performed before cancellation is billed. Your full cancellation
            rights are set out in the agreement and disclosures provided to you.
          </p>
        </div>

        {/* Acknowledgments */}
        <div className="flex flex-col gap-2.5">
          <CheckRow checked={agreedDisclosures} onChange={onAgreedDisclosures}>
            {acknowledgments[0].label}
            <span className="text-red-500 ml-1">*</span>
          </CheckRow>
          <CheckRow checked={agreedFee} onChange={onAgreedFee}>
            {acknowledgments[1].label}
            <span className="text-red-500 ml-1">*</span>
          </CheckRow>
          <CheckRow checked={agreedCancellation} onChange={onAgreedCancellation}>
            {acknowledgments[2].label}
            <span className="text-red-500 ml-1">*</span>
          </CheckRow>
          <CheckRow checked={agreedESign} onChange={onAgreedESign}>
            {acknowledgments[3].label}
            <span className="text-red-500 ml-1">*</span>
          </CheckRow>
        </div>

        {/* Signature */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="min-w-0">
            <label
              htmlFor="lda-signature"
              className="block text-xs font-semibold text-gray-700 mb-1.5"
            >
              Electronic signature — full name <span className="text-red-500">*</span>
            </label>
            <input
              id="lda-signature"
              type="text"
              value={signerName}
              onChange={(e) => onSignerNameChange(e.target.value)}
              placeholder="Type your full legal name"
              className="w-full box-border text-sm px-3.5 py-2.5 rounded-md border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
            />
          </div>
          <div className="min-w-0">
            <label
              htmlFor="lda-sign-date"
              className="block text-xs font-semibold text-gray-700 mb-1.5"
            >
              Date signed
            </label>
            <input
              id="lda-sign-date"
              type="date"
              value={signDate}
              onChange={(e) => onSignDateChange(e.target.value)}
              className="w-full box-border text-sm px-3.5 py-2.5 rounded-md border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-[#00cfff] transition-colors"
            />
          </div>
        </div>

        <p className="text-[10px] text-gray-400 leading-relaxed">
          We do not begin document preparation until this agreement is signed and payment is
          confirmed.
        </p>
      </div>
    </section>
  );
};

export default LdaContractBlock;