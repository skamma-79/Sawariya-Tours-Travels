import { Link } from 'react-router-dom';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { useCatalog } from '../../context/CatalogContext';
import { buildCustomTripUrl } from '../../utils/customTrip';
import PriceWithUsd from '../common/PriceWithUsd';
import PackageTierPreview from './PackageTierPreview';

const parseDuration = (duration = '') => {
  const daysMatch = duration.match(/(\d+)\s*Day/i);
  const nightsMatch = duration.match(/(\d+)\s*Night/i);
  return {
    days: daysMatch ? Number(daysMatch[1]) : 4,
    nights: nightsMatch ? Number(nightsMatch[1]) : 0
  };
};

export default function PackageCard({ pkg }) {
  const { formatPrice, currency } = useCurrency();
  const { language } = useLanguage();
  const { stateDisplayNames } = useCatalog();
  const { days, nights } = parseDuration(pkg.duration);
  const customUrl = buildCustomTripUrl({
    state: stateDisplayNames[pkg.state] || pkg.state,
    cities: (pkg.cities || []).join(', '),
    days,
    nights,
    accommodation: pkg.hotelInfo?.startsWith('No hotel') ? 'No hotel required' : 'Standard Stay'
  });
  const image = pkg.heroImage || pkg.images?.[0]?.src || '';

  return (
    <article className="card pkg-catalog-card">
      {image && (
        <div className="pkg-catalog-media">
          <img src={image} alt={pkg.title} loading="lazy" />
          <span className="pkg-catalog-category">{pkg.category}</span>
          <span className="pkg-catalog-duration">{(pkg.duration || '').split(' / ')[0]}</span>
        </div>
      )}
      <div className="card-body">
        {!image && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="badge">{pkg.category}</span>
            <span className="muted" style={{ fontSize: '0.8rem' }}>{pkg.duration}</span>
          </div>
        )}
        <h3>{pkg.title}</h3>
        <p className="muted">{pkg.routeSummary || `Cities: ${(pkg.cities || []).join(' • ')}`}</p>
        <p style={{ fontSize: '0.86rem', margin: '0.5rem 0' }}>
          <strong>Vehicle:</strong> {pkg.vehicle}<br />
          <strong>Stay:</strong> {pkg.hotelInfo}
        </p>
        <PackageTierPreview pkg={pkg} variant="card" />
        <div style={{ margin: '0.85rem 0', padding: '0.6rem', background: 'var(--theme-secondary)', borderRadius: 8 }}>
          <PriceWithUsd amount={pkg.priceINR} className="price-dual-pkgcard" />
          <div style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>{pkg.priceBasis}</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link to={`/packages/${pkg.slug}`} className="btn btn-primary">View Details</Link>
          <Link to={customUrl} className="btn btn-outline">Customize</Link>
          <a
            href={buildWhatsAppUrl({ page: `/packages/${pkg.slug}`, item: pkg.title, currency, language })}
            target="_blank"
            rel="noreferrer"
            className="btn btn-whatsapp"
          >
            Quote
          </a>
        </div>
      </div>
    </article>
  );
}
