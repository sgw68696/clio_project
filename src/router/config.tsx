import type { RouteObject } from "react-router-dom";
import NotFound from "../pages/NotFound";
import Home from "../pages/home/page";
import ContactPage from "../pages/contact/page";
import FaqsPage from "../pages/faqs/page";
import AboutPage from "../pages/about/page";
import DivorcessPage from "../pages/divorces/page";
import EvictionsPage from "../pages/evictions/page";
import MediationsPage from "../pages/mediations/page";
import ServicesPage from "../pages/services/page";
import ComingSoonPage from "../pages/coming-soon/page";
import SmallClaimsPage from "../pages/small-claims/page";
import BusinessFormationPage from "../pages/business-formation/page";
import WhyUsPage from "../pages/why-us/page";
import WhatToExpectPage from "../pages/what-to-expect/page";
import WhatWeDoPage from "../pages/what-we-do/page";
import StorePage from "../pages/store/page";
import ProductDetailPage from "../pages/store/product/page";
import CategoryStorePage from "../pages/store/category/page";
import DivorceAssistantPage from "../pages/divorce-assistant/page";
import CheckoutPage from "../pages/checkout/page";
import OtherLegalServicesPage from "../pages/other-legal-services/page";
import EvictionAssistantPage from "../pages/eviction-assistant/page";
import EvictionQuizPage from "../pages/eviction-quiz/page";
import EvictionQuizConfirmationPage from "../pages/eviction-quiz-confirmation/page";
import DivorceConfirmationPage from "../pages/divorce-assistant-confirmation/page";
import RestrainingOrderPage from "../pages/restraining-order/page";
import RestrainingOrderConfirmationPage from "../pages/restraining-order-confirmation/page";
import ROQuizPage from "../pages/restraining-order-quiz/page";
import ROQuizConfirmationPage from "../pages/restraining-order-quiz-confirmation/page";
import PrivacyPolicyPage from "../pages/privacy-policy/page";
import TermsAndConditionsPage from "../pages/terms-and-conditions/page";
import DisclaimerPage from "../pages/disclaimer/page";
import SmallClaimsCheckoutPage from "../pages/small-claims-checkout/page";
import SmallClaimsUpsellPage from "../pages/small-claims-upsell/page";
import SmallClaimsConfirmationPage from "../pages/small-claims-confirmation/page";
import BusinessFormationCheckoutPage from "../pages/business-formation-checkout/page";
import CookiesPolicyPage from "../pages/cookies-policy/page";

const routes: RouteObject[] = [
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/store",
    element: <StorePage />,
  },
  {
    path: "/store/product/:id",
    element: <ProductDetailPage />,
  },
  {
    path: "/store/:category",
    element: <CategoryStorePage />,
  },
  {
    path: "/contact-us",
    element: <ContactPage />,
  },
  {
    path: "/faqs",
    element: <FaqsPage />,
  },
  {
    path: "/about-us",
    element: <AboutPage />,
  },
  {
    path: "/divorces",
    element: <DivorcessPage />,
  },
  {
    path: "/evictions",
    element: <EvictionsPage />,
  },
  {
    path: "/mediations",
    element: <MediationsPage />,
  },
  {
    path: "/services",
    element: <ServicesPage />,
  },
  {
    path: "/coming-soon",
    element: <ComingSoonPage />,
  },
  {
    path: "/small-claims",
    element: <SmallClaimsPage />,
  },
  {
    path: "/small-claims/checkout",
    element: <SmallClaimsCheckoutPage />,
  },
  {
    path: "/small-claims/upsell",
    element: <SmallClaimsUpsellPage />,
  },
  {
    path: "/small-claims/confirmation",
    element: <SmallClaimsConfirmationPage />,
  },
  {
    path: "/business-formation",
    element: <BusinessFormationPage />,
  },
  {
    path: "/business-formation-checkout",
    element: <BusinessFormationCheckoutPage />,
  },
  {
    path: "/why-us",
    element: <WhyUsPage />,
  },
  {
    path: "/what-to-expect",
    element: <WhatToExpectPage />,
  },
  {
    path: "/what-we-do",
    element: <WhatWeDoPage />,
  },
  {
    path: "/divorce-assistant",
    element: <DivorceAssistantPage />,
  },
  {
    path: "/checkout",
    element: <CheckoutPage />,
  },
  {
    path: "/other-legal-services",
    element: <OtherLegalServicesPage />,
  },
  {
    path: "/eviction-assistant",
    element: <EvictionAssistantPage />,
  },
  {
    path: "/eviction-quiz",
    element: <EvictionQuizPage />,
  },
  {
    path: "/eviction-quiz/confirmation",
    element: <EvictionQuizConfirmationPage />,
  },
  {
    path: "/divorce-assistant/confirmation",
    element: <DivorceConfirmationPage />,
  },
  {
    path: "/restraining-order",
    element: <RestrainingOrderPage />,
  },
  {
    path: "/restraining-order/confirmation",
    element: <RestrainingOrderConfirmationPage />,
  },
  {
    path: "/restraining-order-quiz",
    element: <ROQuizPage />,
  },
  {
    path: "/restraining-order-quiz/confirmation",
    element: <ROQuizConfirmationPage />,
  },
  {
    path: "/privacy-policy",
    element: <PrivacyPolicyPage />,
  },
  {
    path: "/terms-and-conditions",
    element: <TermsAndConditionsPage />,
  },
  {
    path: "/disclaimer",
    element: <DisclaimerPage />,
  },
  {
    path: "/cookies-policy",
    element: <CookiesPolicyPage />,
  },
  {
    path: "*",
    element: <NotFound />,
  },
];

export default routes;
