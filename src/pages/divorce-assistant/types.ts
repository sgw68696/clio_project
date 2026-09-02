export interface QuizAnswer {
  questionId: string;
  value: string;
}

export interface QuizState {
  answers: QuizAnswer[];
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
  productKeyword?: string;
  checkoutPath?: string;
  buyNowPath?: string;
  shopifyProductUrl?: string;
}
