import { Phone, MessageCircle, Globe, Coins, Instagram, Facebook, Youtube, Mail, Headphones } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import UtilityDropdown from './UtilityDropdown';

const currencyMeta = {
  INR: ['🇮🇳', 'Indian Rupee', 'India'], USD: ['🇺🇸', 'US Dollar', 'United States'],
  EUR: ['🇪🇺', 'Euro', 'Eurozone'], GBP: ['🇬🇧', 'British Pound', 'United Kingdom'],
  AUD: ['🇦🇺', 'Australian Dollar', 'Australia'], NZD: ['🇳🇿', 'New Zealand Dollar', 'New Zealand'],
  CAD: ['🇨🇦', 'Canadian Dollar', 'Canada'], JPY: ['🇯🇵', 'Japanese Yen', 'Japan'],
  AED: ['🇦🇪', 'UAE Dirham', 'United Arab Emirates']
};
const languageMeta = {
  en: ['🇬🇧', 'English', 'United Kingdom · International'], hi: ['🇮🇳', 'Hindi · हिन्दी', 'India'],
  fr: ['🇫🇷', 'French · Français', 'France'], it: ['🇮🇹', 'Italian · Italiano', 'Italy'],
  de: ['🇩🇪', 'German · Deutsch', 'Germany'], es: ['🇪🇸', 'Spanish · Español', 'Spain'],
  ru: ['🇷🇺', 'Russian · Русский', 'Russia'], ja: ['🇯🇵', 'Japanese · 日本語', 'Japan'],
  ko: ['🇰🇷', 'Korean · 한국어', 'South Korea'], pt: ['🇵🇹', 'Portuguese · Português', 'Portugal'],
  nl: ['🇳🇱', 'Dutch · Nederlands', 'Netherlands'], zh: ['🇨🇳', 'Chinese · 中文', 'China'],
  ar: ['🇸🇦', 'Arabic · العربية', 'Saudi Arabia']
};

export default function TopUtilityBar() {
  const { currency, setCurrency, currencies, rateStatus } = useCurrency();
  const { language, setLanguage, languages, t } = useLanguage();
  const currencyOptions = Object.entries(currencies).map(([code, info]) => {
    const [flag, name, region] = currencyMeta[code] || ['🌐', info.label, 'International'];
    return { value: code, shortLabel: code, label: `${code} · ${name}`, detail: region, flag };
  });
  const languageOptions = languages.map(({ code }) => {
    const [flag, name, region] = languageMeta[code] || ['🌐', code, 'International'];
    return { value: code, shortLabel: code.toUpperCase(), label: name, detail: region, flag };
  });

  return (
    <div className="utility-bar">
      <div className="container utility-inner">
        <div className="utility-contact">
          <a href="tel:7374817474"><Phone size={13} aria-hidden="true" /><span>+91 7374817474</span></a>
          <a className="utility-second-phone" href="tel:8561997438"><Phone size={13} aria-hidden="true" /><span>+91 8561997438</span></a>
          <a className="utility-email" href="mailto:info@sawariyatourstravels.in"><Mail size={13} aria-hidden="true" /><span>info@sawariyatourstravels.in</span></a>
          <span className="badge utility-support"><Headphones size={13} aria-hidden="true" />{t('utility.support')}</span>
        </div>
        <div className="utility-options">
          <UtilityDropdown label={t('utility.chooseCurrency')} value={currency} options={currencyOptions} onChange={setCurrency} Icon={Coins} />
          <UtilityDropdown label={t('utility.chooseLanguage')} value={language} options={languageOptions} onChange={setLanguage} Icon={Globe} />
          <a
            href={buildWhatsAppUrl({ page: window.location.pathname, currency, language })}
            target="_blank"
            rel="noreferrer"
            className="utility-whatsapp"
          >
            <MessageCircle size={13} aria-hidden="true" /><span>{t('utility.whatsapp')}</span>
          </a>
          <span className="utility-socials" aria-label="Social media">
            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={15} /></a>
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook size={15} /></a>
            <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" aria-label="YouTube"><Youtube size={16} /></a>
          </span>
          <span className={`rate-indicator rate-${rateStatus}`} title={rateStatus === 'live' ? 'Exchange rates refreshed from the live rate service' : 'Live exchange rates are unavailable; indicative rates are shown'}>
            {rateStatus === 'live' ? t('utility.liveRates') : rateStatus === 'loading' ? t('utility.ratesLoading') : t('utility.indicativeRates')}
          </span>
        </div>
      </div>
    </div>
  );
}
