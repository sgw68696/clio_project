import { useEffect } from "react";
import { BrowserRouter, useLocation, useNavigate } from "react-router-dom";
import { AppRoutes } from "./router";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18n";
import { CartProvider } from "@/hooks/useCart";
import { AuthProvider } from "@/lib/auth-context";
import { useAuth } from "@/hooks/useAuth";
import {
  getPendingCheckout,
  clearPendingCheckout,
  getPersistedCartLines,
  clearPersistedCart,
  createGenieCart,
} from "@/lib/genie-checkout";
import CartDrawer from "@/components/feature/CartDrawer";
import CookieConsent from "@/components/feature/CookieConsent";
import GenieWidget from "@/components/feature/genie/GenieWidget";
import { NotificationProvider } from "@/components/notifications/NotificationProvider";
import NotificationToasts from "@/components/notifications/NotificationToast";

function PendingCheckoutResume() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) return;
    const path = location.pathname;
    if (path.startsWith("/client") || path.startsWith("/admin")) return;

    const pending = getPendingCheckout();
    if (!pending) return;

    // Cart-based checkout (e.g. CartDrawer from the home pricing cards):
    // the visitor was mid-purchase when sent to signup. After login, re-run
    // the Shopify checkout with the persisted cart lines and go straight to
    // the checkout URL instead of dropping them back on the public page.
    if (pending.kind === "cart") {
      clearPendingCheckout();
      const lines = getPersistedCartLines();

      if (lines.length === 0) {
        if (pending.url !== path) navigate(pending.url, { replace: true });
        return;
      }

      let cancelled = false;
      void (async () => {
        const result = await createGenieCart({
          user,
          currentUrl: pending.url,
          // Preserve the 'cart' resume kind so the guard re-stashes this exact
          // checkout (not a plain 'page') when it has to detour to MFA.
          kind: 'cart',
          lines: lines.map((l) => ({
            merchandiseId: l.variantId,
            quantity: l.quantity,
          })),
        });
        if (cancelled) return;
        if (result.ok === true) {
          clearPersistedCart();
          window.location.href = result.checkoutUrl;
          return;
        }
        // Session at aal1: guard re-stashed the pending 'cart' checkout, so it
        // survives for PendingCheckoutResume after MFA completes. Route to the
        // gate with `next` = the resume page (where the cart re-creation runs).
        if (result.reason === 'mfa-required') {
          const mfaPath = result.gate === 'setup' ? 'setup' : 'verify';
          navigate(
            `/client/mfa/${mfaPath}?next=${encodeURIComponent(pending.url)}`,
            { replace: true }
          );
          return;
        }
        if (pending.url !== path) navigate(pending.url, { replace: true });
      })();

      return () => {
        cancelled = true;
      };
    }

    // Page-based resume: hop back to where the user was shopping.
    clearPendingCheckout();
    if (pending.url !== path) {
      navigate(pending.url, { replace: true });
    }
  }, [loading, user, location.pathname, navigate]);

  return null;
}

function App() {
  return (
    <I18nextProvider i18n={i18n}>
      <AuthProvider>
        <BrowserRouter basename={__BASE_PATH__}>
          <CartProvider>
            <NotificationProvider>
              <PendingCheckoutResume />
              <AppRoutes />
              <CartDrawer />
              <CookieConsent />
              <GenieWidget />
              <NotificationToasts />
            </NotificationProvider>
          </CartProvider>
        </BrowserRouter>
      </AuthProvider>
    </I18nextProvider>
  );
}

export default App;
