import { Link, useParams } from 'react-router-dom';
import { PACKAGES } from '../data/catalog';
import { useCurrency } from '../context/CurrencyContext';

export default function PackageDetails() {
  const { slug } = useParams();
  const { formatPrice } = useCurrency();
  const pkg = PACKAGES.find((p) => p.slug === slug);

  if (!pkg) return <div className="container section"><h2>Package not found</h2><Link to="/packages">Back to Packages</Link></div>;

  return (
    <section className="section">
      <div className="container">
        <span className="badge">{pkg.category} • {pkg.duration}</span>
        <h1>{pkg.title}</h1>
        <p className="muted">Cities: {pkg.cities.join(' → ')} | Vehicle: {pkg.vehicle}</p>
        <h2>Indicative Starting Fare: {formatPrice(pkg.priceINR)}</h2>
        <p className="muted">{pkg.priceBasis}</p>

        <div className="grid-2" style={{ marginTop: '1.5rem' }}>
          <div className="card"><div className="card-body">
            <h3>Day-Wise Itinerary</h3>
            <ol>{pkg.itinerary.map((d) => <li key={d}>{d}</li>)}</ol>
          </div></div>
          <div className="card"><div className="card-body">
            <h3>Inclusions</h3>
            <ul>{pkg.inclusions.map((i) => <li key={i}>{i}</li>)}</ul>
            <h3>Exclusions</h3>
            <ul>{pkg.exclusions.map((e) => <li key={e}>{e}</li>)}</ul>
          </div></div>
        </div>
        <div style={{ marginTop: '1.5rem', display: 'flex', gap: 10 }}>
          <Link to="/custom-trip" className="btn btn-primary">Customize This Trip</Link>
          <Link to="/contact" className="btn btn-outline">Request Final Quote</Link>
        </div>
      </div>
    </section>
  );
}
