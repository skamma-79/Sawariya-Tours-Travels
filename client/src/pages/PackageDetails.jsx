import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PACKAGES } from '../data/catalog';
import { PACKAGE_IMAGES, STATE_DISPLAY_NAMES, buildCustomTripUrl } from '../data/stateContent';
import { useCurrency } from '../context/CurrencyContext';
import GoldenTriangleShowcase from '../components/packages/GoldenTriangleShowcase';
import PackageItineraryDetails from '../components/packages/PackageItineraryDetails';

export default function PackageDetails() {
  const { slug } = useParams();
  const { formatPrice } = useCurrency();
  const pkg = PACKAGES.find((p) => p.slug === slug);

  if (!pkg) {
    return (
      <div className="container section">
        <h2>Package not found</h2>
        <Link className="btn btn-primary" to="/packages">Back to Packages</Link>
      </div>
    );
  }

  const isGoldenTriangle = pkg.slug === 'golden-triangle-classic';
  const heroImage = PACKAGE_IMAGES[pkg.slug];
  const daysMatch = pkg.duration.match(/(\d+)\s*Day/i);
  const nightsMatch = pkg.duration.match(/(\d+)\s*Night/i);
  const customUrl = buildCustomTripUrl({
    state: STATE_DISPLAY_NAMES[pkg.state] || pkg.state,
    cities: pkg.cities.join(', '),
    days: daysMatch ? Number(daysMatch[1]) : 4,
    nights: nightsMatch ? Number(nightsMatch[1]) : 0,
    accommodation: pkg.hotelInfo?.startsWith('No hotel') ? 'No hotel required' : 'Standard Stay',
    preferences: `Interested in customizing: ${pkg.title}`
  });

  return (
    <section className="section">
      <div className="container">
        <div style={{ marginBottom: '1rem', fontSize: '0.82rem', color: 'var(--theme-muted)' }}>
          <Link to="/packages">Packages</Link> / <span>{pkg.title}</span>
        </div>

        {isGoldenTriangle ? (
          <div className="gt-page-hero-wrap">
            <GoldenTriangleShowcase pkg={pkg} mode="page" />
          </div>
        ) : (
          <div className="pkg-detail-hero">
            {heroImage && (
              <div className="pkg-detail-photo">
                <img src={heroImage} alt={pkg.title} />
              </div>
            )}
            <div className="pkg-detail-summary">
              <span className="badge">{pkg.category} • {pkg.duration}</span>
              <h1>{pkg.title}</h1>
              <p className="muted">Cities: {pkg.cities.join(' → ')} | Vehicle: {pkg.vehicle}</p>
              <p className="muted">{pkg.hotelInfo}</p>
              <h2>Indicative Starting Fare: {formatPrice(pkg.priceINR)}</h2>
              <p className="muted">{pkg.priceBasis}</p>
              <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link to={customUrl} className="btn btn-primary">Customize This Trip <ArrowRight size={15} /></Link>
                <Link to="/contact" className="btn btn-outline">Request Final Quote</Link>
              </div>
            </div>
          </div>
        )}

        <PackageItineraryDetails pkg={pkg} variant="page" />
      </div>
    </section>
  );
}
