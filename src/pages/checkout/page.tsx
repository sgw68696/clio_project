import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';
import PlanSelector from './components/PlanSelector';
import OrderSummary from './components/OrderSummary';
import TalkToHuman from './components/TalkToHuman';
import CheckoutFaq from './components/CheckoutFaq';
import { CHECKOUT_PLANS } from './data';

type SubmitState = 'idle' | 'submitting' | 'success' | 'error';

const CheckoutPage = () => {
  const [searchParams] = useSearchParams();
  const planParam = searchParams.get('plan') ?? 'confident';

  const [selectedPlanId, setSelectedPlanId] = useState(
    CHECKOUT_PLANS.find((p) => p.id === planParam)?.id ?? 'confident'
  );
  const [agreed, setAgreed] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');

  // Payment field state
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardName, setCardName] = useState('');

  const selectedPlan = CHECKOUT_PLANS.find((p) => p.id === selectedPlanId) ?? CHECKOUT_PLANS[1];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Format card number with spaces
  const handleCardNumber = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    const formatted = digits.replace(/(.{4})/g, '$1 ').trim();
    setCardNumber(formatted);
  };

  // Format expiry MM/YY
  const handleExpiry = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      setExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setExpiry(digits);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!agreed) return;
    setSubmitState('submitting');

    const form = e.currentTarget;
    const data = new FormData(form);
    const body = new URLSearchParams();
    body.append('name', data.get('name') as string);
    body.append('email', data.get('email') as string);
    body.append('phone', data.get('phone') as string);
    body.append('plan', selectedPlan.name);
    body.append('plan_price', selectedPlan.priceDisplay);
    body.append('card_name', cardName);
    body.append('agreed_to_terms', agreed ? 'Yes' : 'No');

    try {
      await fetch('https://readdy.ai/api/form/d79irojll6jbq2vddoc0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      setSubmitState('success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitState('error');
    }
  };

  if (submitState === 'success') {
    return (
      <div className="min-h-screen flex flex-col bg-[#fafcff]">
        <Navbar />
        <main className="flex-1 pt-[88px] flex items-center justify-center px-6 py-20">
          <div className="max-w-md w-full text-center animate-fadeIn">
            <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-6">
              <i className="ri-check-double-line text-4xl text-emerald-500"></i>
            </div>
            <h1 className="text-2xl font-black text-gray-900 mb-3">You&apos;re all set!</h1>
            <p className="text-base text-gray-500 leading-relaxed mb-2">
              Thank you for choosing The Legal Document Genie. We&apos;ve received your order for the{' '}
              <strong className="text-gray-800">{selectedPlan.name} Plan</strong>.
            </p>
            <p className="text-sm text-gray-400 leading-relaxed mb-8">
              A confirmation email is on its way. Your case coordinator will reach out within 1 business day to get started.
            </p>
            <div className="bg-gray-50 rounded-xl p-5 text-left mb-8 border border-gray-100">
              <p className="text-xs font-black text-gray-500 uppercase tracking-wide mb-3">What happens next</p>
              {[
                'Check your email for a confirmation receipt',
                'Your case coordinator will contact you within 1 business day',
                'You\'ll complete a short intake form with your details',
                'We prepare your documents and send them for your review',
              ].map((step, i) => (
                <div key={i} className="flex items-start gap-3 mb-3 last:mb-0">
                  <span className="w-5 h-5 rounded-full bg-[#00cfff]/20 text-[#00cfff] text-xs font-black flex items-center justify-center flex-shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <p className="text-sm text-gray-600 leading-snug">{step}</p>
                </div>
              ))}
            </div>
            <Link
              to="/"
              className="inline-block bg-gray-900 text-white font-black text-sm px-8 py-3.5 rounded-lg whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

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
              to="/divorce-assistant"
              className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 cursor-pointer transition-colors mb-6 whitespace-nowrap w-fit"
            >
              <i className="ri-arrow-left-line"></i>
              Back to assistant
            </Link>
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-2">Complete Your Order</h1>
            <p className="text-sm text-gray-500 leading-relaxed">
              You&apos;re one step away from getting your divorce documents handled. Fill in your details below and we&apos;ll take it from here.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-10 items-start">
            {/* LEFT — Form */}
            <div>
              <form data-readdy-form onSubmit={handleSubmit} className="flex flex-col gap-8">

                {/* Plan selection */}
                <div>
                  <h2 className="text-base font-black text-gray-900 mb-1">Choose your plan</h2>
                  <p className="text-xs text-gray-400 mb-4">You can change this at any time before we begin.</p>
                  <PlanSelector
                    plans={CHECKOUT_PLANS}
                    selectedId={selectedPlanId}
                    onSelect={setSelectedPlanId}
                  />
                </div>

                {/* Divider */}
                <div className="border-t border-gray-100" />

                {/* Personal info */}
                <div>
                  <h2 className="text-base font-black text-gray-900 mb-4">Your information</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Full Name</label>
                      <input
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
                        type="email"
                        name="email"
                        required
                        placeholder="jane@email.com"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Phone Number</label>
                      <input
                        type="tel"
                        name="phone"
                        placeholder="(555) 000-0000"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-gray-100" />

                {/* Payment */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-black text-gray-900">Payment details</h2>
                    <div className="flex items-center gap-2">
                      {['ri-visa-line', 'ri-mastercard-line', 'ri-bank-card-line'].map((icon) => (
                        <div key={icon} className="w-8 h-5 flex items-center justify-center bg-gray-100 rounded">
                          <i className={`${icon} text-gray-500 text-xs`}></i>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    {/* Card number */}
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Card Number</label>
                      <div className="relative">
                        <input
                          type="text"
                          name="card_number_display"
                          value={cardNumber}
                          onChange={(e) => handleCardNumber(e.target.value)}
                          placeholder="1234 5678 9012 3456"
                          maxLength={19}
                          className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white pr-12"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center">
                          <i className="ri-bank-card-line text-gray-300 text-lg"></i>
                        </div>
                      </div>
                    </div>

                    {/* Name on card */}
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Name on Card</label>
                      <input
                        type="text"
                        name="card_name"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="Jane Smith"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white"
                      />
                    </div>

                    {/* Expiry + CVV */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1.5">Expiry Date</label>
                        <input
                          type="text"
                          name="expiry"
                          value={expiry}
                          onChange={(e) => handleExpiry(e.target.value)}
                          placeholder="MM/YY"
                          maxLength={5}
                          className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                          CVV
                          <span className="ml-1 text-gray-300 font-normal">(3–4 digits)</span>
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            name="cvv"
                            value={cvv}
                            onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            placeholder="•••"
                            maxLength={4}
                            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:border-[#00cfff] transition-colors bg-white pr-10"
                          />
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center">
                            <i className="ri-question-line text-gray-300 text-sm"></i>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* BNPL note */}
                  <div className="mt-4 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 flex items-start gap-3">
                    <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="ri-calendar-check-line text-emerald-600 text-sm"></i>
                    </div>
                    <div>
                      <p className="text-xs font-black text-emerald-700">Buy Now, Pay Later available</p>
                      <p className="text-xs text-emerald-600 mt-0.5">
                        Split your payment into manageable monthly installments — {selectedPlan.bnpl}. Ask us about payment plans after checkout.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-gray-100" />

                {/* Guarantee badge */}
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <i className="ri-shield-star-line text-emerald-600 text-base"></i>
                  </div>
                  <div>
                    <p className="text-sm font-black text-emerald-800">7-Day Money-Back Guarantee</p>
                    <p className="text-xs text-emerald-600 mt-0.5 leading-relaxed">
                      Not satisfied with our service? Contact us within 7 days for a full refund. No questions asked. We only ask that you let us know how we can improve.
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
                    {!agreed && submitState === 'error' && (
                      <p className="text-xs text-red-500 mt-2 ml-8">Please check this box to continue.</p>
                    )}
                  </div>
                </div>

                {/* Submit */}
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
                      Processing...
                    </span>
                  ) : (
                    <>Complete Order — {selectedPlan.priceDisplay}</>
                  )}
                </button>

                {submitState === 'error' && (
                  <p className="text-sm text-red-500 text-center -mt-4">
                    Something went wrong. Please try again or contact us directly.
                  </p>
                )}

                <p className="text-xs text-gray-400 text-center leading-relaxed -mt-4">
                  By completing your order, you agree to our{' '}
                  <a href="/terms-and-conditions" className="underline hover:text-gray-600 cursor-pointer">Terms of Service</a>{' '}
                  and{' '}
                  <a href="/privacy-policy" className="underline hover:text-gray-600 cursor-pointer">Privacy Policy</a>.
                </p>
              </form>
            </div>

            {/* RIGHT — Order summary */}
            <div>
              <OrderSummary plan={selectedPlan} />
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

export default CheckoutPage;
