export interface FamilyLawPackage {
  id: string;
  level?: string;
  name: string;
  category?: string;
  price: string;
  /** Approved tier price as a number, used to verify the store matches this tier. */
  amount?: number;
  headline: string;
  summary?: string;
  bestFor: string;
  includes: string[];
  highlightNote?: string;
  disclaimer?: string;
  badge?: string;
  popular: boolean;
  icon: string;
  /**
   * Exact Shopify product handle for this package.
   * When set, matching uses this first (most reliable).
   */
  shopifyHandle?: string;
  handleKeywords: string[];
}

export interface FamilyForm {
  id: string;
  code: string;
  name: string;
  description: string;
  learnMoreUrl?: string;
  stage: string;
}

export interface FormStage {
  id: string;
  title: string;
  description: string;
}

export interface EducationItem {
  id: string;
  question: string;
  paragraphs: string[];
}

export interface ChosenForm {
  id: string;
  code: string;
  name: string;
  isCustom?: boolean;
}
