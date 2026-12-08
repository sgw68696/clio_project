/// <reference types="vite/client" />

declare const __BASE_PATH__: string;
declare const __IS_PREVIEW__: boolean;
declare const __READDY_PROJECT_ID__: string;
declare const __READDY_VERSION_ID__: string;
declare const __READDY_AI_DOMAIN__: string;

interface ImportMetaEnv {
  /**
   * Which of the two sites this build is. Set at build time: the English site
   * builds with `en`, the Spanish site with `es`. Single source of truth for
   * the interface language and for the `preferred_language` written to the
   * client's record and carried on the Shopify order.
   */
  readonly VITE_SITE_LANGUAGE?: 'en' | 'es';
  /** Multi-Factor Authentication toggle. "true" (default) enforces MFA, "false" bypasses it. */
  readonly VITE_MFA_ENABLED?: string;
  /**
   * Comma-separated hostnames permitted to host a Clio Draft questionnaire
   * link, e.g. `clio.com,app.clio.com`. A subdomain of an allowlisted host is
   * also accepted. When unset, questionnaire links are accepted on `https://`
   * alone — see src/lib/intake-url.ts.
   */
  readonly VITE_CLIO_DRAFT_HOSTS?: string;
  /** Calendly event URL for 30-minute Essential client meetings. */
  readonly VITE_CALENDLY_30_MIN_SCHEDULING_URL?: string;
  /** Calendly event URL for 60-minute Plus client meetings. */
  readonly VITE_CALENDLY_60_MIN_SCHEDULING_URL?: string;
  /** Calendly event URL for 3-hour Signature client sessions. */
  readonly VITE_CALENDLY_SIGNATURE_SCHEDULING_URL?: string;
}
