import { useState, useEffect } from 'react';
import { useCart } from '@/hooks/useCart';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { checkoutGenieIdGuard, handleCheckoutGuard, shopifyAuthHeaders } from '@/lib/genie-checkout';

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL;

const formatPrice = (amount: number, currencyCode = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: currencyCode }).format(amount);

const CartDrawer = () => {
  const { items, isOpen, closeCart, removeItem, updateQty, totalCount, totalPrice, clearCart } = useCart();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setCheckingOut(true);
    setCheckoutError(null);
    try {
      // Path 2 gate: checkout requires a fully verified (aal2) Genie account so
      // the order carries a unique genie_id. Anonymous buyers go to signup and
      // aal1 buyers get routed to the MFA gate first.
      const currentUrl = window.location.pathname + window.location.search;
      const guard = await checkoutGenieIdGuard(
        user,
        currentUrl,
        'cart'
      );
      if (guard.ok === false) {
        if (handleCheckoutGuard(guard, currentUrl, navigate)) {
          return;
        }
        setCheckoutError('Your account is not fully set up yet. Please contact us before checkout.');
        return;
      }

      const genieAttribute = { key: 'genie_id', value: guard.genieId };

      // Per-item attributes (e.g. Case Type / Selected Package) ride on their
      // own line; cart-level attributes are the deduped union across items so
      // Make can read them off the order. Items without attributes produce a
      // payload identical to the genie_id-only payload used before.
      const lines = items.map(item => ({
        merchandiseId: item.variantId,
        quantity: item.quantity,
        attributes: [genieAttribute, ...(item.attributes ?? [])],
      }));

      const mergedAttributes: { key: string; value: string }[] = [genieAttribute];
      for (const item of items) {
        for (const attr of item.attributes ?? []) {
          if (!mergedAttributes.some(a => a.key === attr.key)) {
            mergedAttributes.push(attr);
          }
        }
      }

      const res = await fetch(
        `${SUPABASE_URL}/functions/v1/shopify-store-products?action=createCart`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...await shopifyAuthHeaders() },
          body: JSON.stringify({ lines, attributes: mergedAttributes }),
        }
      );

      const data = await res.json();

      if (data.userErrors && data.userErrors.length > 0) {
        setCheckoutError(data.userErrors[0].message);
        return;
      }

      const checkoutUrl = data.cart?.checkoutUrl;
      if (!checkoutUrl) {
        setCheckoutError('Could not create checkout. Please try again.');
        return;
      }

      clearCart();
      closeCart();
      window.open(checkoutUrl, '_blank');
    } catch {
      setCheckoutError('Something went wrong. Please try again.');
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/40 z-[60] transition-opacity duration-300 ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={closeCart}
      />

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white z-[70] flex flex-col transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-[#00cfff]">
          <div className="flex items-center gap-2">
            <i className="ri-shopping-cart-2-line text-xl text-gray-900"></i>
            <h2 className="text-base font-black text-gray-900">Your Cart</h2>
            {totalCount > 0 && (
              <span className="bg-gray-900 text-white text-xs font-bold px-2 py-0.5 rounded-full">{totalCount}</span>
            )}
          </div>
          <button
            onClick={closeCart}
            className="w-8 h-8 flex items-center justify-center cursor-pointer text-gray-900 hover:text-black transition-colors"
          >
            <i className="ri-close-line text-xl"></i>
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
              <div className="w-16 h-16 flex items-center justify-center bg-gray-50 rounded-full">
                <i className="ri-shopping-cart-2-line text-3xl text-gray-300"></i>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-700 mb-1">Your cart is empty</p>
                <p className="text-xs text-gray-400">Add some legal documents to get started</p>
              </div>
              <Link
                to="/store"
                onClick={closeCart}
                className="mt-2 px-6 py-2.5 bg-[#00cfff] text-gray-900 font-bold text-sm whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors"
                style={{ borderRadius: '0' }}
              >
                Browse Store
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {items.map(item => (
                <div key={item.variantId} className="flex gap-3 py-4 border-b border-gray-50">
                  {/* Image */}
                  <div className="w-16 h-16 flex-shrink-0 bg-gray-50 rounded-md overflow-hidden">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover object-top" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <i className="ri-file-text-line text-2xl text-gray-300"></i>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-gray-900 leading-snug mb-0.5 truncate">{item.title}</p>
                    {item.variantTitle && item.variantTitle !== 'Default Title' && (
                      <p className="text-xs text-gray-400 mb-1">{item.variantTitle}</p>
                    )}
                    <p className="text-sm font-black text-gray-900">
                      {formatPrice(parseFloat(item.price) * item.quantity, item.currencyCode)}
                    </p>
                  </div>

                  {/* Qty + Remove */}
                  <div className="flex flex-col items-end gap-2">
                    <button
                      onClick={() => removeItem(item.variantId)}
                      className="w-6 h-6 flex items-center justify-center cursor-pointer text-gray-300 hover:text-red-400 transition-colors"
                    >
                      <i className="ri-delete-bin-line text-sm"></i>
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateQty(item.variantId, item.quantity - 1)}
                        className="w-6 h-6 flex items-center justify-center border border-gray-200 rounded cursor-pointer hover:border-gray-400 text-gray-600 text-xs"
                      >
                        <i className="ri-subtract-line"></i>
                      </button>
                      <span className="text-xs font-bold text-gray-900 w-5 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(item.variantId, item.quantity + 1)}
                        className="w-6 h-6 flex items-center justify-center border border-gray-200 rounded cursor-pointer hover:border-gray-400 text-gray-600 text-xs"
                      >
                        <i className="ri-add-line"></i>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-gray-100 bg-white">
            {checkoutError && (
              <p className="text-xs text-red-500 mb-3 text-center">{checkoutError}</p>
            )}
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-gray-600">Subtotal</span>
              <span className="text-lg font-black text-gray-900">
                {formatPrice(totalPrice, items[0]?.currencyCode || 'USD')}
              </span>
            </div>
            <button
              onClick={handleCheckout}
              disabled={checkingOut}
              className="w-full bg-black text-white font-bold text-sm py-4 whitespace-nowrap cursor-pointer hover:bg-gray-900 transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{ borderRadius: '0' }}
            >
              {checkingOut ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Creating Checkout...
                </>
              ) : (
                <>
                  <i className="ri-secure-payment-line"></i>
                  Checkout Securely
                </>
              )}
            </button>
            <p className="text-xs text-gray-400 text-center mt-3">
              Taxes and shipping calculated at checkout
            </p>
          </div>
        )}
      </div>
    </>
  );
};

export default CartDrawer;
