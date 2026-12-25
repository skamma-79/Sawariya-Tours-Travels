import { Phone, MessageCircle, Globe, Coins, Instagram, Facebook, Youtube, Mail, ChevronDown, Headphones } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

export default function TopUtilityBar() {
  const { currency, setCurrency, currencies, rateStatus } = useCurrency();
  const { language, setLanguage, languages } = useLanguage();

  return (
    <div className="utility-bar">
      <div className="container utility-inner">
        <div className="utility-contact">
          <a href="tel:7374817474"><Phone size={13} /> +91 7374817474</a>
          <a className="utility-second-phone" href="tel:8561997438"><Phone size={13} /> +91 8561997438</a>
          <a className="utility-email" href="mailto:info@sawariyatourstravels.in"><Mail size={13} /> info@sawariyatourstravels.in</a>
          <span className="badge utility-support"><Headphones size={13} />24/7 Chauffeur Support</span>
        </div>
        <div className="utility-options">
          <label className="utility-control">
            <Coins size={13} />
            <span>{currency}</span>
            <select
              aria-label="Currency Selector"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {Object.entries(currencies).map(([code]) => (
                <option key={code} value={code}>{code}</option>
              ))}
            </select><ChevronDown size={12} />
          </label>
          <label className="utility-control language-control">
            <Globe size={13} />
            <span>🇬🇧 EN</span>
            <select
              aria-label="Language Selector"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>{l.code.toUpperCase()} · {l.label.split(' (')[0]}</option>
              ))}
            </select><ChevronDown size={12} />
          </label>
          <a
            href={buildWhatsAppUrl({ page: window.location.pathname, currency, language })}
            target="_blank"
            rel="noreferrer"
            className="utility-whatsapp"
          >
            <MessageCircle size={13} /> WhatsApp
          </a>
          <span className="utility-socials" aria-label="Social media">
            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={15} /></a>
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook size={15} /></a>
            <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" aria-label="YouTube"><Youtube size={16} /></a>
          </span>
          <span className={`rate-indicator rate-${rateStatus}`} title={rateStatus === 'live' ? 'Exchange rates refreshed from the live rate service' : 'Live exchange rates are unavailable; indicative rates are shown'}>{rateStatus === 'live' ? 'Live rates' : rateStatus === 'loading' ? 'Rates loading' : 'Indicative rates'}</span>
        </div>
      </div>
    </div>
  );
}
