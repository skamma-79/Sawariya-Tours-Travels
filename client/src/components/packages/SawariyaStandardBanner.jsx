import { CarFront, Compass, ShieldCheck, Sparkles, UserCheck, Users } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import WhatsAppIcon from '../layout/WhatsAppIcon';

const SAWARIYA_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'All-Inclusive Transparency',
    copy: 'Fuel, tolls, parking, inter-state permits & chauffeur allowance covered'
  },
  {
    icon: UserCheck,
    title: 'Professional Chauffeurs',
    copy: 'Courteous, experienced, English-speaking chauffeurs'
  },
  {
    icon: CarFront,
    title: 'Executive Fleet',
    copy: 'Clean AC vehicles with complimentary bottled water & onboard Wi-Fi'
  },
  {
    icon: Compass,
    title: 'Tailor-Made Itineraries',
    copy: 'Solo, couples, families & groups (35+ guests)'
  }
];

const EXECUTIVE_FLEET_GROUPS = [
  { guests: '1–2 Guests', vehicles: 'Swift Dzire / Hyundai Aura / Honda Amaze / Toyota Etios' },
  { guests: '3–4 Guests', vehicles: 'Maruti Ertiga / Kia Carens / Innova Crysta' },
  { guests: '5–7 Guests', vehicles: 'Innova Crysta / Innova Hycross / Force Urbania' },
  { guests: '8–16 Guests', vehicles: 'Luxury Tempo Traveller (12–17 seater)' },
  { guests: '17–35+ Guests', vehicles: 'Mini Coach / Executive Tourist Coach' }
];

export default function SawariyaStandardBanner({ compact = false, pagePath = '/packages', pkgTitle = 'India & Rajasthan Group Upgrade' }) {
  const { currency } = useCurrency();
  const { language } = useLanguage();

  const groupQuoteUrl = buildWhatsAppUrl({
    page: pagePath,
    item: `${pkgTitle} — Group Upgrade (3–4 / 5–7 / Tempo Traveller / 35+ Coach)`,
    currency,
    language
  });

  return (
    <section className={`sawariya-standard-band ${compact ? 'is-compact' : ''}`}>
      <div className="sawariya-standard-head">
        <div>
          <span className="section-kicker"><Sparkles size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} /> THE SAWARIYA STANDARD · BESPOKE PRIVATE TOURS</span>
          <h2>All-Inclusive Private Touring &amp; Executive Fleet</h2>
        </div>
        <a href={groupQuoteUrl} target="_blank" rel="noreferrer" className="btn btn-whatsapp">
          <WhatsAppIcon size={16} /> Group &amp; Coach Quote (3–35+ Guests)
        </a>
      </div>

      <div className="sawariya-pillars-grid">
        {SAWARIYA_PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <article className="sawariya-pillar-card" key={pillar.title}>
              <span className="sawariya-pillar-icon"><Icon size={18} /></span>
              <div>
                <h3>{pillar.title}</h3>
                <p>{pillar.copy}</p>
              </div>
            </article>
          );
        })}
      </div>

      <div className="exec-fleet-box">
        <div className="exec-fleet-head">
          <span className="exec-fleet-kicker"><Users size={14} /> EXECUTIVE FLEET CAPACITY GUIDE</span>
          <small>Private AC vehicles scaled smoothly from couples to 35+ guest group tours</small>
        </div>
        <div className="exec-fleet-grid">
          {EXECUTIVE_FLEET_GROUPS.map((row) => (
            <div className="exec-fleet-chip" key={row.guests}>
              <strong>{row.guests}</strong>
              <span>{row.vehicles}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
