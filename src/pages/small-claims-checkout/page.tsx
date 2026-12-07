import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import TalkToHuman from '@/pages/checkout/components/TalkToHuman';
import CheckoutFaq from '@/pages/checkout/components/CheckoutFaq';
import { useAuth } from '@/hooks/useAuth';
import { checkoutGenieIdGuard, handleCheckoutGuard, shopifyAuthHeaders } from '@/lib/genie-checkout';

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL as string;

const SMALL_CLAIMS_VARIANT_ID = 'gid://shopify/ProductVariant/52711107625279';

type SubmitState = 'idle' | 'submitting' | 'error';

const SmallClaimsCheckoutPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [agreed, setAgreed] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!agreed) return;

    const name = nameRef.current?.value?.trim() ?? '';
    const email = emailRef.current?.value?.trim() ?? '';
    const phone = phoneRef.current?.value?.trim() ?? '';

    if (!name || !email) {
      setErrorMsg('Please fill in your name and email.');
      return;
    }

    setSubmitState('submitting');
    setErrorMsg('');

    try {
      // Path 2 gate: the purchase must be tied to a Genie account at aal2 so
      // the order carries a unique genie_id. Anonymous buyers go to signup/log
      // in first and aal1 buyers go through the MFA gate; then they are
      // returned here afterwards.
      const currentUrl = window.location.pathname + window.location.search;
      const guard = await checkoutGenieIdGuard(user, currentUrl);
      if (guard.ok === false) {
        if (handleCheckoutGuard(guard, currentUrl, navigate)) {
          return;
        }
        setSubmitState('idle');
        setErrorMsg(
          'Your account is not fully set up yet. Please contact us before completing checkout.'
        );
        return;
      }

      const attributes = [
        { key: 'genie_id', value: guard.genieId },
        { key: 'Customer Name', value: name },
        { key: 'Email', value: email },
      ];
      if (phone) attributes.push({ key: 'Phone', value: phone });

      const res = await fetch(
        `${SUPABASE_URL}/functions/v1/shopify-store-products?action=createCart`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...await shopifyAuthHeaders() },
          body: JSON.stringify({
            lines: [
              {
                merchandiseId: SMALL_CLAIMS_VARIANT_ID,
                quantity: 1,
                attributes,
              },
            ],
            attributes,
          }),
        }
      );

      const data = await res.json();
      const checkoutUrl = data?.cart?.checkoutUrl;

      if (!checkoutUrl) throw new Error('Could not create Shopify checkout. Please try again.');

      window.location.href = checkoutUrl;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setErrorMsg(msg);
      setSubmitState('error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafcff]">
      <Navbar />

      <main className="flex-1 pt-[88px]">
        {/* Top trust bar */}
        <div className="w-full bg-[#00cfff]/10 border-b border-[#00cfff]/20 px-6 py-3 flex items-center justify-center gap-6 flex-wrap">
          {[
            { icon: 'ri-lock-2-line', text: 'Secure checkout' },
            { icon: 'ri-shield-check-line', text: 'Licensed LDA #2018007072' },
            { icon: 'ri-customer-service-2-line', text: 'Support included' },
          ].map((b) => (
            <span key={b.text} className="flex items-center gap-1.5 text-xs text-gray-600 font-medium whitespace-nowrap">
              <i className={`${b.icon} text-[#00cfff]`}></i>
              {b.text}
            </span>
          ))}
        </div>

        <div className="max-w-5xl mx-auto px-6 py-10 md:py-14">
          {/* Page header */}
          <div className="mb-10">
            <Link
              to="/small-claims"
              className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 cursor-pointer transition-colors mb-6 whitespace-nowrap w-fit"
            >
              <i className="ri-arrow-left-line"></i>
              Back to Small Claims
            </Link>
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-2">Complete Your Order</h1>
            <p className="text-sm text-gray-500 leading-relaxed">
              You&apos;re one step away from getting your case filed correctly. Fill in your details — you&apos;ll complete payment securely via Shopify.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-10 items-start">
            {/* LEFT — Form */}
            <div>
              <form onSubmit={handleSubmit} className="flex flex-col gap-8">

                {/* Order info banner */}
                <div className="bg-gray-900 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-black text-[#00cfff] uppercase tracking-widest mb-0.5">Selected Service</p>
                    <p className="text-base font-black text-white">Small Claims — Genie Take This Off My Hands</p>
                    <p className="text-xs text-white/50 mt-0.5">Complete document preparation &amp; filing</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-2xl font-black text-white">$349</p>
                    <p className="text-xs text-white/40">one-time</p>
                  </div>
                </div>

                <div className="border-t border-gray-100" />

                {/* Personal info */}
                <div>
                  <h2 className="text-base font-black text-gray-900 mb-1">Your information</h2>
                  <p className="text-xs text-gray-400 mb-4">Where should we send your case details?</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Full Name</label>
                      <input
                        ref={nameRef}
                        type="text"
                        name="name"
                        required
                        placeholder="Jane Smith"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Email Address</label>
                      <input
                        ref={emailRef}
                        type="email"
                        name="email"
                        required
                        placeholder="jane@email.com"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Phone Number <span className="text-gray-300 font-normal">(optional)</span></label>
                      <input
                        ref={phoneRef}
                        type="tel"
                        name="phone"
                        placeholder="(555) 000-0000"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-100" />

                {/* Shopify payment note */}
                <div className="bg-gray-50 border border-gray-100 rounded-xl px-5 py-4 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center flex-shrink-0">
                    <i className="ri-secure-payment-line text-gray-700 text-lg"></i>
                  </div>
                  <div>
                    <p className="text-sm font-black text-gray-800 mb-1">Secure payment via Shopify</p>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      After clicking the button below, you&apos;ll be taken to our secure Shopify checkout to complete payment. Accepts all major cards, Shop Pay, Apple Pay, and BNPL options.
                    </p>
                  </div>
                </div>

                {/* Post-payment note */}
                <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 flex items-start gap-3">
                  <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <i className="ri-information-line text-gray-400 text-sm"></i>
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    After checkout, you&apos;ll answer a few simple questions so we can prepare everything correctly for your case.
                  </p>
                </div>

                {/* BNPL note */}
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 flex items-start gap-3">
                  <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <i className="ri-calendar-check-line text-emerald-600 text-sm"></i>
                  </div>
                  <div>
                    <p className="text-xs font-black text-emerald-700">Buy Now, Pay Later available</p>
                    <p className="text-xs text-emerald-600 mt-0.5">
                      Split into installments — as low as $29/mo with Shop Pay, Klarna, or Affirm.
                    </p>
                  </div>
                </div>

                <div className="border-t border-gray-100" />

                {/* Guarantee badge */}
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <i className="ri-shield-star-line text-emerald-600 text-base"></i>
                  </div>
                  <div>
                    <p className="text-sm font-black text-emerald-800">If anything is incorrect, we fix it at no cost.</p>
                    <p className="text-xs text-emerald-600 mt-0.5 leading-relaxed">
                      We stand behind every document we prepare. If there&apos;s an error, we correct it — no questions asked.
                    </p>
                  </div>
                </div>

                {/* Clickwrap disclaimer + checkbox */}
                <div className="flex flex-col gap-4">
                  {/* Display text */}
                  <div className="p-5 bg-gray-50 rounded-xl border border-gray-100">
                    <p className="text-xs text-gray-500 leading-relaxed">
                      By placing your order, you agree to our{' '}
                      <a href="/terms-and-conditions" className="underline font-semibold text-gray-700 hover:text-gray-900 cursor-pointer">Terms of Service</a>{' '}
                      and acknowledge that The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072), not a law firm, and does not provide legal advice.
                    </p>
                  </div>

                  {/* Required checkbox */}
                  <div>
                    <label className="flex items-start gap-3 cursor-pointer group">
                      <button
                        type="button"
                        onClick={() => setAgreed(!agreed)}
                        className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors cursor-pointer ${
                          agreed ? 'bg-[#00cfff] border-[#00cfff]' : 'bg-white border-gray-300 group-hover:border-gray-400'
                        }`}
                      >
                        {agreed && <i className="ri-check-line text-white text-xs font-black"></i>}
                      </button>
                      <span className="text-sm text-gray-600 leading-relaxed">
                        I understand The Legal Document Genie prepares legal documents only. I am representing myself and have selected my own documents. No attorney-client relationship is created by this purchase.
                      </span>
                    </label>
                  </div>
                </div>

                {/* Error message */}
                {errorMsg && (
                  <p className="text-sm text-red-500 text-center -mt-4">{errorMsg}</p>
                )}

                {/* Submit — launches Shopify */}
                <button
                  type="submit"
                  disabled={!agreed || submitState === 'submitting'}
                  className={`w-full py-4 rounded-xl font-black text-base whitespace-nowrap cursor-pointer transition-all ${
                    agreed
                      ? 'bg-gray-900 text-white hover:bg-gray-800'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {submitState === 'submitting' ? (
                    <span className="flex items-center justify-center gap-2">
                      <i className="ri-loader-4-line animate-spin"></i>
                      Preparing your checkout...
                    </span>
                  ) : (
                    'Proceed to Secure Checkout — $349'
                  )}
                </button>

                {submitState === 'error' && (
                  <p className="text-sm text-red-500 text-center -mt-4">
                    {errorMsg || 'Something went wrong. Please try again or'}{' '}
                    <a href="/contact" className="underline cursor-pointer">contact us directly</a>.
                  </p>
                )}

                <p className="text-xs text-gray-400 text-center leading-relaxed -mt-4">
                  You&apos;ll be redirected to Shopify to complete payment securely. By proceeding, you agree to our{' '}
                  <a href="/terms-and-conditions" className="underline hover:text-gray-600 cursor-pointer">Terms &amp; Conditions</a>{' '}
                  and{' '}
                  <a href="/privacy-policy" className="underline hover:text-gray-600 cursor-pointer">Privacy Policy</a>.
                </p>
              </form>
            </div>

            {/* RIGHT — Order summary */}
            <div>
              <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden sticky top-[108px]">
                {/* Header */}
                <div className="bg-gray-900 px-6 py-5">
                  <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-1">Order Summary</p>
                  <h3 className="text-xl font-black text-white">Small Claims — Genie Take This Off My Hands</h3>
                  <p className="text-sm text-white/60 mt-0.5">Complete document preparation &amp; filing</p>
                </div>

                {/* Price */}
                <div className="px-6 py-5 border-b border-gray-100">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-xs text-gray-400 mb-1">Total (one-time, flat rate)</p>
                      <p className="text-3xl font-black text-gray-900">$349</p>
                    </div>
                    <div className="text-right">
                      <div className="bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">
                        <p className="text-xs font-black text-emerald-700">BNPL Available</p>
                        <p className="text-sm font-black text-emerald-600">~$29/mo</p>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-3 leading-relaxed">
                    We prepare and review your documents so everything is filed correctly the first time — no delays, no guesswork.
                  </p>
                </div>

                {/* Benefits */}
                <div className="px-6 py-5">
                  <p className="text-xs font-black text-gray-500 uppercase tracking-wide mb-4">What&apos;s included</p>
                  <ul className="flex flex-col gap-4">
                    {[
                      { icon: 'ri-file-text-line', label: 'All required court documents', detail: "Plaintiff's Claim, Proof of Service, and all supporting forms" },
                      { icon: 'ri-search-eye-line', label: 'Reviewed by licensed LDA professionals', detail: 'Every document checked for accuracy before delivery' },
                      { icon: 'ri-building-2-line', label: 'Filed correctly — no delays or rejection', detail: 'We ensure everything meets California court requirements' },
                      { icon: 'ri-timer-line', label: '48-hour turnaround', detail: 'Documents ready within 48 hours of your completed intake' },
                    ].map((b) => (
                      <li key={b.label} className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#00cfff]/10 flex items-center justify-center flex-shrink-0">
                          <i className={`${b.icon} text-sm text-[#00cfff]`}></i>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800 leading-snug">{b.label}</p>
                          <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{b.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Trust badges */}
                <div className="px-6 pb-6">
                  <div className="bg-gray-50 rounded-xl p-4 flex flex-col gap-2.5">
                    {[
                      { icon: 'ri-shield-check-line', text: 'Licensed & Bonded LDA #2018007072' },
                      { icon: 'ri-lock-2-line', text: 'Secure checkout via Shopify' },
                      { icon: 'ri-government-line', text: 'California Courts standard forms only' },
                      { icon: 'ri-tools-line', text: 'If incorrect, we fix it at no cost', highlight: true },
                    ].map((badge) => (
                      <div key={badge.text} className="flex items-center gap-2.5">
                        <div className={`w-5 h-5 flex items-center justify-center flex-shrink-0 ${badge.highlight ? 'bg-emerald-100 rounded-full' : ''}`}>
                          <i className={`${badge.icon} text-sm ${badge.highlight ? 'text-emerald-600' : 'text-[#00cfff]'}`}></i>
                        </div>
                        <p className={`text-xs leading-snug ${badge.highlight ? 'text-emerald-700 font-semibold' : 'text-gray-500'}`}>{badge.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* FAQ section */}
        <div className="border-t border-gray-100 mt-10">
          <CheckoutFaq />
        </div>
      </main>

      <Footer />
      <TalkToHuman />
    </div>
  );
};

export default SmallClaimsCheckoutPage;
