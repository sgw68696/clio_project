import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import messages from './local/index';
import { siteLanguage } from '@/config/site';

i18n
  .use(initReactI18next)
  .init({
    lng: siteLanguage(),
    fallbackLng: 'en',
    supportedLngs: ['en', 'es'],
    debug: false,
    resources: messages,
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;