import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ChosenForm } from '@/components/feature/family-law/types';
import type { PackageResolution } from '@/hooks/useFamilyLawProducts';
import CheckoutProgress from '@/components/feature/family-law/CheckoutProgress';
import LdaContractBlock from '@/components/feature/family-law/LdaContractBlock';
import {
  DECISION_SOURCES,
  ADDITIONAL_FORMS_STATEMENT,
  FILING_FEES_STATEMENT,
} from '@/components/feature/family-law/packages';
import {
  AGREED_SCOPE_INCLUDED,
  AGREED_SCOPE_EXCLUDED,
  LDA_INFO,
} from '@/components/feature/family-law/lda';
import { useAuth } from '@/hooks/useAuth';
import {
  checkoutGenieIdGuard,
  createGenieCart,
  handleCheckoutGuard,
} from '@/lib/genie-checkout';
import {
  getLdaAgreementAcknowledgments,
  LDA_AGREEMENT_VERSION,
  submitLdaAgreementAcceptance,
  type LdaAgreementSnapshot,
} from '@/lib/lda-agreements';

const SKIP_PRICE_CHECK = import.meta.env.VITE_SKIP_PRICE_CHECK === 'true';
let priceSkipWarningEmitted = false;

interface FormSelectionModalProps {
  forms: ChosenForm[];
  serviceName: string;
  packageName: string;
  packagePrice: string;
  /** Discriminated resolution from useFamilyLawProducts.resolvePackage(). */
  resolution: PackageResolution;
  onClose: () => void;
  onEditList: () => void;
  /** Called when the user clicks Retry on a catalog error. */
  onRetry: () => void;
}

const money = (value: number) =>
  `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

const todayISO = () => new Date().toISOString().slice(0, 10);

const FormSelectionModal = ({
  forms,
  serviceName,
  packageName,
  packagePrice,
  resolution,
  onClose,
  onEditList,
  onRetry,
}: FormSelectionModalProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [sources, setSources] = useState<string[]>([]);
  const [agreedStatement, setAgreedStatement] = useState(false);
  const [agreedDisclosures, setAgreedDisclosures] = useState(false);
  const [agreedFee, setAgreedFee] = useState(false);
  const [agreedCancellation, setAgreedCancellation] = useState(false);
  const [agreedESign, setAgreedESign] = useState(false);
  const [signerName, setSignerName] = useState('');
  const [signDate, setSignDate] = useState(todayISO());
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const isMatched = resolution.status === 'matched';
  const isLoading = resolution.status === 'loading';
  const isCatalogError = resolution.status === 'error';
  const isNoMatch = resolution.status === 'no-match';

  const priceMismatch = isMatched && resolution.priceMismatch;
  const variantId = isMatched ? resolution.variant.id : null;
  const variantAmt = isMatched ? resolution.variantAmount : null;
  const priceCheckSkipped = SKIP_PRICE_CHECK && priceMismatch;
  const approvedAmount = Number(packagePrice.replace(/[^0-9.]/g, ''));

  // Block checkout when price mismatch; we don't allow auto-proceeding.
  const priceBlocksCheckout = priceMismatch && !priceCheckSkipped;

  useEffect(() => {
    if (!priceCheckSkipped || priceSkipWarningEmitted) return;
    priceSkipWarningEmitted = true;
    console.warn('[TEST MODE] Price check skipped for Shopify checkout', {
      approvedAmount,
      shopifyVariantPrice: variantAmt,
    });
  }, [priceCheckSkipped, approvedAmount, variantAmt]);

  const contractValid =
    agreedDisclosures &&
    agreedFee &&
    agreedCancellation &&
    agreedESign &&
    signerName.trim().length > 1 &&
    Boolean(signDate);

  const canCheckout =
    agreedStatement &&
    contractValid &&
    !submitting &&
    isMatched &&
    !priceBlocksCheckout;

  const toggleSource = (source: string) => {
    setSources((prev) =>
      prev.includes(source) ? prev.filter((item) => item !== source) : [...prev, source]
    );
  };

  const handleSubmit = async () => {
    if (!canCheckout || !variantId) return;

    // Guard: do not open the blank checkout window until the variant is confirmed.
    const checkoutWindow = window.open('about:blank', '_blank');
    if (!checkoutWindow) {
      setCheckoutError('Allow pop-ups to continue to secure checkout.');
      return;
    }

    setSubmitting(true);
    setCheckoutError(null);
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    const formsSelected = forms.map((form) => `${form.code}: ${form.name}`).join('; ');
    const signedAt = `${signDate} (electronic signature: ${signerName.trim()})`;
    const agreementSnapshot: LdaAgreementSnapshot = {
      service: serviceName,
      package: `${packageName} (${packagePrice})`,
      forms_selected: formsSelected,
      decision_source: sources.join(', '),
      sign_date: signDate,
      acknowledgments: getLdaAgreementAcknowledgments(packagePrice).map((item) => ({
        ...item,
        accepted: true,
      })),
    };

    const attributes = [
      { key: 'service', value: serviceName },
      { key: 'package', value: `${packageName} (${packagePrice})` },
      { key: 'forms_selected', value: formsSelected },
      { key: 'decision_source', value: sources.join(', ') },
      { key: 'acknowledgment_accepted', value: 'yes' },
      { key: 'lda_contract_signed', value: signedAt },
      { key: 'lda_agreement_version', value: LDA_AGREEMENT_VERSION },
      { key: 'lda_registration', value: `${LDA_INFO.legalName} — LDA #${LDA_INFO.ldaNumber}` },
      { key: 'client_name', value: signerName.trim() },
      { key: 'date', value: signDate },
    ];

    try {
      const guard = await checkoutGenieIdGuard(user ? { id: user.id } : null, currentUrl);
      if (!guard.ok) {
        checkoutWindow.close();
        if (!handleCheckoutGuard(guard, currentUrl, navigate)) {
          setCheckoutError('Your account is not fully set up yet. Please contact us before checkout.');
        }
        return;
      }

      const acceptanceId = await submitLdaAgreementAcceptance({
        agreementSnapshot,
        signerName: signerName.trim(),
      });

      try {
        sessionStorage.setItem(
          'lda_form_statement',
          JSON.stringify({
            service: serviceName,
            package: `${packageName} (${packagePrice})`,
            forms_selected: formsSelected,
            decision_source: sources.join(', '),
            acknowledgment_accepted: 'yes',
            lda_contract_signed: signedAt,
            client_name: signerName.trim(),
            date: signDate,
            lda_agreement_acceptance_id: acceptanceId,
          })
        );
      } catch {
        // sessionStorage is an optional browser-side convenience.
      }

      const result = await createGenieCart({
        user: user ? { id: user.id } : null,
        currentUrl,
        lines: [
          {
            merchandiseId: variantId,
            attributes: [
              { key: 'service', value: serviceName },
              { key: 'package', value: `${packageName} (${packagePrice})` },
              { key: 'forms_selected', value: formsSelected },
              { key: 'client_name', value: signerName.trim() },
              { key: 'lda_contract_signed', value: signedAt },
              { key: 'lda_agreement_acceptance_id', value: acceptanceId },
              { key: 'lda_agreement_version', value: LDA_AGREEMENT_VERSION },
            ],
          },
        ],
        attributes,
      });

      if (result.ok === false) {
        checkoutWindow.close();
        if (result.reason === 'login' || result.reason === 'mfa-required') {
          handleCheckoutGuard(
            result.reason === 'login'
              ? { ok: false, reason: 'login' }
              : { ok: false, reason: 'mfa-required', gate: result.gate ?? 'verify' },
            currentUrl,
            navigate
          );
        } else {
          setCheckoutError(result.message);
        }
        return;
      }

      onClose();
      checkoutWindow.location.href = result.checkoutUrl;
    } catch {
      checkoutWindow.close();
      setCheckoutError('Could not save your agreement or start checkout. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/50 px-4 py-8">
      <div className="w-full max-w-3xl rounded-lg bg-white">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-gray-100">
          <div>
            <p className="text-[11px] font-semibold tracking-widest text-[#009ab8] uppercase mb-1.5">
              Step 3 of 3 · Review &amp; Checkout
            </p>
            <h2 className="text-xl font-black text-gray-900 leading-snug">
              Review your order and sign your agreement
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review and checkout"
            className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-900 hover:bg-gray-50 cursor-pointer transition-colors flex-shrink-0"
          >
            <i className="ri-close-line text-lg"></i>
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-5">
          <CheckoutProgress active="checkout" compact />

          {/* ── Catalog state banners ─────────────────────────────────────── */}

          {isLoading && (
            <div className="rounded-md border border-[#00cfff]/30 bg-[#f7fdff] px-4 py-3 flex items-center gap-3">
              <span className="w-4 h-4 border-2 border-[#009ab8] border-t-transparent rounded-full animate-spin flex-shrink-0"></span>
              <p className="text-xs text-gray-600">Connecting to our packages&hellip;</p>
            </div>
          )}

          {isCatalogError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 flex flex-col gap-2">
              <p className="text-sm font-black text-red-700">We couldn&apos;t load pricing</p>
              <p className="text-xs text-red-600 leading-relaxed">
                {resolution.message || 'An error occurred while loading packages.'} Please try
                again or email{' '}
                <a
                  href={`mailto:${LDA_INFO.email}`}
                  className="underline hover:no-underline"
                >
                  {LDA_INFO.email}
                </a>{' '}
                and we will complete your order with you.
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="self-start bg-red-700 text-white text-xs font-black px-4 py-2 rounded-md hover:bg-red-800 transition-colors cursor-pointer mt-1"
              >
                Retry
              </button>
            </div>
          )}

          {isNoMatch && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm font-black text-amber-800 mb-1">Package not available online</p>
              <p className="text-xs text-amber-700 leading-relaxed">
                We could not connect this package to checkout right now. Please email{' '}
                <a
                  href={`mailto:${LDA_INFO.email}`}
                  className="underline hover:no-underline font-semibold"
                >
                  {LDA_INFO.email}
                </a>{' '}
                and we will complete your order with you directly.
              </p>
            </div>
          )}

          {/* ── Order summary ─────────────────────────────────────────────── */}
          <section className="rounded-xl border border-gray-200 bg-[#f7fdff] px-5 py-4">
            <p className="text-[10px] font-black tracking-widest uppercase text-gray-400 mb-3">
              Your order
            </p>
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <p className="text-[11px] font-bold text-[#009ab8] uppercase tracking-wider">
                  {serviceName}
                </p>
                <p className="text-base font-black text-gray-900 leading-snug">{packageName}</p>
                <p className="text-xs text-gray-500 leading-relaxed mt-1">
                  Complete document preparation and applicable filing assistance for the documents
                  listed below.
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-gray-900 leading-none">{packagePrice}</p>
                <p className="text-[10px] font-semibold text-gray-500 mt-1">one-time service fee</p>
              </div>
            </div>
          </section>

          {/* ── Documents ─────────────────────────────────────────────────── */}
          <section>
            <div className="flex items-center justify-between gap-3 mb-2">
              <h3 className="text-sm font-black text-gray-900">
                Documents you directed us to prepare ({forms.length})
              </h3>
              <button
                type="button"
                onClick={onEditList}
                className="text-xs font-semibold text-[#009ab8] hover:text-[#007d94] cursor-pointer whitespace-nowrap transition-colors"
              >
                Edit my list
              </button>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {forms.map((form) => (
                <li
                  key={form.id}
                  className="flex items-start gap-2 text-xs text-gray-700 leading-relaxed"
                >
                  <i className="ri-checkbox-circle-fill text-[#00cfff] text-sm flex-shrink-0 mt-0.5"></i>
                  <span>
                    {!form.isCustom && (
                      <strong className="font-bold text-gray-900">{form.code}</strong>
                    )}
                    {!form.isCustom && ' — '}
                    {form.name}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* ── Scope ─────────────────────────────────────────────────────── */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-gray-100 px-4 py-3 min-w-0">
              <p className="text-[10px] font-black tracking-widest uppercase text-gray-400 mb-2">
                Agreed scope includes
              </p>
              <ul className="flex flex-col gap-1.5">
                {AGREED_SCOPE_INCLUDED.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <i className="ri-check-line text-[#009ab8] text-[11px] mt-0.5 flex-shrink-0"></i>
                    <span className="text-[11px] text-gray-600 leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-gray-100 px-4 py-3 min-w-0">
              <p className="text-[10px] font-black tracking-widest uppercase text-gray-400 mb-2">
                Not included
              </p>
              <ul className="flex flex-col gap-1.5">
                {AGREED_SCOPE_EXCLUDED.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <i className="ri-subtract-line text-gray-400 text-[11px] mt-0.5 flex-shrink-0"></i>
                    <span className="text-[11px] text-gray-600 leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* ── Money disclosure ───────────────────────────────────────────── */}
          <section className="rounded-lg bg-gray-50 border border-gray-100 px-4 py-3 flex flex-col gap-2">
            <p className="text-[11px] text-gray-600 leading-relaxed">{FILING_FEES_STATEMENT}</p>
            <p className="text-[11px] text-gray-600 leading-relaxed">{ADDITIONAL_FORMS_STATEMENT}</p>
          </section>

          {/* ── Decision sources ───────────────────────────────────────────── */}
          <section>
            <h3 className="text-sm font-black text-gray-900 mb-2">
              How I decided which forms to use
            </h3>
            <div className="flex flex-wrap gap-2">
              {DECISION_SOURCES.map((source) => {
                const active = sources.includes(source);
                return (
                  <button
                    key={source}
                    type="button"
                    onClick={() => toggleSource(source)}
                    aria-pressed={active}
                    className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-md border whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#00cfff]/20 border-[#00cfff] text-gray-900'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-sm border-2 flex items-center justify-center ${
                        active ? 'bg-[#00cfff] border-[#00cfff]' : 'border-gray-300'
                      }`}
                    >
                      {active && <i className="ri-check-line text-white text-[9px] font-black"></i>}
                    </span>
                    {source}
                  </button>
                );
              })}
            </div>

            <label className="flex items-start gap-3 cursor-pointer mt-3 rounded-lg bg-[#fafcff] border border-gray-100 p-4">
              <input
                type="checkbox"
                checked={agreedStatement}
                onChange={(e) => setAgreedStatement(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#00cfff] cursor-pointer flex-shrink-0"
              />
              <span className="text-xs text-gray-700 leading-relaxed">
                I selected the forms listed above. The Legal Document Genie did not choose these
                forms for me, recommend them, or advise me about my legal rights. I understand that if
                I am unsure which forms I need, I may contact the court&apos;s Self Help Center or an
                independent attorney.
                <span className="text-red-500 ml-1">*</span>
              </span>
            </label>
          </section>

          {/* ── LDA contract ──────────────────────────────────────────────── */}
          <LdaContractBlock
            serviceName={serviceName}
            packageName={packageName}
            packagePrice={packagePrice}
            agreedFee={agreedFee}
            onAgreedFee={setAgreedFee}
            agreedDisclosures={agreedDisclosures}
            onAgreedDisclosures={setAgreedDisclosures}
            agreedCancellation={agreedCancellation}
            onAgreedCancellation={setAgreedCancellation}
            agreedESign={agreedESign}
            onAgreedESign={setAgreedESign}
            signerName={signerName}
            onSignerNameChange={setSignerName}
            signDate={signDate}
            onSignDateChange={setSignDate}
          />

          {checkoutError && (
            <p className="text-xs text-red-600 leading-relaxed bg-red-50 border border-red-100 rounded-md px-3 py-2">
              {checkoutError}
            </p>
          )}
        </div>

        {/* ── Footer ───────────────────────────────────────────────────────── */}
        <div className="px-6 pb-6 pt-4 border-t border-gray-100">
          {/* Price mismatch — block checkout */}
          {priceMismatch && !priceCheckSkipped && variantAmt !== null && (
            <div className="mb-3 rounded-md bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-start gap-2">
              <i className="ri-error-warning-line text-red-600 text-sm mt-0.5 flex-shrink-0"></i>
              <p className="text-[11px] leading-relaxed text-red-700">
                Our store currently lists this package at{' '}
                <strong className="font-bold">{money(variantAmt)}</strong>, but your agreed tier
                price is <strong className="font-bold">{packagePrice}</strong>. Automatic checkout is
                blocked until this is corrected. Please email{' '}
                <a
                  href={`mailto:${LDA_INFO.email}`}
                  className="underline hover:no-underline"
                >
                  {LDA_INFO.email}
                </a>{' '}
                before paying.
              </p>
            </div>
          )}

          {priceCheckSkipped && (
            <div className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2.5">
              <p className="text-[11px] leading-relaxed text-amber-800">
                TEST MODE: price check skipped. Shopify will charge its own price, not the price
                shown on the site.
              </p>
            </div>
          )}

          {/* Confirmed price (no mismatch) */}
          {isMatched && !priceMismatch && variantAmt !== null && (
            <p className="text-[11px] text-gray-500 text-center mb-2 leading-relaxed">
              Amount charged at secure checkout:{' '}
              <strong className="font-bold">{money(variantAmt)}</strong>
            </p>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canCheckout}
            className="w-full bg-gray-900 text-white font-black text-sm py-3.5 rounded-md whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                Loading packages&hellip;
              </>
            ) : submitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                Opening checkout&hellip;
              </>
            ) : (
              <>
                <i className="ri-secure-payment-line"></i>
                Continue to Secure Checkout
              </>
            )}
          </button>
          <p className="text-[11px] text-gray-400 text-center mt-2.5 leading-relaxed">
            Secure checkout is handled by Shopify. Your document list and signed agreement are saved
            to the order.
          </p>
        </div>
      </div>
    </div>
  );
};

export default FormSelectionModal;
