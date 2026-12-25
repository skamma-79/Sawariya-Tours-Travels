import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { updatePageMeta } from '../utils/seo';

export default function ExploreIndia() {
  const { allThemes, setActiveState } = useTheme();

  useEffect(() => {
    updatePageMeta({
      title: 'Explore India by State | Sawariya Tours and Travels',
      description: 'Discover Rajasthan, Delhi, Uttar Pradesh, Goa, Kerala, Kashmir & Himachal Pradesh with dynamic themes and city itineraries.',
      canonicalPath: '/explore'
    });
  }, []);

  return (
    <section className="section">
      <div className="container">
        <h1>Explore India</h1>
        <p className="muted">Select any state to switch the website theme dynamically and explore its cities &amp; attractions.</p>
        <div className="grid-3" style={{ marginTop: '1.5rem' }}>
          {Object.values(allThemes).map((st) => (
            <div className="card" key={st.id}>
              <div style={{ height: 10, background: st.colors.primary }} />
              <div className="card-body">
                <span className="badge">{st.themeName}</span>
                <h3 style={{ marginTop: 8 }}>{st.name}</h3>
                <p className="muted">{st.tagline}</p>
                <p style={{ fontSize: '0.82rem' }}>Cities: {st.cities.map((c) => c.name).join(', ')}</p>
                <Link to={`/explore/${st.id}`} onClick={() => setActiveState(st.id)} className="btn btn-primary">
                  Explore {st.name}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
