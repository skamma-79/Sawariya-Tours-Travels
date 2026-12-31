import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight, CalendarDays, CarFront, CheckCircle2, Clock, Compass,
  Hotel, MapPin, ShieldCheck, Sparkles
} from 'lucide-react';
import WhatsAppIcon from '../components/layout/WhatsAppIcon';
import { useTheme } from '../context/ThemeContext';
import { normalizeState, useCatalog } from '../context/CatalogContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { fetchStateBySlug } from '../services/api';
import { buildCustomTripUrl } from '../utils/customTrip';
import PackageCard from '../components/packages/PackageCard';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { buildBreadcrumbListSchema, formatSeoTitle, resolveAbsoluteUrl, updatePageMeta } from '../utils/seo';
import './StateCityDetails.css';

const highlightIcons = [Compass, Hotel, CarFront, ShieldCheck];

export default function StateDetails() {
  const { stateId } = useParams();
  const { setActiveState } = useTheme();
  const { packages: allPackages, packagesLoading, packagesError, reloadPackages } = useCatalog();
  const { currency } = useCurrency();
  const { language } = useLanguage();

  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const loadState = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      const res = await fetchStateBySlug(stateId);
      const raw = res?.data?.data?.state || res?.data?.state;
      const normalized = normalizeState(raw);
      if (!normalized) {
        setNotFound(true);
        setState(null);
      } else {
        setState(normalized);
      }
    } catch (err) {
      setState(null);
      if (err?.response?.status === 404) {
        setNotFound(true);
      } else {
        setError((err?.code === 'HTML_RESPONSE_ERROR' ? err.message : '') || err?.response?.data?.message || 'Unable to load destination guide right now.');
      }
    } finally {
      setLoading(false);
    }
  }, [stateId]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  useEffect(() => {
    if (loading || error) return;
    if (notFound || !state) {
      updatePageMeta({
        title: 'Destination State Not Found | Sawariya Travels',
        description: 'The requested destination guide could not be found. Explore Rajasthan, Delhi, Uttar Pradesh, Goa, Kerala, Kashmir and Himachal Pradesh private tours.',
        canonicalPath: null,
        robots: 'noindex, follow'
      });
      return;
    }
    setActiveState(state.slug);
    const canonicalPath = state.slug === 'jaipur' ? '/explore/rajasthan/jaipur' : `/explore/${state.slug}`;
    const cityAttractions = (state.cities || []).map((c) => ({
      '@type': 'TouristAttraction',
      name: c.name,
      description: c.description || c.subtitle || `${c.name} in ${state.name}`,
      url: resolveAbsoluteUrl(`/explore/${state.slug === 'jaipur' ? 'rajasthan' : state.slug}/${c.slug}`)
    }));

    const topCities = (state.cities || []).slice(0, 4).map((c) => c.name).join(', ');
    const stateDesc = `Plan ${state.name} private chauffeur tours${topCities ? ` across ${topCities}` : ''} (${state.idealDuration || '4–6 Days'}) with AC cars, optional 3★–5★ stays & transparent pricing.`;
    updatePageMeta({
      title: formatSeoTitle(`${state.name} Private Chauffeur Tours`, { fallback: `${state.name} Private Tours` }),
      description: stateDesc.length <= 155 ? stateDesc : (state.tagline || state.intro || stateDesc),
      canonicalPath,
      robots: 'index, follow',
      image: state.heroImage || state.cardImage,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema([
            { name: 'Home', path: '/' },
            { name: 'Explore India', path: '/explore' },
            { name: state.name, path: canonicalPath }
          ]),
          {
            '@type': 'TouristDestination',
            name: `${state.name}, India`,
            description: state.intro || state.tagline,
            url: resolveAbsoluteUrl(canonicalPath),
            image: state.heroImage ? resolveAbsoluteUrl(state.heroImage) : undefined,
            includesAttraction: cityAttractions
          }
        ].filter(Boolean)
      }
    });
  }, [loading, error, notFound, state, setActiveState]);

  if (loading) {
    return (
      <div className="state-page">
        <div className="container section">
          <LoadingSkeletonGrid count={3} columns={3} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="state-page">
        <div className="container section">
          <ApiErrorState message={error} onRetry={loadState} />
        </div>
      </div>
    );
  }

  if (notFound || !state) {
    return (
      <div className="state-page">
        <div className="container section">
          <h1>Destination not found</h1>
          <p className="muted">Please choose a state from Explore India to view curated tours and hotel stay options.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link className="btn btn-primary" to="/explore">Back to Explore India</Link>
            <Link className="btn btn-outline" to="/packages">Browse Packages</Link>
          </div>
        </div>
      </div>
    );
  }

  const displayName = state.name;
  const stateCustomUrl = buildCustomTripUrl({
    state: displayName,
    cities: state.suggestedCitiesText || state.cities.map((c) => c.name).join(', '),
    days: state.suggestedDays || 4,
    nights: state.suggestedNights || 3,
    accommodation: state.defaultAccommodation || 'Standard Stay',
    vehicle: state.recommendedVehicle || 'Maruti Suzuki Ertiga'
  });

  const cities = state.cities.map((city) => ({
    ...city,
    subtitle: city.subtitle || `Private guide to ${city.name}`,
    description: city.description || `Explore ${city.name} at your own pace with comfortable AC chauffeur service and optional hotel stay arrangements.`,
    image: city.image || state.heroImage,
    highlights: city.highlights?.length ? city.highlights : city.attractions.slice(0, 3),
    idealStay: city.idealStay || '1–2 nights',
    hotelNote: city.hotelNote || 'Optional 3★ / 4★ / 5★ hotel stays available on request.'
  }));

  const statePackages = allPackages.filter((item) =>
    state.slug === 'jaipur'
      ? (item.cities || []).some((city) => String(city).toLowerCase() === 'jaipur') && item.state === 'rajasthan'
      : item.state === state.slug
  );
  const curatedMatches = state.relatedPackageSlugs?.length
    ? state.relatedPackageSlugs
        .map((slug) => allPackages.find((item) => item.slug === slug))
        .filter((item) =>
          item && (state.slug === 'jaipur'
            ? item.slug === 'jaipur-same-day-sightseeing'
            : item.state === state.slug)
        )
    : [];
  const packages = curatedMatches.length ? curatedMatches : statePackages;

  const whatsappUrl = buildWhatsAppUrl({
    page: `/explore/${state.slug}`,
    item: `${displayName} Custom Tour (Car + Optional Hotel Stay)`,
    currency,
    language
  });

  return (
    <div className="state-page">
      <nav className="state-breadcrumb" aria-label="Breadcrumbs">
        <div className="container">
          <ol className="breadcrumb-list">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/explore">India</Link></li>
            <li><span aria-current="page">{state.name}</span></li>
          </ol>
        </div>
      </nav>

      <section className="state-hero">
        <img
          src={state.heroImage}
          alt={`${state.name} private chauffeur tours — ${state.heroSlides?.[0]?.caption || state.tagline}`}
          width={1280}
          height={720}
          className="state-hero-img"
          loading="eager"
          fetchpriority="high"
          decoding="async"
        />
        <div className="container state-hero-content">
          <span className="state-eyebrow"><Sparkles size={14} />{state.eyebrow || `${state.themeName || state.name} · PRIVATE TOURS`}</span>
          <h1>{state.name} Private Chauffeur Tours</h1>
          <p>{state.intro || state.tagline}</p>
          <div className="state-hero-meta">
            <span className="state-season"><CalendarDays size={16} /> Best time: {state.bestTime}</span>
            <span className="state-season"><Clock size={16} /> Ideal stay: {state.idealDuration}</span>
            <span className="state-season"><Hotel size={16} /> Car-only or Car + Hotel Stay</span>
          </div>
          <div className="state-hero-actions">
            <Link className="btn btn-accent" to={stateCustomUrl}>
              Build {state.name} Custom Trip <ArrowRight size={16} />
            </Link>
            <a className="btn btn-ghost-light" href="#state-packages">
              View {state.name} Packages
            </a>
            <a className="btn btn-whatsapp" href={whatsappUrl} target="_blank" rel="noreferrer">
              <WhatsAppIcon size={17} /> WhatsApp Quote
            </a>
          </div>
        </div>
      </section>

      <section className="section state-services-section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-kicker">— &nbsp; WHAT WE ARRANGE IN {state.name.toUpperCase()}</span>
              <h2>Multi-place travel, private car &amp; hotel stay</h2>
              <p className="muted">
                Begin from {state.arrivalHubs} in a private AC {state.recommendedVehicle || 'chauffeur car'}, choosing car-only sightseeing or bundled {state.name} hotel stays over a recommended {state.idealDuration} window.
              </p>
            </div>
          </div>
          <div className="state-highlight-grid">
            {state.highlights.map((item, index) => {
              const Icon = highlightIcons[index % highlightIcons.length];
              return (
                <article className="state-highlight-card" key={item.title}>
                  <span className="state-highlight-icon"><Icon size={20} /></span>
                  <h3>{item.title}</h3>
                  <p>{item.copy}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section state-packages-section" id="state-packages">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-kicker">— &nbsp; CURATED {state.name.toUpperCase()} PACKAGES</span>
              <h2>Popular {state.name} packages</h2>
              <p className="muted">Curated {state.name} private-car itineraries ({state.bestTime} prime season) you can book as-is or tailor with extra stops and hotel tiers.</p>
            </div>
            <Link className="text-link" to={state.slug === 'jaipur' ? '/packages?state=rajasthan' : `/packages?state=${encodeURIComponent(state.slug)}`}>View all {state.name} packages <ArrowRight size={15} /></Link>
          </div>
          {packagesLoading ? (
            <LoadingSkeletonGrid count={3} columns={3} />
          ) : packagesError ? (
            <ApiErrorState message={packagesError} onRetry={reloadPackages} />
          ) : packages.length ? (
            <div className="grid-3">
              {packages.map((pkg) => <PackageCard key={pkg.slug} pkg={pkg} />)}
            </div>
          ) : (
            <EmptyCatalogState title={`No packages listed for ${state.name} yet`} />
          )}
        </div>
      </section>

      <section className="section state-stays-section">
        <div className="container">
          <div className="state-stays-layout">
            <div>
              <div className="section-header" style={{ marginBottom: '1.35rem' }}>
                <div>
                  <span className="section-kicker">— &nbsp; HOTEL &amp; STAY OPTIONS</span>
                  <h2>Stay comfortably in {state.name}</h2>
                  <p className="muted">Hotel stay is optional and confirmed separately with clear room categories in your written quotation.</p>
                </div>
              </div>
              <div className="state-hotel-grid">
                {state.hotelTiers.map((hotel) => (
                  <article className="state-hotel-card" key={hotel.tier}>
                    <div className="state-hotel-top">
                      <span className="badge">{hotel.tag}</span>
                      <Hotel size={18} className="state-hotel-icon" />
                    </div>
                    <h3>{hotel.tier}</h3>
                    <p>{hotel.copy}</p>
                  </article>
                ))}
              </div>
            </div>

            <aside className="state-route-panel">
              <span className="section-kicker"><Compass size={14} /> SAMPLE MULTI-PLACE ROUTE</span>
              <h3>Suggested {state.name} circuit</h3>
              <ol className="state-route-list">
                {state.sampleRoute.map((stop) => (
                  <li key={`${stop.day}-${stop.title}`}>
                    <span className="state-route-day">{stop.day}</span>
                    <div>
                      <strong>{stop.title}</strong>
                      <p>{stop.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link to={stateCustomUrl} className="btn btn-accent" style={{ width: '100%' }}>
                Customize This {state.name} Route <ArrowRight size={15} />
              </Link>
            </aside>
          </div>
        </div>
      </section>

      <section className="section state-cities-section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-kicker">— &nbsp; PLACES &amp; CITIES TO EXPLORE</span>
              <h2>Where we take you in {state.name}</h2>
              <p className="muted">
                Explore {cities.slice(0, 4).map((c) => c.name).join(', ')}{cities.length > 4 ? ` and ${cities.length - 4} more stops` : ''} across {state.name} — each city guide lists sights, ideal stay duration, and direct chauffeur customization.
              </p>
            </div>
            <Link className="text-link" to={stateCustomUrl}>
              Combine multiple cities <ArrowRight size={15} />
            </Link>
          </div>
          <div className="state-city-grid">
            {cities.map((city) => {
              const cityCustomUrl = buildCustomTripUrl({
                state: displayName,
                cities: city.name,
                days: 2,
                nights: 1,
                accommodation: state.defaultAccommodation,
                vehicle: state.recommendedVehicle
              });
              return (
                <article className="state-city-card" key={city.slug}>
                  <Link to={`/explore/${state.slug}/${city.slug}`} className="state-city-media">
                    <img src={city.image} alt={`${city.name} sightseeing landmarks and heritage in ${state.name}`} width={640} height={360} loading="lazy" decoding="async" />
                    <span className="state-city-stay-pill"><Clock size={12} /> {city.idealStay}</span>
                  </Link>
                  <div className="state-city-body">
                    <h3><Link to={`/explore/${state.slug}/${city.slug}`}>{city.name}</Link></h3>
                    <span className="state-city-subtitle">{city.subtitle}</span>
                    <p>{city.description}</p>
                    <div className="state-tags">
                      {city.highlights.map((item) => <span key={item}>{item}</span>)}
                    </div>
                    <p className="state-city-hotel"><Hotel size={14} /> {city.hotelNote}</p>
                    <div className="state-city-actions">
                      <Link to={`/explore/${state.slug}/${city.slug}`} className="state-city-link">
                        Explore guide <ArrowRight size={15} />
                      </Link>
                      <Link to={cityCustomUrl} className="state-city-custom">
                        Customize {city.name}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section state-custom-cta-section">
        <div className="container">
          <div className="state-custom-banner">
            <div className="state-custom-copy">
              <span className="section-kicker"><Sparkles size={14} /> TAILOR-MADE {state.name.toUpperCase()} TRIP</span>
              <h2>Build your custom {state.name} itinerary</h2>
              <p>
                Pick your exact cities ({state.suggestedCitiesText}), travel dates, hotel stay preference
                (or car-only), and vehicle category. Our Delhi, UP &amp; Rajasthan team reviews every request personally and sends a transparent quote.
              </p>
              <ul className="state-custom-points">
                <li><CheckCircle2 size={15} /> Multi-city sightseeing across {state.name}</li>
                <li><CheckCircle2 size={15} /> Optional 3★ / 4★ / 5★ hotel stay included in quote</li>
                <li><CheckCircle2 size={15} /> Pre-filled for {state.name} ({state.suggestedDays}D / {state.suggestedNights}N suggested)</li>
              </ul>
              <div className="state-hero-actions">
                <Link className="btn btn-accent" to={stateCustomUrl}>
                  Start {state.name} Custom Trip <ArrowRight size={16} />
                </Link>
                <Link className="btn btn-ghost-light" to={`/fleet?state=${encodeURIComponent(state.slug)}#car-rental-builder`}>
                  Hire {state.name} Chauffeur Car
                </Link>
                <Link className="btn btn-ghost-light" to={`/book-a-ride?state=${encodeURIComponent(state.slug)}`}>
                  Outstation Cab Fares
                </Link>
                <a className="btn btn-ghost-light" href={whatsappUrl} target="_blank" rel="noreferrer">
                  <WhatsAppIcon size={17} /> Ask on WhatsApp
                </a>
              </div>
            </div>
            <div className="state-facts-card">
              <h3>Quick {state.name} Travel Info</h3>
              <dl>
                <div><dt><CalendarDays size={14} /> Best Season</dt><dd>{state.bestTime}</dd></div>
                <div><dt><Clock size={14} /> Ideal Duration</dt><dd>{state.idealDuration}</dd></div>
                <div><dt><MapPin size={14} /> Tour Starting Hubs</dt><dd>{state.arrivalHubs}</dd></div>
                <div><dt><CarFront size={14} /> Recommended Car</dt><dd>{state.recommendedVehicle}</dd></div>
              </dl>
              <p className="state-tip"><strong>Chauffeur Tip:</strong> {state.travelTip}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
