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
  { path: '/services', label: 'Services', description: 'Overview of currently available services and how it works' },
  { path: '/divorces', label: 'Divorce Services', description: 'Uncontested California divorce document packages' },
  { path: '/child-custody', label: 'Child Custody', description: 'California child custody and visitation document packages' },
  { path: '/restraining-order', label: 'Restraining Order', description: 'Restraining order document packages' },
  { path: '/divorce-assistant', label: 'Divorce Assistant', description: 'Interactive quiz that identifies divorce forms and packages' },
  { path: '/restraining-order-quiz', label: 'Restraining Order Quiz', description: 'Interactive restraining order assessment' },
  { path: '/store', label: 'Store', description: 'Browse currently available document packages (powered by Shopify)' },
  { path: '/store/divorces', label: 'Divorce Store', description: 'Divorce documents in the store' },
  { path: '/faqs', label: 'FAQs', description: 'Frequently asked questions' },
  { path: '/contact-us', label: 'Contact Us', description: 'Contact form — team responds within a few hours' },
  { path: '/about-us', label: 'About Us', description: 'Company story and mission' },
  { path: '/what-we-do', label: 'What We Do', description: 'Overview of currently available services' },
  { path: '/why-us', label: 'Why Us', description: 'Comparison vs. attorneys and value propositions' },
  { path: '/what-to-expect', label: 'What to Expect', description: 'Step-by-step client journey after ordering' },
  { path: '/coming-soon', label: 'Coming Soon', description: 'Upcoming services (name changes, wills, etc.)' },
  { path: '/privacy-policy', label: 'Privacy Policy', description: 'How personal information is collected and used' },
  { path: '/terms-and-conditions', label: 'Terms & Conditions', description: 'Terms of service including refund and cancellation policy' },
  { path: '/disclaimer', label: 'Disclaimer', description: 'Legal disclaimer and scope of services' },
  { path: '/cookies-policy', label: 'Cookies Policy', description: 'Cookies used on this website' },
];

/*
Archived route references for future reactivation; intentionally excluded from
GENIE_ROUTES so the public chatbot does not direct visitors to under-development
offers:
/evictions, /eviction-assistant, /eviction-quiz, /mediations, /small-claims,
/business-formation, /other-legal-services, /store/evictions, /store/mediations,
/store/small-claims, /store/business-formation.
*/

export const GENIE_ALLOWED_PATHS: string[] = GENIE_ROUTES.map((r) => r.path);

export function isAllowedPath(path: string): boolean {
  return GENIE_ALLOWED_PATHS.includes(path);
}

export function getRoutesPrompt(): string {
  return GENIE_ROUTES.map((r) => `- ${r.path} → ${r.label}: ${r.description}`).join('\n');
}
