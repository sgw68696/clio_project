export type UserRole = 'landlord' | 'tenant';

export interface QuizAnswer {
  questionId: string;
  value: string;
}

export interface DocumentItem {
  id: string;
  code: string;
  name: string;
  description: string;
  learnMore: string;
  selected: boolean;
  alwaysRequired: boolean;
}

export interface PricingPlan {
  name: string;
  price: string;
  tagline: string;
  popular: boolean;
  features: string[];
  cta: string;
  checkoutPath: string;
  buyNowPath?: string;
  productKeyword?: string;
}
