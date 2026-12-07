export type SiteLanguage = 'en' | 'es';

const SUPPORTED: readonly SiteLanguage[] = ['en', 'es'];

/**
 * The language of the site the visitor is browsing.
 *
 * There are two deployments of the same build — an English site and a Spanish
 * site — and `VITE_SITE_LANGUAGE` is set at build time to tell them apart. It
 * is deliberately NOT taken from the browser: the journey spec keys the
 * client's language off which site they were on when they bought, so browser
 * preference must not be able to disagree with it.
 *
 * Falls back to English so a missing or misconfigured value can never leave
 * the app with no language at all.
 */
export const siteLanguage = (): SiteLanguage => {
  const configured = import.meta.env.VITE_SITE_LANGUAGE;
  return SUPPORTED.includes(configured as SiteLanguage) ? (configured as SiteLanguage) : 'en';
};
