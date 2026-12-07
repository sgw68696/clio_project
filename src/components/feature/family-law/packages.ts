import type { FamilyLawPackage } from './types';

export const CORE_INCLUSION_STATEMENT =
  "Every package includes complete document preparation and filing assistance. Choose the level of personal support that's right for you.";

export const CORE_SERVICE_NOTE =
  'The documents we prepare are the same in every package. You never have to upgrade to receive essential paperwork — upgrading only adds personal support, convenience and priority.';

export const FILING_FEES_STATEMENT =
  'Document preparation and applicable filing assistance included in every package. Government court fees and third-party expenses are separate. Court-approved fee waivers may be available.';

export const ADDITIONAL_FORMS_STATEMENT =
  'Documents inside your agreed package scope are prepared with no additional per-form charge. If you later ask us to prepare a document outside that scope, additional document preparation starts at $149 per form, disclosed and approved in writing before any work begins. Routine included forms, and corrections of our own errors, are never charged.';

export const EMPATHY_LINE = "You're going through enough. Let Genie handle the paperwork.";

/** What every single package includes, with no exceptions. */
export const SHARED_INCLUSIONS = [
  'Preparation of the documents in your agreed scope',
  'Human quality review of every document',
  'Your review and approval before anything is filed',
  'Filing assistance within the agreed scope',
  'Filing acceptance and status tracking where available',
  'Access to your client updates',
];

export const DIVORCE_PACKAGE_NAMES = [
  "Uncontested Divorce - Genie, Let's Get Started",
  'Uncontested Divorce - Genie Take This Off My Hands',
  'Uncontested Divorce - Genie VIP',
] as const;

export const CHILD_CUSTODY_PACKAGE_NAMES = [
  "Child Custody - Genie, Let's Get Started",
  'Child Custody - Genie Take This Off My Hands',
  'Child Custody - Genie VIP',
] as const;

export const RESTRAINING_ORDER_PACKAGE_NAMES = [
  "Restraining Order - Genie, Let's Get Started",
  'Restraining Order - Genie Take This Off My Hands',
  'Restraining Order - Genie VIP',
] as const;

export const PACKAGES: FamilyLawPackage[] = [
  {
    id: 'ai-assisted',
    level: 'Level 1',
    name: DIVORCE_PACKAGE_NAMES[0],
    category: 'AI-Assisted',
    price: '$1,799',
    amount: 1799,
    headline: 'Complete document preparation, simplified with AI',
    summary:
      'Complete document preparation with AI-assisted intake, human quality review, filing assistance, and standard processing.',
    bestFor: 'Best for customers comfortable with a digital-first experience.',
    includes: [
      'Complete preparation of the documents in your agreed scope',
      'AI-assisted intake and plain-language guidance',
      'Human quality review before anything is filed',
      'Secure online intake and document upload',
      'Client portal access and status notifications',
      'Filing assistance and court acceptance tracking',
      'Standard processing time',
    ],
    popular: false,
    icon: 'ri-sparkling-2-line',
    shopifyHandle: 'the-genie',
    handleKeywords: [
      'genie-let-s-get-started',
      "genie-lets-get-started",
      'lets-get-started',
      'let-s-get-started',
      'letsgetstarted',
      'ai-assisted',
      'aiassisted',
      'starter',
    ],
  },
  {
    id: 'genie-plus',
    level: 'Level 2',
    name: DIVORCE_PACKAGE_NAMES[1],
    category: 'Genie-Assisted',
    price: '$2,600',
    amount: 2600,
    headline: 'Complete document preparation with personalized human support',
    summary:
      'Complete document preparation with personalized human assistance, scheduled support calls, convenient intake, and additional administrative attention throughout the process.',
    bestFor: 'Best for customers who want a real person alongside the technology.',
    includes: [
      'Everything in Level 1',
      'A scheduled personal intake call with a Genie specialist',
      'Live human help organizing the information you provide',
      'Additional scheduled support calls along the way',
      'Priority administrative support and faster replies',
      'Enhanced follow-up so nothing stalls',
      'AI assistance and human support working together',
    ],
    highlightNote:
      'Family law paperwork is emotional, and it is easy to feel stuck. With this package there is a real person who already knows your file and can talk it through with you, so you are never explaining your situation from the beginning again.',
    badge: 'BEST VALUE',
    popular: true,
    icon: 'ri-user-heart-line',
    shopifyHandle: 'the-escape',
    handleKeywords: [
      'genie-take-this-off-my-hands',
      'take-this-off-my-hands',
      'takethisoffmyhands',
      'off-my-hands',
      'genie-plus',
      'genieplus',
      'genie-assisted',
      'confident',
    ],
  },
  {
    id: 'premium',
    level: 'Level 3',
    name: DIVORCE_PACKAGE_NAMES[2],
    category: 'VIP Priority',
    price: '$3,400',
    amount: 3400,
    headline: 'Your own dedicated Genie, from start to finish',
    summary:
      'Everything in Level 2, plus priority support, priority scheduling, and expedited internal document preparation.',
    bestFor: 'Best for customers who want priority handling at every step.',
    includes: [
      'Everything in Level 2',
      'A dedicated human Genie specialist assigned to you',
      'A comprehensive 90-minute intake appointment',
      'Priority scheduling for every appointment',
      'Expedited internal document preparation',
      'Proactive updates without having to ask',
      'Enhanced coordination of review, signatures and filing status',
    ],
    disclaimer:
      'VIP customers receive priority handling and faster internal turnaround targets, subject to complete customer information and operational capacity. Court processing times and court decisions are set by the court, not by us.',
    popular: false,
    icon: 'ri-vip-crown-2-line',
    shopifyHandle: 'the-full-wish',
    handleKeywords: [
      'genie-vip',
      'genievip',
      'vip-priority',
      'premium',
      'dedicated',
      'vip',
      'full-wish',
    ],
  },
];

const withPackageNames = (names: readonly string[]): FamilyLawPackage[] =>
  PACKAGES.map((pkg, index) => ({ ...pkg, name: names[index] }));

const CHILD_CUSTODY_SHOPIFY_HANDLES = [
  'child-custody',
  'child-support-requests-and-filings',
  'child-visitation-requests-filings',
] as const;

export const CHILD_CUSTODY_PACKAGES = withPackageNames(CHILD_CUSTODY_PACKAGE_NAMES).map(
  (pkg, index) => ({ ...pkg, shopifyHandle: CHILD_CUSTODY_SHOPIFY_HANDLES[index] })
);

export const COURT_RESOURCES = [
  {
    label: 'California Courts Self Help Guide',
    description: 'Official self-help information and form instructions from the California courts.',
    url: 'https://selfhelp.courts.ca.gov',
  },
  {
    label: 'California Judicial Council Forms',
    description: 'Browse and download every official Judicial Council form in one place.',
    url: 'https://courts.ca.gov/rules-forms/find-your-court-forms',
  },
  {
    label: 'Los Angeles Superior Court Self Help Center',
    description: 'Free legal information and form assistance for self-represented litigants.',
    url: 'https://www.lacourt.ca.gov/apps/self-help',
  },
  {
    label: 'State Bar of California — Lawyer Referral',
    description: 'Find a certified lawyer referral service if you want advice about your case.',
    url: 'https://www.calbar.ca.gov/public/find-legal-professionals/find-lawyer-referral-service',
  },
];

export const DECISION_SOURCES = [
  'Court Self Help Center',
  'California Courts website',
  'My attorney',
  'Written materials I read',
  'Other',
];
