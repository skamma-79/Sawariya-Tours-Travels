import { Building2, ReceiptText, Route, Snowflake, Sparkles, UserCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const MARQUEE_ICONS = [Building2, Snowflake, UserCheck, ReceiptText, Route];

export default function HeaderUspMarquee() {
  const { t } = useLanguage();
  const rawBenefits = t('marquee', { returnObjects: true });
  const items = Array.isArray(rawBenefits) && rawBenefits.length
    ? rawBenefits
    : ['Delhi, UP & Rajasthan team', 'Private AC cars', 'Experienced chauffeurs', 'Transparent tariffs', 'Flexible itineraries'];
  const halfTrack = [...items, ...items];
  const fullTrack = [...halfTrack, ...halfTrack];

  return (
    <div className="usp-marquee" aria-label="Our service highlights">
      <div className="marquee-track">
        {fullTrack.map((item, index) => {
          const IconComponent = MARQUEE_ICONS[index % items.length] || Sparkles;
          return (
            <span key={`${item}-${index}`}>
              <IconComponent size={13} strokeWidth={2.1} aria-hidden="true" />
              {item}
            </span>
          );
        })}
      </div>
    </div>
  );
}
