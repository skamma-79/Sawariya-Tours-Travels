import { Link, useParams } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

export default function CityDetails() {
  const { stateId, cityId } = useParams();
  const { allThemes } = useTheme();
  const state = allThemes[stateId];
  const city = state?.cities.find((c) => c.id === cityId);

  if (!state || !city) return <div className="container section"><h2>City not found</h2><Link to="/explore">Back to Explore India</Link></div>;

  return (
    <section className="section">
      <div className="container">
        <p className="muted"><Link to="/explore">India</Link> → <Link to={`/explore/${state.id}`}>{state.name}</Link> → {city.name}</p>
        <h1>{city.name} Travel Guide &amp; Private Chauffeur Tours</h1>
        <p className="muted">Plan sightseeing, airport transfers, and hotel-inclusive or car-only packages in {city.name}.</p>

        <h2>Top Tourist Attractions in {city.name}</h2>
        <div className="grid-3">
          {city.attractions.map((a) => (
            <div className="card" key={a}><div className="card-body"><h4>{a}</h4><p className="muted">Available in custom &amp; fixed sightseeing itineraries.</p></div></div>
          ))}
        </div>
        <div style={{ marginTop: '1.5rem', display: 'flex', gap: 10 }}>
          <Link to="/custom-trip" className="btn btn-primary">Build {city.name} Custom Trip</Link>
          <Link to="/book-a-ride" className="btn btn-outline">Book {city.name} Taxi</Link>
        </div>
      </div>
    </section>
  );
}
