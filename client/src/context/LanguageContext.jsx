import { createContext, useContext, useEffect, useState } from 'react';

const LANGUAGES = [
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

const TRANSLATIONS = {
  en: { heroTitle: 'Private Chauffeur Tours Across India', planTrip: 'Plan My Trip', bookCar: 'Book a Car', exploreIndia: 'Explore India' },
  hi: { heroTitle: 'पूरे भारत में निजी ड्राइवर के साथ यादगार यात्रा', planTrip: 'मेरी ट्रिप प्लान करें', bookCar: 'कार बुक करें', exploreIndia: 'भारत घूमिए' },
  fr: { heroTitle: 'Circuits Privés avec Chauffeur en Inde', planTrip: 'Planifier Mon Voyage', bookCar: 'Réserver une Voiture', exploreIndia: 'Explorer l’Inde' },
  de: { heroTitle: 'Private Chauffeur-Touren durch Indien', planTrip: 'Reise Planen', bookCar: 'Auto Buchen', exploreIndia: 'Indien Entdecken' },
  it: { heroTitle: 'Tour Privati con Autista in India', planTrip: 'Pianifica il Viaggio', bookCar: 'Prenota Auto', exploreIndia: 'Esplora l’India' },
  es: { heroTitle: 'Tours Privados con Chófer en la India', planTrip: 'Planear Mi Viaje', bookCar: 'Reservar Coche', exploreIndia: 'Explorar India' },
  ru: { heroTitle: 'Путешествия по Индии с личным водителем', planTrip: 'Спланировать поездку', bookCar: 'Заказать автомобиль', exploreIndia: 'Открыть Индию' },
  ja: { heroTitle: '専属ドライバーと巡るインドの旅', planTrip: '旅を計画する', bookCar: '車を予約する', exploreIndia: 'インドを巡る' },
  ko: { heroTitle: '전용 운전기사와 함께하는 인도 여행', planTrip: '여행 계획하기', bookCar: '차량 예약', exploreIndia: '인도 둘러보기' },
  pt: { heroTitle: 'Viagens privadas com motorista pela Índia', planTrip: 'Planejar minha viagem', bookCar: 'Reservar um carro', exploreIndia: 'Explore a Índia' },
  nl: { heroTitle: 'Privérondreizen met chauffeur door India', planTrip: 'Plan mijn reis', bookCar: 'Boek een auto', exploreIndia: 'Ontdek India' },
  zh: { heroTitle: '乘坐专车探索印度', planTrip: '规划我的行程', bookCar: '预订车辆', exploreIndia: '探索印度' },
  ar: { heroTitle: 'جولات خاصة مع سائق في جميع أنحاء الهند', planTrip: 'خطط لرحلتي', bookCar: 'احجز سيارة', exploreIndia: 'استكشف الهند' }
};

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => localStorage.getItem('stt_lang') || 'en');

  useEffect(() => {
    localStorage.setItem('stt_lang', language);
    const meta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];
    document.documentElement.setAttribute('lang', meta.code);
    document.documentElement.setAttribute('dir', meta.dir);
  }, [language]);

  const t = (key) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, languages: LANGUAGES, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
