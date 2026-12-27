import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Hotel, MapPin } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCatalog } from '../context/CatalogContext';
import { buildCustomTripUrl } from '../utils/customTrip';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import { updatePageMeta } from '../utils/seo';

export default function ExploreIndia() {
  const { setActiveState } = useTheme();
  const { exploreStates, statesLoading, statesError, reloadStates } = useCatalog();

  useEffect(() => {
    updatePageMeta({
      title: 'Explore India by State | Sawariya Tour and Travels',
      description: 'Discover Rajasthan, Delhi, Uttar Pradesh, Goa, Kerala, Kashmir & Himachal Pradesh with multi-city tours, optional hotel stays and custom trip planning.',
      canonicalPath: '/explore'
    });
  }, []);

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

        {statesLoading && exploreStates.length === 0 ? (
          <LoadingSkeletonGrid count={6} columns={3} />
        ) : statesError && exploreStates.length === 0 ? (
          <ApiErrorState message={statesError} onRetry={reloadStates} />
        ) : exploreStates.length === 0 ? (
          <EmptyCatalogState
            title="No destinations available right now"
            description="Check back shortly or contact our team for tailor-made India itineraries."
          />
        ) : (
          <div className="explore-state-grid">
            {exploreStates.map((st) => {
              const stateCities = Array.isArray(st.cities) ? st.cities : [];
              const customUrl = buildCustomTripUrl({
                state: st.name,
                cities: st.suggestedCitiesText || stateCities.map((c) => c.name).join(', '),
                days: st.suggestedDays || 4,
                nights: st.suggestedNights || 3,
                accommodation: st.defaultAccommodation || 'Standard Stay',
                vehicle: st.recommendedVehicle || 'Maruti Suzuki Ertiga'
              });

              return (
                <article className="state-city-card explore-state-card" key={st.slug}>
                  <Link
                    to={`/explore/${st.slug}`}
                    className="state-city-media"
                    onClick={() => setActiveState(st.slug)}
                  >
                    <img src={st.heroImage || st.cardImage} alt={`${st.name} travel guide`} loading="lazy" />
                    <span className="state-city-stay-pill">{st.themeName || st.name}</span>
                  </Link>
                  <div className="state-city-body">
                    <h3><Link to={`/explore/${st.slug}`} onClick={() => setActiveState(st.slug)}>{st.name}</Link></h3>
                    <p>{st.tagline || st.intro}</p>
                    <div className="state-tags">
                      {stateCities.slice(0, 4).map((c) => <span key={c.slug || c.id}>{c.name}</span>)}
                      {stateCities.length > 4 && <span>+{stateCities.length - 4} more</span>}
                    </div>
                    <div className="explore-state-meta">
                      <span><MapPin size={13} /> {stateCities.length} destinations</span>
                      <span><CalendarDays size={13} /> {st.idealDuration || '4–6 Days'}</span>
                      <span><Hotel size={13} /> Car + Optional Hotel</span>
                    </div>
                    <div className="state-city-actions">
                      <Link
                        to={`/explore/${st.slug}`}
                        onClick={() => setActiveState(st.slug)}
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
        )}
      </div>
    </section>
  );
}
