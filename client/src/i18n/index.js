import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English (IN/UK/US/AU/NZ)', dir: 'ltr' },
  { code: 'hi', label: 'हिन्दी (Hindi)', dir: 'ltr' },
  { code: 'fr', label: 'Français', dir: 'ltr' },
  { code: 'it', label: 'Italiano', dir: 'ltr' },
  { code: 'de', label: 'Deutsch', dir: 'ltr' },
  { code: 'es', label: 'Español', dir: 'ltr' },
  { code: 'ru', label: 'Русский', dir: 'ltr' },
  { code: 'ja', label: '日本語', dir: 'ltr' },
  { code: 'ko', label: '한국어', dir: 'ltr' },
  { code: 'pt', label: 'Português', dir: 'ltr' },
  { code: 'nl', label: 'Nederlands', dir: 'ltr' },
  { code: 'zh', label: '中文', dir: 'ltr' },
  { code: 'ar', label: 'العربية (Arabic)', dir: 'rtl' }
];

const LOCALE_LOADERS = {
  hi: () => import('./locales/hi.json'),
  fr: () => import('./locales/fr.json'),
  it: () => import('./locales/it.json'),
  de: () => import('./locales/de.json'),
  es: () => import('./locales/es.json'),
  ru: () => import('./locales/ru.json'),
  ja: () => import('./locales/ja.json'),
  ko: () => import('./locales/ko.json'),
  pt: () => import('./locales/pt.json'),
  nl: () => import('./locales/nl.json'),
  zh: () => import('./locales/zh.json'),
  ar: () => import('./locales/ar.json')
};

const pendingLocaleLoads = new Map();

export function detectInitialLanguageCode() {
  if (typeof window !== 'undefined') {
    const seg = window.location.pathname.replace(/^\/+/, '').split('/')[0]?.toLowerCase() || '';
    if (seg && SUPPORTED_LANGUAGES.some(({ code }) => code === seg)) return seg;
    const queryLang = new URLSearchParams(window.location.search).get('lang');
    if (queryLang && SUPPORTED_LANGUAGES.some(({ code }) => code === queryLang)) return queryLang;
    try {
      const saved = localStorage.getItem('stt_lang');
      if (saved && SUPPORTED_LANGUAGES.some(({ code }) => code === saved)) return saved;
    } catch {
      // Ignore storage restrictions
    }
  }
  return 'en';
}

export const INITIAL_LANGUAGE = detectInitialLanguageCode();

export async function ensureLocaleLoaded(code) {
  const valid = SUPPORTED_LANGUAGES.some((item) => item.code === code) ? code : 'en';
  if (valid === 'en' || i18n.hasResourceBundle(valid, 'translation')) {
    return valid;
  }

  const loader = LOCALE_LOADERS[valid];
  if (!loader) return 'en';

  if (!pendingLocaleLoads.has(valid)) {
    pendingLocaleLoads.set(
      valid,
      loader()
        .then((mod) => {
          const bundle = mod?.default || mod;
          if (bundle && !i18n.hasResourceBundle(valid, 'translation')) {
            i18n.addResourceBundle(valid, 'translation', bundle, true, true);
          }
          return valid;
        })
        .catch((err) => {
          console.error(`Unable to load locale "${valid}":`, err);
          return 'en';
        })
        .finally(() => {
          pendingLocaleLoads.delete(valid);
        })
    );
  }

  return pendingLocaleLoads.get(valid);
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en }
  },
  lng: INITIAL_LANGUAGE,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false
  }
});

export default i18n;
