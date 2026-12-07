import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { checkoutGenieIdGuard, createGenieCart, handleCheckoutGuard } from '@/lib/genie-checkout';

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL;

const SmallClaimsUpsellPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [buying, setBuying] = useState(false);
  const [buyError, setBuyError] = useState('');
  const [declined, setDeclined] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAccept = async () => {
    setBuying(true);
    setBuyError('');
    const currentUrl = window.location.pathname + window.location.search;

    try {
      // Fetch products and find Small Claims — Genie VIP ($449) product
      const productsRes = await fetch(`${SUPABASE_URL}/functions/v1/shopify-store-products`);
      const productsData = await productsRes.json();
      const products: Array<{
        id: string;
        title: string;
        tags: string[];
        productType: string;
        priceRange: { minVariantPrice: { amount: string } };
        variants: { edges: { node: { id: string } }[] };
      }> = productsData.products || [];

      const target = products.find((p) => {
        const price = parseFloat(p.priceRange.minVariantPrice.amount);
        const title = p.title.toLowerCase();
        const tags = p.tags.map((t: string) => t.toLowerCase());
        const type = (p.productType || '').toLowerCase();
        return (
          Math.abs(price - 449) < 1 &&
          (title.includes('small claim') || tags.some((t: string) => t.includes('small claim')) || type.includes('small claim'))
        );
      });

      const variantId = target?.variants?.edges?.[0]?.node?.id;

      if (variantId) {
        const result = await createGenieCart({
          user,
          currentUrl,
          lines: [
            {
              merchandiseId: variantId,
              attributes: [{ key: 'Case Type', value: 'Small Claims' }],
            },
          ],
          attributes: [
            { key: 'Case Type', value: 'Small Claims' },
            { key: 'Selected Package', value: 'Small Claims — Genie VIP' },
          ],
        });
        if (result.ok === true) {
          window.location.href = result.checkoutUrl;
          return;
        }
        if (result.reason === 'login') {
          navigate('/client/signup', { replace: true });
          return;
        }
        if (result.reason === 'mfa-required') {
          const mfaPath = result.gate === 'setup' ? 'setup' : 'verify';
          navigate(`/client/mfa/${mfaPath}?next=${encodeURIComponent(currentUrl)}`, { replace: true });
          return;
        }
        if (result.reason === 'no-genie-id') {
          setBuyError('Your account is not fully set up yet. Please contact us before completing checkout.');
          return;
        }
        setBuyError(result.message);
        return;
      }

      // No matching product — gate, then best-effort fallback to the store.
      const guard = await checkoutGenieIdGuard(user, currentUrl);
      if (guard.ok === false) {
        if (handleCheckoutGuard(guard, currentUrl, navigate)) {
          return;
        }
        setBuyError('Your account is not fully set up yet. Please contact us before completing checkout.');
        return;
      }
      window.location.href = `https://puzzfn-jt.myshopify.com/collections/small-claims?genie_id=${guard.genieId}`;
    } catch {
      setBuyError('Something went wrong. Please try again.');
    } finally {
      setBuying(false);
    }
  };

  const handleDecline = () => {
    setDeclined(true);
    setTimeout(() => {
      navigate('/small-claims/confirmation');
    }, 800);
  };

  if (declined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafcff]">
        <div className="flex flex-col items-center gap-4 text-center">
          <i className="ri-loader-4-line animate-spin text-3xl text-gray-400"></i>
          <p className="text-sm text-gray-400">Taking you to your confirmation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafcff]">

      {/* Minimal header */}
      <header className="w-full border-b border-gray-100 bg-white">
        <div className="max-w-2xl mx-auto px-6 py-4 flex flex-col items-center gap-1">
          <Link to="/" className="flex items-center gap-2 cursor-pointer">
            <span className="text-base font-black text-gray-900 tracking-tight">The Legal Document Genie</span>
          </Link>
          <p className="text-xs text-gray-400 font-medium">One more thing before you go...</p>
        </div>
      </header>

      <main className="flex-1 flex items-start justify-center px-6 py-12 md:py-16">
        <div className="w-full max-w-xl">

          {/* Order confirmed badge */}
          <div className="flex items-center justify-center gap-2 mb-8">
            <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
              <i className="ri-check-line text-white text-xs font-black"></i>
            </div>
            <p className="text-sm font-semibold text-emerald-700">Your Small Claims — Genie Take This Off My Hands is confirmed</p>
          </div>

          {/* Main upsell card */}
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">

            {/* Urgency header */}
            <div className="bg-amber-50 border-b border-amber-100 px-6 py-3 flex items-center gap-2">
              <i className="ri-time-line text-amber-600 text-sm flex-shrink-0"></i>
              <p className="text-xs font-black text-amber-800">
                It&apos;s easier (and faster) to prepare this now while your case is fresh.
              </p>
            </div>

            <div className="px-6 pt-8 pb-6 flex flex-col gap-6">

              {/* Headline */}
              <div className="flex flex-col gap-3">
                <h1 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight">
                  Don&apos;t Stop Now — Make Sure You Actually Get Paid
                </h1>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Winning your case doesn&apos;t mean you&apos;ll collect the money. Many people win… and never get paid.
                </p>
                <p className="text-sm text-gray-600 leading-relaxed">
                  We prepare the exact legal documents needed to enforce your judgment and collect what you&apos;re owed — without confusion or delays.
                </p>
              </div>

              {/* Offer block */}
              <div className="bg-gray-900 rounded-2xl p-6 flex flex-col gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black tracking-widest uppercase text-white/40 mb-1">Add to your order</p>
                    <h2 className="text-xl font-black text-white leading-tight">Small Claims — Genie VIP</h2>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-3xl font-black text-white">$449</p>
                    <p className="text-xs text-white/50">flat fee</p>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  {[
                    'Wage garnishment documents',
                    'Bank levy forms',
                    'Enforcement paperwork',
                    'Step-by-step instructions',
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2.5 text-sm text-white/90">
                      <div className="w-4 h-4 flex items-center justify-center flex-shrink-0">
                        <i className="ri-check-line text-white font-black text-sm"></i>
                      </div>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-white/10 pt-4">
                  <button
                    onClick={handleAccept}
                    disabled={buying}
                    className="w-full bg-white text-gray-900 font-black py-4 rounded-xl text-base whitespace-nowrap cursor-pointer hover:bg-gray-100 transition-colors disabled:opacity-60"
                  >
                    {buying ? (
                      <span className="flex items-center justify-center gap-2">
                        <i className="ri-loader-4-line animate-spin"></i>
                        Processing...
                      </span>
                    ) : (
                      'Yes — Help Me Collect My Money →'
                    )}
                  </button>
                  {buyError && (
                    <p className="text-xs text-red-400 text-center mt-2">{buyError}</p>
                  )}
                  <p className="text-xs text-white/40 text-center mt-2">
                    No need to re-enter your payment info
                  </p>
                </div>
              </div>

              {/* Social proof */}
              <div className="flex items-start gap-3 bg-gray-50 rounded-xl px-4 py-3">
                <div className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-200 flex-shrink-0">
                  <i className="ri-user-line text-gray-500 text-sm"></i>
                </div>
                <div>
                  <p className="text-xs font-black text-gray-700 mb-0.5">P.O. — Stockton, CA</p>
                  <p className="text-xs text-gray-500 leading-relaxed italic">
                    &ldquo;I won my case but the defendant refused to pay. Small Claims — Genie VIP had the wage garnishment forms ready in 24 hours. Money was in my account within 30 days.&rdquo;
                  </p>
                </div>
              </div>

              {/* Decline */}
              <div className="flex flex-col items-center gap-2 pt-2">
                <button
                  onClick={handleDecline}
                  className="text-sm text-gray-400 hover:text-gray-600 cursor-pointer transition-colors underline whitespace-nowrap"
                >
                  I&apos;ll handle collection myself
                </button>
                <p className="text-xs text-gray-300 text-center">
                  You can always add this later if you need it
                </p>
              </div>
            </div>
          </div>

          {/* Trust strip */}
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
            {[
              { icon: 'ri-shield-check-line', text: 'Licensed LDA #2018007072' },
              { icon: 'ri-lock-2-line', text: 'Secure checkout' },
              { icon: 'ri-timer-line', text: '24-hr turnaround' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-1.5">
                <i className={`${item.icon} text-gray-400 text-sm`}></i>
                <p className="text-xs text-gray-400">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Minimal footer */}
      <footer className="w-full border-t border-gray-100 bg-white py-5 px-6">
        <div className="max-w-2xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-gray-400">
            &copy; {new Date().getFullYear()} The Legal Document Genie · LDA #2018007072
          </p>
          <div className="flex items-center gap-4">
            <a href="/privacy-policy" className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer">Privacy</a>
            <a href="/terms-and-conditions" className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default SmallClaimsUpsellPage;
