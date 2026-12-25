import { INITIAL_FLEET } from '../data/catalog';
import { useCurrency } from '../context/CurrencyContext';
import { Link } from 'react-router-dom';

export default function VehicleRental() {
  const { formatPrice } = useCurrency();
  return (
    <section className="section">
      <div className="container">
        <h1>Vehicle Rental &amp; Private Chauffeur Fleet</h1>
        <p className="muted">Phase 1 confirmed fleet catalog. Larger vehicles (Tempo Traveller, Force Urbania, Minibus, Luxury Coach) can be arranged via partner network on request.</p>
        <div className="grid-2" style={{ marginTop: '1.5rem' }}>
          {INITIAL_FLEET.map((v) => (
            <div className="card" key={v.id}><div className="card-body">
              <span className="badge">{v.category}</span>
              <h3 style={{ marginTop: 8 }}>{v.name}</h3>
              <p className="muted">{v.passengers} • {v.luggage} • {v.ac}</p>
              <p><strong>Ideal For:</strong> {v.idealFor}</p>
              <p><strong>Indicative Tariff:</strong> {formatPrice(v.ratePerKmINR)}/km (Min. day: {formatPrice(v.perDayMinINR)})</p>
              <p className="muted" style={{ fontSize: '0.78rem' }}>{v.status}</p>
              <Link to="/book-a-ride" className="btn btn-primary">Book This Vehicle</Link>
            </div></div>
          ))}
        </div>
      </div>
    </section>
  );
}
