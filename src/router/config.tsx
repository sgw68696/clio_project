import { Navigate, type RouteObject } from "react-router-dom";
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
import CheckoutPage from "../pages/checkout/page";
import OtherLegalServicesPage from "../pages/other-legal-services/page";
import EvictionAssistantPage from "../pages/eviction-assistant/page";
import EvictionQuizPage from "../pages/eviction-quiz/page";
import EvictionQuizConfirmationPage from "../pages/eviction-quiz-confirmation/page";
import DivorceConfirmationPage from "../pages/divorce-assistant-confirmation/page";
import RestrainingOrderPage from "../pages/restraining-order/page";
import ChildCustodyPage from "../pages/child-custody/page";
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
import AdminLayout from "../pages/admin/layout/AdminLayout";
import RequireAdmin from "../pages/admin/layout/RequireAdmin";
import AdminLogin from "../pages/admin/login/page";
import AdminDashboard from "../pages/admin/dashboard/page";
import AdminChat from "../pages/admin/chat/page";
import AdminConversations from "../pages/admin/conversations/page";
import AdminEscalations from "../pages/admin/escalations/page";
import AdminSettings from "../pages/admin/settings/page";
import AdminClients from "../pages/admin/clients/page";
import AdminClientDetails from "../pages/admin/clients/[clientId]";
import AdminCallbacks from "../pages/admin/callbacks/page";
import AdminMeetings from "../pages/admin/meetings/page";
import MyIntakeMeetings from "../pages/admin/meetings/MyIntakeMeetings";
import AdminJourney from "../pages/admin/journey/page";
import AdminJourneyMatter from "../pages/admin/journey/[matterId]";
import AdminDepartment from "../pages/admin/departments/page";
import ClientLayout from "../pages/client/layout/ClientLayout";
import RequireClient from "../pages/client/layout/RequireClient";
import ClientLogin from "../pages/client/login/page";
import ClientSignUp from "../pages/client/signup/page";
import ClientForgotPassword from "../pages/client/forgot-password/page";
import ClientResetPassword from "../pages/client/reset-password/page";
import ClientDashboard from "../pages/client/dashboard/page";
import ClientJourney from "../pages/client/journey/page";
import ClientDocuments from "../pages/client/documents/page";
import ClientMatters from "../pages/client/matters/page";
import ClientMatterDetail from "../pages/client/matters/[matterId]/page";
import ClientGenie from "../pages/client/genie/page";
import ClientMessages from "../pages/client/messages/page";
import ClientCallback from "../pages/client/callback/page";
import ClientBooking from "../pages/client/booking/page";
import ClientSettings from "../pages/client/settings/page";
import ClientMFASetup from "../pages/client/mfa/setup/page";
import ClientMFAVerify from "../pages/client/mfa/verify/page";
import ClientMFARecovery from "../pages/client/mfa/recovery/page";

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
    element: <Navigate to="/divorces" replace />,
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
    path: "/child-custody",
    element: <ChildCustodyPage />,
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
    path: "/admin/login",
    element: <AdminLogin />,
  },
  {
    path: "/admin/mfa/setup",
    element: <ClientMFASetup />,
  },
  {
    path: "/admin/mfa/verify",
    element: <ClientMFAVerify />,
  },
  {
    path: "/admin/mfa/recovery",
    element: <ClientMFARecovery />,
  },
  {
    path: "/admin",
    element: (
      <RequireAdmin>
        <AdminLayout />
      </RequireAdmin>
    ),
    children: [
      { index: true, element: null }, // StaffRouteGuard sends /admin to the right dashboard
      { path: "dashboard", element: <AdminDashboard /> },
      { path: "chat", element: <AdminChat /> },
      { path: "conversations", element: <AdminConversations /> },
      { path: "escalations", element: <AdminEscalations /> },
      { path: "clients", element: <AdminClients /> },
      { path: "clients/:clientId", element: <AdminClientDetails /> },
      { path: "callbacks", element: <AdminCallbacks /> },
      { path: "meetings", element: <AdminMeetings /> },
      { path: "my-meetings", element: <MyIntakeMeetings /> },
      { path: "journey", element: <AdminJourney /> },
      { path: "journey/:matterId", element: <AdminJourneyMatter /> },
      { path: "departments", element: <Navigate to="/admin/departments/operations" replace /> },
      { path: "departments/:department", element: <AdminDepartment /> },
      { path: "settings", element: <AdminSettings /> },
    ],
  },
  {
    path: "/client/login",
    element: <ClientLogin />,
  },
  {
    path: "/client/signup",
    element: <ClientSignUp />,
  },
  {
    path: "/client/forgot-password",
    element: <ClientForgotPassword />,
  },
  {
    path: "/client/reset-password",
    element: <ClientResetPassword />,
  },
  {
    path: "/client/mfa/setup",
    element: <ClientMFASetup />,
  },
  {
    path: "/client/mfa/verify",
    element: <ClientMFAVerify />,
  },
  {
    path: "/client/mfa/recovery",
    element: <ClientMFARecovery />,
  },
  {
    path: "/client",
    element: (
      <RequireClient>
        <ClientLayout />
      </RequireClient>
    ),
    children: [
      { index: true, element: <Navigate to="/client/dashboard" replace /> },
      { path: "dashboard", element: <ClientDashboard /> },
      { path: "journey", element: <ClientJourney /> },
      // List of purchased services + one service in full. The detail route is
      // URL-driven so a service can be deep-linked; it also writes the id into
      // the shared selection so the other pages follow.
      { path: "matters", element: <ClientMatters /> },
      { path: "matters/:matterId", element: <ClientMatterDetail /> },
      { path: "documents", element: <ClientDocuments /> },
      // `care-team` was removed along with its page: there is no client-read
      // policy on `staff`, so there is nothing for it to render. Clients reach
      // their team through `genie`, `messages` and `callback` instead.
      { path: "genie", element: <ClientGenie /> },
      { path: "messages", element: <ClientMessages /> },
      { path: "callback", element: <ClientCallback /> },
      { path: "booking", element: <ClientBooking /> },
      { path: "settings", element: <ClientSettings /> },
    ],
  },
  {
    path: "*",
    element: <NotFound />,
  },
];

export default routes;
