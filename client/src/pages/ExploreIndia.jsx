import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Hotel, MapPin } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { STATE_CONTENT, STATE_DISPLAY_NAMES, buildCustomTripUrl } from '../data/stateContent';
import { updatePageMeta } from '../utils/seo';

export default function ExploreIndia() {
  const { allThemes, setActiveState } = useTheme();

  useEffect(() => {
    updatePageMeta({
      title: 'Explore India by State | Sawariya Tour and Travels',
      description: 'Discover Rajasthan, Delhi, Uttar Pradesh, Goa, Kerala, Kashmir & Himachal Pradesh with multi-city tours, optional hotel stays and custom trip planning.',
      canonicalPath: '/explore'
    });
  }, []);

  const states = Object.values(allThemes).filter((st) => st.id !== 'all-india' && st.id !== 'jaipur');

  return (
    <section className="section state-cities-section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-kicker">— &nbsp; DESTINATIONS ACROSS INDIA</span>
            <h1>Explore India by State</h1>
            <p className="muted">Choose any state to view multi-city routes, unique destination guides, hotel stay options, packages and state-specific custom trip planning.</p>
          </div>
        </div>

        <div className="explore-state-grid">
          {states.map((st) => {
            const content = STATE_CONTENT[st.id] || {};
            const displayName = STATE_DISPLAY_NAMES[st.id] || st.name;
            const customUrl = buildCustomTripUrl({
              state: displayName,
              cities: content.suggestedCitiesText || st.cities.map((c) => c.name).join(', '),
              days: content.suggestedDays || 4,
              nights: content.suggestedNights || 3,
              accommodation: content.defaultAccommodation || 'Standard Stay',
              vehicle: content.recommendedVehicle || 'Maruti Suzuki Ertiga'
            });

            return (
              <article className="state-city-card explore-state-card" key={st.id}>
                <Link
                  to={`/explore/${st.id}`}
                  className="state-city-media"
                  onClick={() => setActiveState(st.id)}
                >
                  <img src={content.heroImage} alt={`${st.name} travel guide`} loading="lazy" />
                  <span className="state-city-stay-pill">{st.themeName}</span>
                </Link>
                <div className="state-city-body">
                  <h3><Link to={`/explore/${st.id}`} onClick={() => setActiveState(st.id)}>{st.name}</Link></h3>
                  <p>{st.tagline}</p>
                  <div className="state-tags">
                    {st.cities.slice(0, 4).map((c) => <span key={c.id}>{c.name}</span>)}
                    {st.cities.length > 4 && <span>+{st.cities.length - 4} more</span>}
                  </div>
                  <div className="explore-state-meta">
                    <span><MapPin size={13} /> {st.cities.length} destinations</span>
                    <span><CalendarDays size={13} /> {content.idealDuration || '4–6 Days'}</span>
                    <span><Hotel size={13} /> Car + Optional Hotel</span>
                  </div>
                  <div className="state-city-actions">
                    <Link
                      to={`/explore/${st.id}`}
                      onClick={() => setActiveState(st.id)}
                      className="btn btn-primary"
                    >
                      Explore {st.name} <ArrowRight size={15} />
                    </Link>
                    <Link to={customUrl} className="btn btn-outline">
                      Custom Trip
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
