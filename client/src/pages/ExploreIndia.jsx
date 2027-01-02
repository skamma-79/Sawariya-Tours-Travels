import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Hotel, MapPin } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCatalog } from '../context/CatalogContext';
import { buildCustomTripUrl } from '../utils/customTrip';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import PageBreadcrumb from '../components/common/PageBreadcrumb';
import { buildBreadcrumbListSchema, resolveAbsoluteUrl, TRAVEL_AGENCY_ID, updatePageMeta, WEBSITE_ID } from '../utils/seo';
import './StateCityDetails.css';

export default function ExploreIndia() {
  const { setActiveState } = useTheme();
  const { exploreStates, statesLoading, statesError, reloadStates } = useCatalog();

  useEffect(() => {
    const stateListItems = exploreStates.map((st, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: st.name,
      url: resolveAbsoluteUrl(`/explore/${st.slug}`)
    }));

    updatePageMeta({
      title: 'India Private Tours by State | Sawariya Tours & Travels',
      description: 'Explore curated India private tours across Rajasthan, Delhi NCR, Uttar Pradesh, Goa, Kerala, Kashmir & Himachal with personal chauffeurs & clear pricing.',
      canonicalPath: '/explore',
      robots: 'index, follow',
      image: '/images/home/jaipur-hawa-mahal.webp',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema([
            { name: 'Home', path: '/' },
            { name: 'Explore India', path: '/explore' }
          ]),
          {
            '@type': 'CollectionPage',
            name: 'India Private Tours by State & Circuit',
            url: resolveAbsoluteUrl('/explore'),
            isPartOf: { '@id': WEBSITE_ID },
            about: { '@id': TRAVEL_AGENCY_ID },
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: stateListItems
            }
          }
        ].filter(Boolean)
      }
    });
  }, [exploreStates]);

  return (
    <section className="section state-cities-section">
      <div className="container">
        <PageBreadcrumb items={[{ name: 'Home', path: '/' }, { name: 'Explore India', path: '/explore' }]} />
        <div className="section-header">
          <div>
            <span className="section-kicker">— &nbsp; DESTINATIONS ACROSS INDIA</span>
            <h1>India Private Tours by State &amp; Circuit</h1>
            <p className="muted">Plan multi-city India private tours across seven flagship regions — Rajasthan, Delhi / NCR, Uttar Pradesh, Goa, Kerala, Kashmir, and Himachal Pradesh — with one dedicated AC vehicle, an experienced chauffeur, and optional 3★–5★ hotel stays.</p>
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
                    <img src={st.heroImage || st.cardImage} alt={`${st.name} private car travel guide and landmarks`} width={640} height={360} loading="lazy" decoding="async" />
                    <span className="state-city-stay-pill">{st.themeName || st.name}</span>
                  </Link>
                  <div className="state-city-body">
                    <h2><Link to={`/explore/${st.slug}`} onClick={() => setActiveState(st.slug)}>{st.name}</Link></h2>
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

        <aside className="city-stay-box" style={{ marginTop: '2.25rem' }}>
          <div>
            <span className="section-kicker">— &nbsp; MULTI-STATE ROUTE PLANNING</span>
            <h2>Connecting Delhi, Rajasthan &amp; Uttar Pradesh Seamlessly</h2>
            <p className="muted">
              Most international itineraries begin at Delhi Airport (IGI) and continue overland by private AC sedan or Innova Crysta through Agra, Jaipur, Udaipur, or Varanasi. Pick an individual state above or compare ready packages and outstation fares.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to="/packages" className="btn btn-primary">Compare Tour Packages <ArrowRight size={15} /></Link>
            <Link to="/book-a-ride" className="btn btn-outline">Check Intercity Cab Fares</Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
