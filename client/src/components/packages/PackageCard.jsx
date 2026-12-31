import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { useCatalog } from '../../context/CatalogContext';
import { buildCustomTripUrl } from '../../utils/customTrip';
import { resolvePackageCitySlides } from '../../utils/cityImages';
import { PackageCardMedia } from '../home/RotatingCardMedia';
import PriceWithUsd from '../common/PriceWithUsd';

const parseDuration = (duration = '') => {
  const daysMatch = duration.match(/(\d+)\s*Day/i);
  const nightsMatch = duration.match(/(\d+)\s*Night/i);
  return {
    days: daysMatch ? Number(daysMatch[1]) : 4,
    nights: nightsMatch ? Number(nightsMatch[1]) : 0
  };
};

export default function PackageCard({ pkg }) {
  const { currency } = useCurrency();
  const { language } = useLanguage();
  const { stateDisplayNames, allCities } = useCatalog();
  const { days, nights } = parseDuration(pkg.duration);
  const customUrl = buildCustomTripUrl({
    state: stateDisplayNames[pkg.state] || pkg.state,
    cities: (pkg.cities || []).join(', '),
    days,
    nights,
    accommodation: pkg.hotelInfo?.startsWith('No hotel') ? 'No hotel required' : 'Standard Stay'
  });

  const slides = useMemo(
    () => resolvePackageCitySlides(pkg, allCities),
    [pkg, allCities]
  );

  const hasTiers = Array.isArray(pkg.tiers) && pkg.tiers.length > 0;
  const compactVehicle = hasTiers
    ? 'Std: Dzire / Etios · Sup: Ertiga · Lux: Crysta / Hycross'
    : pkg.vehicle;
  const compactStay = hasTiers
    ? '3★ / 4★ / 5★ options (open details)'
    : pkg.hotelInfo;
  const compactPriceNote = hasTiers
    ? 'Standard · Superior · Luxury packages — click View Details'
    : pkg.priceBasis;

  return (
    <article className="card pkg-catalog-card">
      {slides.length > 0 && (
        <PackageCardMedia pkg={pkg} slides={slides} variant="catalog" />
      )}
      <div className="card-body">
        {!slides.length && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="badge">{pkg.category}</span>
            <span className="muted" style={{ fontSize: '0.8rem' }}>{pkg.duration}</span>
          </div>
        )}
        <h3><Link to={`/packages/${pkg.slug}`} className="package-title-link">{pkg.title}</Link></h3>
        <p className="muted">Cities: {(pkg.cities || []).join(' • ')}</p>
        <p style={{ fontSize: '0.86rem', margin: '0.5rem 0' }}>
          <strong>Vehicle:</strong> {compactVehicle}<br />
          <strong>Stay:</strong> {compactStay}
        </p>
        <div style={{ margin: 'auto 0 0.85rem', padding: '0.6rem', background: 'var(--theme-secondary)', borderRadius: 8 }}>
          <PriceWithUsd amount={pkg.priceINR} className="price-dual-pkgcard" />
          <div style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>{compactPriceNote}</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link to={`/packages/${pkg.slug}`} className="btn btn-primary" aria-label={`View Details for ${pkg.title}`}>View Details</Link>
          <Link to={customUrl} className="btn btn-outline" aria-label={`Customize ${pkg.title}`}>Customize</Link>
          <a
            href={buildWhatsAppUrl({ page: `/packages/${pkg.slug}`, item: pkg.title, currency, language })}
            target="_blank"
            rel="noreferrer"
            className="btn btn-whatsapp"
            aria-label={`Quote for ${pkg.title} on WhatsApp`}
          >
            Quote
          </a>
        </div>
      </div>
    </article>
  );
}
