export interface CheckoutPlan {
  id: string;
  name: string;
  price: number;
  priceDisplay: string;
  tagline: string;
  bnpl: string;
  benefits: { icon: string; label: string; detail: string }[];
}

export const CHECKOUT_PLANS: CheckoutPlan[] = [
  {
    id: 'starter',
    name: 'Starter Divorce',
    price: 1299,
    priceDisplay: '$1,299',
    tagline: 'Everything you need to get started',
    bnpl: 'as low as $103/mo',
    benefits: [
      { icon: 'ri-file-text-line', label: 'Document preparation', detail: 'All required California court forms, completed accurately' },
      { icon: 'ri-map-pin-2-line', label: 'County-specific filing', detail: 'Documents prepared for your local Superior Court' },
      { icon: 'ri-mail-line', label: 'Filing instructions', detail: 'Step-by-step guidance on how and where to file' },
      { icon: 'ri-time-line', label: 'Standard turnaround', detail: 'Documents ready within our standard preparation window' },
    ],
  },
  {
    id: 'confident',
    name: 'Confident Divorce',
    price: 1799,
    priceDisplay: '$1,799',
    tagline: 'Most Popular — We handle the filing for you',
    bnpl: 'as low as $143/mo',
    benefits: [
      { icon: 'ri-file-text-line', label: 'Everything in Starter', detail: 'All document preparation and filing instructions included' },
      { icon: 'ri-search-eye-line', label: 'Reviewed for accuracy', detail: 'Your documents are reviewed by our professionals before delivery' },
      { icon: 'ri-building-2-line', label: 'Filing INCLUDED — we handle it', detail: 'We file everything for you — no courthouse confusion' },
      { icon: 'ri-timer-line', label: '48-hour turnaround', detail: 'Documents ready within 48 hours of your completed intake' },
      { icon: 'ri-award-line', label: 'Court acceptance guarantee', detail: 'We ensure your documents meet all court requirements' },
    ],
  },
  {
    id: 'vip',
    name: 'VIP Divorce Support',
    price: 2499,
    priceDisplay: '$2,499',
    tagline: 'White-glove service from start to finish',
    bnpl: 'as low as $199/mo',
    benefits: [
      { icon: 'ri-file-text-line', label: 'Everything in Confident', detail: 'All documents, filing, and accuracy review included' },
      { icon: 'ri-vip-crown-line', label: 'Priority handling', detail: 'Your case is moved to the front of the queue' },
      { icon: 'ri-customer-service-2-line', label: 'VIP support', detail: 'Dedicated support throughout your entire case' },
      { icon: 'ri-flashlight-line', label: 'Fastest turnaround', detail: 'Priority preparation for the quickest possible delivery' },
    ],
  },
];
