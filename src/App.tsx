import { BrowserRouter } from "react-router-dom";
import { AppRoutes } from "./router";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18n";
import { CartProvider } from "@/hooks/useCart";
import { AuthProvider } from "@/lib/auth-context";
import CartDrawer from "@/components/feature/CartDrawer";
import CookieConsent from "@/components/feature/CookieConsent";
import GenieWidget from "@/components/feature/genie/GenieWidget";

function App() {
  return (
    <I18nextProvider i18n={i18n}>
      <AuthProvider>
        <BrowserRouter basename={__BASE_PATH__}>
          <CartProvider>
            <AppRoutes />
            <CartDrawer />
            <CookieConsent />
            <GenieWidget />
          </CartProvider>
        </BrowserRouter>
      </AuthProvider>
    </I18nextProvider>
  );
}

export default App;
