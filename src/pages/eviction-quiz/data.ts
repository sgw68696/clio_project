import type { DocumentItem, PricingPlan } from './types';

// ─── LANDLORD QUESTIONS ───────────────────────────────────────────────────────

export const LANDLORD_QUESTIONS = [
  {
    id: 'reason',
    question: 'Why do you need to start the eviction process?',
    hint: 'This helps us identify which notices and forms apply to your situation.',
    options: [
      { value: 'nonpayment', label: 'Tenant has not paid rent', icon: 'ri-money-dollar-circle-line' },
      { value: 'lease_violation', label: 'Tenant violated the lease', icon: 'ri-file-damage-line' },
      { value: 'holdover', label: 'Lease ended — tenant won\'t leave', icon: 'ri-calendar-close-line' },
      { value: 'nuisance', label: 'Nuisance, illegal activity, or damage', icon: 'ri-alert-line' },
    ],
  },
  {
    id: 'notice_served',
    question: 'Have you already served a written notice to the tenant?',
    hint: 'California law requires a written notice before filing an Unlawful Detainer. The type of notice depends on the reason.',
    options: [
      { value: 'yes_served', label: 'Yes — I already served a notice', icon: 'ri-mail-check-line' },
      { value: 'no_need_help', label: 'No — I need help preparing one', icon: 'ri-file-add-line' },
      { value: 'unsure', label: 'I\'m not sure what I served', icon: 'ri-question-line' },
    ],
  },
  {
    id: 'notice_period',
    question: 'Has the notice period expired without the tenant complying?',
    hint: 'The notice period varies: 3 days for nonpayment, 3 days for violations, 30 or 60 days for no-fault terminations.',
    options: [
      { value: 'yes_expired', label: 'Yes — the deadline has passed', icon: 'ri-time-line' },
      { value: 'no_still_waiting', label: 'No — still within the notice period', icon: 'ri-hourglass-line' },
      { value: 'unsure', label: 'I\'m not sure', icon: 'ri-question-line' },
    ],
  },
  {
    id: 'property_type',
    question: 'What type of rental property is this?',
    hint: 'Some California cities have additional local rent control or just-cause eviction rules that may affect the process.',
    options: [
      { value: 'residential', label: 'Residential — house or apartment', icon: 'ri-home-4-line' },
      { value: 'commercial', label: 'Commercial — business space', icon: 'ri-building-line' },
      { value: 'mobile_home', label: 'Mobile home or park', icon: 'ri-caravan-line' },
    ],
  },
  {
    id: 'timeline',
    question: 'How quickly do you need to move forward?',
    hint: 'After filing, the court process typically takes 3–6 weeks if uncontested.',
    options: [
      { value: 'asap', label: 'As fast as possible', icon: 'ri-flashlight-line' },
      { value: 'few_weeks', label: 'Within the next few weeks', icon: 'ri-calendar-line' },
      { value: 'no_rush', label: 'I want to make sure it\'s done right', icon: 'ri-shield-check-line' },
    ],
  },
];

// ─── TENANT QUESTIONS ─────────────────────────────────────────────────────────

export const TENANT_QUESTIONS = [
  {
    id: 'situation',
    question: 'What is your current situation?',
    hint: 'This helps us identify which documents and options may apply to your case.',
    options: [
      { value: 'received_notice', label: 'I received a written notice from my landlord', icon: 'ri-mail-line' },
      { value: 'received_ud', label: 'I was served with court papers (Unlawful Detainer)', icon: 'ri-file-warning-line' },
      { value: 'lockout', label: 'My landlord locked me out or removed my belongings', icon: 'ri-lock-line' },
      { value: 'harassment', label: 'My landlord is harassing me or cutting off utilities', icon: 'ri-error-warning-line' },
    ],
  },
  {
    id: 'notice_type',
    question: 'What type of notice or document did you receive?',
    hint: 'The type of notice determines your response deadline and options.',
    options: [
      { value: '3day_pay', label: '3-Day Notice to Pay Rent or Quit', icon: 'ri-money-dollar-circle-line' },
      { value: '3day_cure', label: '3-Day Notice to Perform or Quit', icon: 'ri-file-damage-line' },
      { value: '30_60_day', label: '30 or 60-Day Notice to Vacate', icon: 'ri-calendar-close-line' },
      { value: 'ud_summons', label: 'Unlawful Detainer Summons & Complaint', icon: 'ri-government-line' },
      { value: 'unsure', label: 'I\'m not sure what I received', icon: 'ri-question-line' },
    ],
  },
  {
    id: 'response_deadline',
    question: 'Do you know your response deadline?',
    hint: 'If you received an Unlawful Detainer, you typically have 5 business days to respond or a default judgment may be entered.',
    options: [
      { value: 'yes_know', label: 'Yes — I know my deadline', icon: 'ri-calendar-check-line' },
      { value: 'no_unsure', label: 'No — I\'m not sure when I need to respond', icon: 'ri-question-line' },
      { value: 'deadline_passed', label: 'I think the deadline may have passed', icon: 'ri-alarm-warning-line' },
    ],
  },
  {
    id: 'defense',
    question: 'Do you believe you have a defense or reason to contest?',
    hint: 'Common defenses include improper notice, habitability issues, retaliation, or discrimination. We prepare documents — we do not evaluate legal merit.',
    options: [
      { value: 'yes_defense', label: 'Yes — I believe I have a valid defense', icon: 'ri-shield-line' },
      { value: 'need_time', label: 'I need more time to find housing', icon: 'ri-home-heart-line' },
      { value: 'want_negotiate', label: 'I want to negotiate with my landlord', icon: 'ri-discuss-line' },
      { value: 'unsure', label: 'I\'m not sure yet', icon: 'ri-question-line' },
    ],
  },
  {
    id: 'timeline',
    question: 'How urgent is your situation?',
    hint: 'Eviction timelines move quickly. Acting promptly helps preserve your options.',
    options: [
      { value: 'very_urgent', label: 'Very urgent — I need help immediately', icon: 'ri-alarm-line' },
      { value: 'few_days', label: 'I have a few days to respond', icon: 'ri-time-line' },
      { value: 'planning_ahead', label: 'I\'m planning ahead — not immediate', icon: 'ri-calendar-line' },
    ],
  },
];

// ─── LANDLORD DOCUMENTS ───────────────────────────────────────────────────────

export const LANDLORD_DOCUMENTS: DocumentItem[] = [
  {
    id: 'ud100',
    code: 'UD-100',
    name: 'Complaint — Unlawful Detainer',
    description: 'The primary form that officially starts the eviction lawsuit in California Superior Court.',
    learnMore: 'The UD-100 is the foundational document in every California eviction case. It identifies the parties, the property, the reason for eviction, and what relief you are requesting. This form is required in every Unlawful Detainer case. Source: California Courts (courts.ca.gov).',
    selected: true,
    alwaysRequired: true,
  },
  {
    id: 'ud105',
    code: 'UD-105',
    name: 'Answer — Unlawful Detainer',
    description: 'The form a tenant uses to respond to the complaint. Included so you understand what to expect.',
    learnMore: 'The UD-105 is the tenant\'s response form. As a landlord, understanding this form helps you anticipate defenses the tenant may raise. It is not filed by the landlord. Source: California Courts.',
    selected: true,
    alwaysRequired: false,
  },
  {
    id: 'ud110',
    code: 'UD-110',
    name: 'Judgment — Unlawful Detainer',
    description: 'The court order granting possession of the property back to the landlord.',
    learnMore: 'The UD-110 is the judgment form. If the tenant does not respond or the court rules in your favor, this form is completed and signed by the judge, granting you possession. Source: California Courts.',
    selected: true,
    alwaysRequired: true,
  },
  {
    id: 'ud115',
    code: 'UD-115',
    name: 'Prejudgment Claim of Right to Possession',
    description: 'Notifies any unknown occupants of the property about the eviction proceeding.',
    learnMore: 'If there may be occupants in the property who were not named in the complaint, this form is served with the summons to give them an opportunity to respond. Required in most residential evictions. Source: California Courts.',
    selected: true,
    alwaysRequired: true,
  },
  {
    id: 'summons_ud',
    code: 'SUM-130',
    name: 'Summons — Unlawful Detainer',
    description: 'Notifies the tenant that a lawsuit has been filed and they must respond within 5 business days.',
    learnMore: 'The SUM-130 must be served on the tenant along with the Complaint. It informs them of the lawsuit and their deadline to respond. Required in all Unlawful Detainer cases. Source: California Courts.',
    selected: true,
    alwaysRequired: true,
  },
  {
    id: 'pos010',
    code: 'POS-010',
    name: 'Proof of Service of Summons',
    description: 'Confirms that the tenant was properly served with the eviction papers.',
    learnMore: 'After the tenant is served, the person who served them completes this form. It must be filed with the court to prove service occurred. Required before the case can move forward. Source: California Courts.',
    selected: true,
    alwaysRequired: true,
  },
  {
    id: 'notice_3day',
    code: '3-Day Notice',
    name: 'Notice to Pay Rent or Quit',
    description: 'Required first step for nonpayment evictions. Gives the tenant 3 days to pay or vacate.',
    learnMore: 'Before filing an Unlawful Detainer for nonpayment of rent, California law requires you to serve a 3-Day Notice to Pay Rent or Quit. The notice must state the exact amount owed, the period it covers, and where to pay. Errors in this notice can invalidate your case. Source: California Civil Code §1161.',
    selected: true,
    alwaysRequired: false,
  },
  {
    id: 'writ_possession',
    code: 'EJ-130',
    name: 'Writ of Possession',
    description: 'Court order directing the Sheriff to remove the tenant if they do not vacate after judgment.',
    learnMore: 'After obtaining a judgment, if the tenant does not leave voluntarily, you must obtain a Writ of Possession (EJ-130) and deliver it to the Sheriff\'s department. The Sheriff will then post a 5-day notice and, if necessary, physically remove the tenant. Source: California Courts.',
    selected: true,
    alwaysRequired: false,
  },
];

// ─── TENANT DOCUMENTS ─────────────────────────────────────────────────────────

export const TENANT_DOCUMENTS: DocumentItem[] = [
  {
    id: 'ud105_tenant',
    code: 'UD-105',
    name: 'Answer — Unlawful Detainer',
    description: 'Your formal response to the eviction lawsuit. Must be filed within 5 business days of being served.',
    learnMore: 'The UD-105 is the most important document for a tenant facing eviction. Filing it within 5 business days of being served preserves your right to a court hearing. If you do not file, the landlord may obtain a default judgment without a hearing. Source: California Courts (courts.ca.gov).',
    selected: true,
    alwaysRequired: true,
  },
  {
    id: 'mc025',
    code: 'MC-025',
    name: 'Attachment — Additional Page',
    description: 'Used to attach additional information or defenses to your Answer.',
    learnMore: 'If your Answer requires more space to explain your defenses or circumstances, the MC-025 attachment form is used. It is filed together with the UD-105. Source: California Courts.',
    selected: true,
    alwaysRequired: false,
  },
  {
    id: 'ud106',
    code: 'UD-106',
    name: 'Defendant\'s Claim of Right to Possession',
    description: 'Filed by occupants not named in the eviction complaint who wish to assert their right to remain.',
    learnMore: 'If you were not named in the Unlawful Detainer complaint but are living in the property, you may file the UD-106 to assert your right to possession and participate in the case. Source: California Courts.',
    selected: false,
    alwaysRequired: false,
  },
  {
    id: 'request_jury',
    code: 'UD-150',
    name: 'Request for Trial Setting — Unlawful Detainer',
    description: 'Requests that the court schedule a trial date for your eviction case.',
    learnMore: 'After filing your Answer, you or the landlord may request a trial date using this form. Unlawful Detainer cases are prioritized and typically set within 20 days of the request. Source: California Courts.',
    selected: true,
    alwaysRequired: false,
  },
  {
    id: 'habitability_notice',
    code: 'Notice of Habitability',
    name: 'Written Notice of Habitability Conditions',
    description: 'Documents uninhabitable conditions as a potential defense or counterclaim.',
    learnMore: 'California Civil Code §1941 requires landlords to maintain rental units in habitable condition. If your unit has serious defects — no heat, water leaks, pest infestations, mold — documenting these conditions in writing may support a habitability defense. This is not a court form; it is a written record you prepare. Source: California Civil Code §1941.',
    selected: false,
    alwaysRequired: false,
  },
  {
    id: 'pay_or_quit_response',
    code: 'Response to Notice',
    name: 'Written Response to 3-Day Notice',
    description: 'A written record of your response to a 3-Day Notice to Pay Rent or Quit.',
    learnMore: 'If you received a 3-Day Notice and you paid the rent or believe the amount is incorrect, documenting your response in writing creates a record. This is not a court form — it is a letter or written statement you prepare and keep for your records. Source: California Civil Code §1161.',
    selected: false,
    alwaysRequired: false,
  },
  {
    id: 'request_postponement',
    code: 'EX-130',
    name: 'Request to Postpone Trial (Continuance)',
    description: 'Requests additional time before your trial date if you need more time to prepare.',
    learnMore: 'If you need more time to prepare your case or find legal assistance, you may request a continuance. Courts have discretion to grant or deny these requests. Unlawful Detainer cases move quickly, so act promptly. Source: California Courts.',
    selected: false,
    alwaysRequired: false,
  },
];

// ─── LANDLORD PRICING ─────────────────────────────────────────────────────────

export const LANDLORD_PRICING: PricingPlan[] = [
  {
    name: "Eviction — Genie, Let's Get Started",
    price: '$499',
    tagline: 'Documents prepared and ready to file',
    popular: false,
    features: [
      'Document preparation',
      'Notice to Quit',
      'Unlawful Detainer forms',
      'Filing instructions',
    ],
    cta: 'Start Eviction Assistant',
    checkoutPath: 'https://puzzfn-jt.myshopify.com/collections/evictions-landlord',
    buyNowPath: 'https://puzzfn-jt.myshopify.com/collections/evictions-landlord',
    productKeyword: 'evictions for landlords (3 day',
  },
  {
    name: 'Eviction — Genie Take This Off My Hands',
    price: '$899',
    tagline: 'Most landlords choose this to avoid delays',
    popular: true,
    features: [
      "Everything in Eviction — Genie, Let's Get Started",
      'Reviewed for accuracy',
      'Priority preparation',
      '24–48 hour turnaround',
      'Step-by-step guidance',
    ],
    cta: 'Start Eviction Assistant',
    checkoutPath: 'https://puzzfn-jt.myshopify.com/collections/evictions-landlord',
    buyNowPath: 'https://puzzfn-jt.myshopify.com/collections/evictions-landlord',
    productKeyword: 'unlawful detainer',
  },
  {
    name: 'Eviction — Genie VIP',
    price: '$1,499',
    tagline: 'Full-service, fastest turnaround',
    popular: false,
    features: [
      'Everything in Eviction — Genie Take This Off My Hands',
      'Priority handling',
      'Direct support',
      'Faster turnaround',
    ],
    cta: 'Start Eviction Assistant',
    checkoutPath: 'https://puzzfn-jt.myshopify.com/collections/evictions-landlord',
    buyNowPath: 'https://puzzfn-jt.myshopify.com/collections/evictions-landlord',
    productKeyword: 'unlawful detainer',
  },
];

// ─── TENANT PRICING ───────────────────────────────────────────────────────────

export const TENANT_PRICING: PricingPlan[] = [
  {
    name: "Eviction — Genie, Let's Get Started",
    price: '$399',
    tagline: 'File your Answer and protect your rights',
    popular: false,
    features: [
      'UD-105 Answer preparation',
      'Filing instructions',
      'Deadline guidance',
    ],
    cta: 'Respond to Eviction Now',
    checkoutPath: 'https://puzzfn-jt.myshopify.com/products/eviction-response',
    buyNowPath: 'https://puzzfn-jt.myshopify.com/products/eviction-response',
    productKeyword: 'eviction response',
  },
  {
    name: 'Eviction — Genie Take This Off My Hands',
    price: '$699',
    tagline: 'Most tenants facing eviction choose this',
    popular: true,
    features: [
      "Everything in Eviction — Genie, Let's Get Started",
      'Written response support',
      'Step-by-step guidance',
      'Priority preparation',
    ],
    cta: 'Respond to Eviction Now',
    checkoutPath: 'https://puzzfn-jt.myshopify.com/products/eviction-defense',
    buyNowPath: 'https://puzzfn-jt.myshopify.com/products/eviction-defense',
    productKeyword: 'eviction defense',
  },
  {
    name: 'Eviction — Genie VIP',
    price: '$999',
    tagline: 'Comprehensive document support',
    popular: false,
    features: [
      'Everything in Eviction — Genie Take This Off My Hands',
      'Additional applicable forms',
      'Direct support',
      'Post-filing assistance',
    ],
    cta: 'Respond to Eviction Now',
    checkoutPath: 'https://puzzfn-jt.myshopify.com/products/eviction-full-shield',
    buyNowPath: 'https://puzzfn-jt.myshopify.com/products/eviction-full-shield',
    productKeyword: 'eviction full shield',
  },
];
