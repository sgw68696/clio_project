/**
 * Whitelisted internal routes the Genie may reference in replies.
 * Must stay in sync with src/components/feature/genie/genieService.ts (client-side linkifier)
 * and src/router/config.tsx (actual app routes).
 */

export interface GenieRouteInfo {
  path: string;
  label: string;
  description: string;
}

export const GENIE_ROUTES: GenieRouteInfo[] = [
  { path: '/services', label: 'Services', description: 'Overview of all services and how it works' },
  { path: '/divorces', label: 'Divorce Services', description: 'Uncontested California divorce document packages' },
  { path: '/evictions', label: 'Eviction Services', description: 'Landlord and tenant eviction document packages' },
  { path: '/mediations', label: 'Mediation Services', description: 'Settlement and mediation agreement packages' },
  { path: '/small-claims', label: 'Small Claims', description: 'Small claims filing and collection packages' },
  { path: '/business-formation', label: 'Business Formation', description: 'LLC, S-Corp, C-Corp and DBA formation packages' },
  { path: '/restraining-order', label: 'Restraining Order', description: 'Restraining order document packages' },
  { path: '/other-legal-services', label: 'Other Legal Services', description: 'Full list of legal document services' },
  { path: '/divorce-assistant', label: 'Divorce Assistant', description: 'Interactive quiz that identifies divorce forms and packages' },
  { path: '/eviction-assistant', label: 'Eviction Assistant', description: 'Eviction service landing page with landlord pricing' },
  { path: '/eviction-quiz', label: 'Eviction Quiz', description: 'Interactive landlord/tenant eviction quiz' },
  { path: '/restraining-order-quiz', label: 'Restraining Order Quiz', description: 'Interactive restraining order assessment' },
  { path: '/store', label: 'Store', description: 'Browse all document products (powered by Shopify)' },
  { path: '/store/evictions', label: 'Eviction Store', description: 'Eviction documents in the store' },
  { path: '/store/divorces', label: 'Divorce Store', description: 'Divorce documents in the store' },
  { path: '/store/mediations', label: 'Mediation Store', description: 'Mediation documents in the store' },
  { path: '/store/small-claims', label: 'Small Claims Store', description: 'Small claims documents in the store' },
  { path: '/store/business-formation', label: 'Business Store', description: 'Business formation documents in the store' },
  { path: '/faqs', label: 'FAQs', description: 'Frequently asked questions' },
  { path: '/contact-us', label: 'Contact Us', description: 'Contact form — team responds within a few hours' },
  { path: '/about-us', label: 'About Us', description: 'Company story and mission' },
  { path: '/what-we-do', label: 'What We Do', description: 'Explanation of services offered' },
  { path: '/why-us', label: 'Why Us', description: 'Comparison vs. attorneys and value propositions' },
  { path: '/what-to-expect', label: 'What to Expect', description: 'Step-by-step client journey after ordering' },
  { path: '/coming-soon', label: 'Coming Soon', description: 'Upcoming services (name changes, wills, etc.)' },
  { path: '/privacy-policy', label: 'Privacy Policy', description: 'How personal information is collected and used' },
  { path: '/terms-and-conditions', label: 'Terms & Conditions', description: 'Terms of service including refund and cancellation policy' },
  { path: '/disclaimer', label: 'Disclaimer', description: 'Legal disclaimer and scope of services' },
  { path: '/cookies-policy', label: 'Cookies Policy', description: 'Cookies used on this website' },
];

export const GENIE_ALLOWED_PATHS: string[] = GENIE_ROUTES.map((r) => r.path);

export function isAllowedPath(path: string): boolean {
  return GENIE_ALLOWED_PATHS.includes(path);
}

export function getRoutesPrompt(): string {
  return GENIE_ROUTES.map((r) => `- ${r.path} → ${r.label}: ${r.description}`).join('\n');
}
