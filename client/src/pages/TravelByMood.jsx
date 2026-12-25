import { MOODS } from '../data/catalog';
import { Link } from 'react-router-dom';

export default function TravelByMood() {
  return (
    <section className="section">
      <div className="container">
        <h1>Travel by Mood</h1>
        <p className="muted">Choose your travel experience instead of just picking a map pin.</p>
        <div className="grid-3" style={{ marginTop: '1.5rem' }}>
          {MOODS.map((m) => (
            <div className="card" key={m}><div className="card-body">
              <h3>{m}</h3>
              <p className="muted">Curated private chauffeur itineraries tailored for {m.toLowerCase()}.</p>
              <Link to="/custom-trip" className="btn btn-outline">Plan This Mood</Link>
            </div></div>
          ))}
        </div>
      </div>
    </section>
  );
}
