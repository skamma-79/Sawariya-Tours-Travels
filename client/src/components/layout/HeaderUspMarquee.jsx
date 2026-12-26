import { Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export default function HeaderUspMarquee() {
  const { t } = useLanguage();
  const rawBenefits = t('marquee', { returnObjects: true });
  const items = Array.isArray(rawBenefits) && rawBenefits.length
    ? rawBenefits
    : ['Jaipur-based team', 'Private AC cars', 'Experienced chauffeurs', 'Transparent tariffs', 'Flexible itineraries'];
  const halfTrack = [...items, ...items];
  const fullTrack = [...halfTrack, ...halfTrack];

  return (
    <div className="usp-marquee" aria-label="Our service highlights">
      <div className="marquee-track">
        {fullTrack.map((item, index) => (
          <span key={`${item}-${index}`}>
            <Sparkles size={12} aria-hidden="true" />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
