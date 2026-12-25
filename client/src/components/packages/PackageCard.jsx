import { Link } from 'react-router-dom';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

export default function PackageCard({ pkg }) {
  const { formatPrice, currency } = useCurrency();
  const { language } = useLanguage();

  return (
    <article className="card">
      <div className="card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span className="badge">{pkg.category}</span>
          <span className="muted" style={{ fontSize: '0.8rem' }}>{pkg.duration}</span>
        </div>
        <h3>{pkg.title}</h3>
        <p className="muted">Cities: {pkg.cities.join(' • ')}</p>
        <p style={{ fontSize: '0.86rem', margin: '0.5rem 0' }}>
          <strong>Vehicle:</strong> {pkg.vehicle}<br />
          <strong>Stay:</strong> {pkg.hotelInfo}
        </p>
        <div style={{ margin: '0.85rem 0', padding: '0.6rem', background: 'var(--theme-secondary)', borderRadius: 8 }}>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--theme-primary)' }}>
            {formatPrice(pkg.priceINR)}
          </div>
          <div style={{ fontSize: '0.75rem' }}>{pkg.priceBasis} (Demo Indicative Rate)</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link to={`/packages/${pkg.slug}`} className="btn btn-primary">View Details</Link>
          <Link to="/custom-trip" className="btn btn-outline">Customize</Link>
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
