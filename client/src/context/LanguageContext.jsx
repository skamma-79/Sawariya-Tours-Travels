import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { extractLocaleFromPathname, syncLanguageSeoMeta } from '../utils/seo';

const LanguageContext = createContext(null);

function detectSavedOrQueryLanguage(i18nLang) {
  if (typeof window !== 'undefined') {
    const queryLang = new URLSearchParams(window.location.search).get('lang');
    if (queryLang && SUPPORTED_LANGUAGES.some(({ code }) => code === queryLang)) {
      return queryLang;
    }
  }
  const saved = (typeof localStorage !== 'undefined' ? localStorage.getItem('stt_lang') : '') || i18nLang || 'en';
  return SUPPORTED_LANGUAGES.some(({ code }) => code === saved) ? saved : 'en';
}

function detectInitialLanguage(i18nLang) {
  if (typeof window !== 'undefined') {
    const { locale: pathLocale } = extractLocaleFromPathname(window.location.pathname);
    if (pathLocale && SUPPORTED_LANGUAGES.some(({ code }) => code === pathLocale)) {
      return pathLocale;
    }
  }
  return detectSavedOrQueryLanguage(i18nLang);
}

export function LanguageProvider({ children }) {
  const { t, i18n } = useTranslation();
  const [language, setLanguageState] = useState(() => detectInitialLanguage(i18n.language));
  const [routeOverride, setRouteOverrideState] = useState(() => {
    if (typeof window === 'undefined') return '';
    return extractLocaleFromPathname(window.location.pathname).locale || '';
  });

  const setLanguage = useCallback((nextCode, { persist = true } = {}) => {
    const valid = SUPPORTED_LANGUAGES.some(({ code }) => code === nextCode) ? nextCode : 'en';
    if (persist) {
      setRouteOverrideState('');
      try {
        localStorage.setItem('stt_lang', valid);
      } catch {
        // Ignore storage restrictions
      }
      setLanguageState(valid);
      i18n.changeLanguage(valid);
    } else {
      setRouteOverrideState(valid);
      i18n.changeLanguage(valid);
    }
  }, [i18n]);

  const clearRouteLanguage = useCallback(() => {
    setRouteOverrideState('');
    const saved = detectSavedOrQueryLanguage(i18n.language);
    setLanguageState(saved);
    if (i18n.language !== saved) {
      i18n.changeLanguage(saved);
    }
  }, [i18n]);

  const activeLanguage = routeOverride || language;

  useEffect(() => {
    if (i18n.language !== activeLanguage) {
      i18n.changeLanguage(activeLanguage);
    }
    const meta = SUPPORTED_LANGUAGES.find((item) => item.code === activeLanguage) || SUPPORTED_LANGUAGES[0];
    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.dir;
    syncLanguageSeoMeta(meta.code);
  }, [activeLanguage, i18n]);

  const value = useMemo(() => ({
    language: activeLanguage,
    setLanguage,
    clearRouteLanguage,
    languages: SUPPORTED_LANGUAGES,
    t
  }), [activeLanguage, setLanguage, clearRouteLanguage, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
