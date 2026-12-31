import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { syncLanguageSeoMeta } from '../utils/seo';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const { t, i18n } = useTranslation();
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem('stt_lang') || i18n.language || 'en';
    return SUPPORTED_LANGUAGES.some(({ code }) => code === saved) ? saved : 'en';
  });

  const setLanguage = useCallback((nextCode) => {
    const valid = SUPPORTED_LANGUAGES.some(({ code }) => code === nextCode) ? nextCode : 'en';
    setLanguageState(valid);
    i18n.changeLanguage(valid);
  }, [i18n]);

  useEffect(() => {
    localStorage.setItem('stt_lang', language);
    if (i18n.language !== language) {
      i18n.changeLanguage(language);
    }
    const meta = SUPPORTED_LANGUAGES.find((item) => item.code === language) || SUPPORTED_LANGUAGES[0];
    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.dir;
    syncLanguageSeoMeta(meta.code);
  }, [language, i18n]);

  const value = useMemo(() => ({
    language,
    setLanguage,
    languages: SUPPORTED_LANGUAGES,
    t
  }), [language, setLanguage, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
