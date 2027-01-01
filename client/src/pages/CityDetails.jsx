import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CarFront, Clock, Hotel, MapPin, Sparkles } from 'lucide-react';
import WhatsAppIcon from '../components/layout/WhatsAppIcon';
import { useTheme } from '../context/ThemeContext';
import { normalizeCity, normalizeState, useCatalog } from '../context/CatalogContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { fetchCityBySlug } from '../services/api';
import { buildCustomTripUrl } from '../utils/customTrip';
import PackageCard from '../components/packages/PackageCard';
import { ApiErrorState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { buildBreadcrumbListSchema, formatSeoTitle, resolveAbsoluteUrl, updatePageMeta } from '../utils/seo';
import './StateCityDetails.css';

export default function CityDetails() {
  const { stateId, cityId } = useParams();
  const { setActiveState } = useTheme();
  const { packages: allPackages } = useCatalog();
  const { currency } = useCurrency();
  const { language } = useLanguage();

  const [state, setState] = useState(null);
  const [city, setCity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const loadCity = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      const res = await fetchCityBySlug(stateId, cityId);
      const rawState = res?.data?.data?.state || res?.data?.state;
      const rawCity = res?.data?.data?.city || res?.data?.city;
      const normalizedState = normalizeState(rawState);
      const normalizedCity = normalizeCity(rawCity, normalizedState);
      if (!normalizedState || !normalizedCity) {
        setNotFound(true);
        setState(null);
        setCity(null);
      } else {
        setState(normalizedState);
        setCity(normalizedCity);
      }
    } catch (err) {
      setState(null);
      setCity(null);
      if (err?.response?.status === 404) {
        setNotFound(true);
      } else {
        setError((err?.code === 'HTML_RESPONSE_ERROR' ? err.message : '') || err?.response?.data?.message || 'Unable to load city guide right now.');
      }
    } finally {
      setLoading(false);
    }
  }, [stateId, cityId]);

  useEffect(() => {
    loadCity();
  }, [loadCity]);

  useEffect(() => {
    if (loading || error) return;
    if (notFound || !state || !city) {
      updatePageMeta({
        title: 'City Travel Guide Not Found | Sawariya Travels',
        description: 'The requested city travel guide could not be found. Browse India destinations, cities and private chauffeur sightseeing tours on Sawariya Tour and Travels.',
        canonicalPath: null,
        robots: 'noindex, follow'
      });
      return;
    }
    setActiveState(state.slug);
    const cityPath = `/explore/${state.slug}/${city.slug}`;
    const attractionList = Array.isArray(city.attractionItems) && city.attractionItems.length
      ? city.attractionItems
      : (city.attractions || []).map((item) => (typeof item === 'string' ? { name: item, description: '' } : item));
    updatePageMeta({
      title: formatSeoTitle(`${city.name}, ${state.name} Car Tours`, { fallback: `${city.name} Private Car Tours` }),
      description: city.description || `Explore ${city.name}, ${state.name} by private AC chauffeur car with sightseeing stops, local travel tips and optional hotel stays.`,
      canonicalPath: cityPath,
      robots: 'index, follow',
      image: city.image || state.heroImage,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema([
            { name: 'Home', path: '/' },
            { name: 'India', path: '/explore' },
            { name: state.name, path: `/explore/${state.slug}` },
            { name: city.name, path: cityPath }
          ]),
          {
            '@type': 'TouristDestination',
            name: `${city.name}, ${state.name}`,
            description: city.description || city.subtitle,
            url: resolveAbsoluteUrl(cityPath),
            image: (city.image || state.heroImage) ? resolveAbsoluteUrl(city.image || state.heroImage) : undefined,
            includesAttraction: attractionList.map((attraction) => ({
              '@type': 'TouristAttraction',
              name: attraction.name,
              ...(attraction.description ? { description: attraction.description } : {})
            }))
          }
        ].filter(Boolean)
      }
    });
  }, [loading, error, notFound, state, city, stateId, setActiveState]);

  if (loading) {
    return (
      <div className="city-page">
        <div className="container section">
          <LoadingSkeletonGrid count={3} columns={3} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="city-page">
        <div className="container section">
          <ApiErrorState message={error} onRetry={loadCity} />
        </div>
      </div>
    );
  }

  if (notFound || !state || !city) {
    return (
      <div className="city-page">
        <div className="container section">
          <h1>City not found</h1>
          <p className="muted">This city travel guide is unavailable. Browse active India destinations and tour packages below.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link className="btn btn-primary" to="/explore">Back to Explore India</Link>
            <Link className="btn btn-outline" to="/packages">Browse Packages</Link>
          </div>
        </div>
      </div>
    );
  }

  const displayName = state.name;
  const heroImage = city.image || state.heroImage;
  const description = city.description || `Explore ${city.name} in ${state.name} with a private AC car, flexible sightseeing stops, and optional hotel stay arrangements.`;
  const idealStay = city.idealStay || '1–2 nights';
  const hotelNote = city.hotelNote || 'Optional 3★ / 4★ / 5★ hotel stays can be added to your itinerary.';
  const cityAttractions = Array.isArray(city.attractionItems) && city.attractionItems.length
    ? city.attractionItems
    : (city.attractions || []).map((item) => (typeof item === 'string' ? { name: item, description: '' } : item));

  const customCityUrl = buildCustomTripUrl({
    state: displayName,
    cities: city.name,
    days: 2,
    nights: 1,
    accommodation: state.defaultAccommodation || 'Standard Stay',
    vehicle: state.recommendedVehicle || 'Maruti Suzuki Ertiga'
  });

  const normalizeToken = (val = '') => val.toLowerCase().trim();
  const cityTokens = new Set(
    [city.slug, city.name, ...String(city.name || '').split(/&|,|\band\b/i)]
      .map(normalizeToken)
      .filter(Boolean)
  );
  if (city.slug === 'new-delhi' || city.slug === 'old-delhi') {
    cityTokens.add('delhi');
  }

  const matchingPackages = allPackages
    .filter((pkg) =>
      (pkg.cities || []).some((pkgCity) => cityTokens.has(normalizeToken(pkgCity)))
    )
    .slice(0, 3);

  const whatsappUrl = buildWhatsAppUrl({
    page: `/explore/${state.slug}/${city.slug}`,
    item: `${city.name} (${state.name}) Tour & Taxi`,
    currency,
    language
  });

  return (
    <div className="city-page">
      <nav className="state-breadcrumb" aria-label="Breadcrumbs">
        <div className="container">
          <ol className="breadcrumb-list">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/explore">India</Link></li>
            <li><Link to={`/explore/${state.slug}`}>{state.name}</Link></li>
            <li><span aria-current="page">{city.name}</span></li>
          </ol>
        </div>
      </nav>

      <section className="state-hero city-hero">
        <img
          src={heroImage}
          alt={`${city.name}, ${state.name} private chauffeur sightseeing — ${city.subtitle || description}`}
          width={1280}
          height={720}
          className="state-hero-img"
          loading="eager"
          fetchpriority="high"
          decoding="async"
        />
        <div className="container state-hero-content">
          <span className="state-eyebrow"><Sparkles size={14} /> {(city.subtitle || state.themeName || state.name).toUpperCase()}</span>
          <h1>{city.name} Private Car Sightseeing &amp; Tour Guide</h1>
          <p>{description}</p>
          <div className="state-hero-meta">
            <span className="state-season"><Clock size={16} /> Recommended stay: {idealStay}</span>
            <span className="state-season"><Hotel size={16} /> Optional Hotel Stay Available</span>
          </div>
          <div className="state-hero-actions">
            <Link to={customCityUrl} className="btn btn-accent">
              Build {city.name} Custom Trip <ArrowRight size={16} />
            </Link>
            <Link to={`/book-a-ride?state=${encodeURIComponent(state.slug)}&tripCategory=${encodeURIComponent(city.name)}&pickup=${encodeURIComponent(city.name)}&destination=${encodeURIComponent(city.name)}`} className="btn btn-ghost-light">
              <CarFront size={16} /> Book {city.name} Taxi
            </Link>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="btn btn-whatsapp">
              <WhatsAppIcon size={17} /> WhatsApp Quote
            </a>
          </div>
        </div>
      </section>

      <section className="section state-cities-section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-kicker">— &nbsp; TOP SIGHTSEEING</span>
              <h2>Attractions covered in {city.name}</h2>
              <p className="muted">Explore {city.attractions.slice(0, 3).join(', ')}{city.attractions.length > 3 ? ` and more across ${city.name}` : ''} in a private AC car with flexible photo stops and chauffeur guidance.</p>
            </div>
          </div>
          <div className="grid-3">
            {cityAttractions.map((attraction) => (
              <article className="state-highlight-card" key={attraction.name}>
                <span className="state-highlight-icon"><MapPin size={18} /></span>
                <h3>{attraction.name}</h3>
                <p>
                  {attraction.description || `${attraction.name} in ${city.name} (${state.name}) — covered in flexible private AC car itineraries with doorstep hotel pickup.`}
                </p>
              </article>
            ))}
          </div>

          <div className="city-stay-box">
            <div>
              <span className="section-kicker"><Hotel size={14} /> STAY &amp; COMFORT</span>
              <h2>Hotel Stay Options in {city.name}</h2>
              <p className="muted">{hotelNote}</p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <Link to={`/fleet?city=${encodeURIComponent(city.name)}#car-rental-builder`} className="btn btn-outline">
                Hire {city.name} Car &amp; Driver
              </Link>
              <Link to={customCityUrl} className="btn btn-primary">
                Add Hotel &amp; Customize <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {(state.bestTime || state.arrivalHubs) && (
        <section className="section state-stays-section">
          <div className="container">
            <aside className="city-stay-box">
              <div>
                <span className="section-kicker">— &nbsp; REGIONAL VISIT PLANNING</span>
                <h2>Plan your {city.name} visit</h2>
                <p className="muted">
                  {state.bestTime && <>Best time for the wider {state.name} region: {state.bestTime}. </>}
                  {state.arrivalHubs && <>Tour starting hubs for the region: {state.arrivalHubs}.</>}
                </p>
              </div>
              <Link to={`/explore/${state.slug}`} className="btn btn-outline">
                View {state.name} route guidance
              </Link>
            </aside>
          </div>
        </section>
      )}

      {matchingPackages.length > 0 ? (
        <section className="section state-packages-section">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="section-kicker">— &nbsp; PACKAGES INCLUDING {city.name.toUpperCase()}</span>
                <h2>Recommended tours</h2>
              </div>
              <Link className="text-link" to={`/explore/${state.slug}`}>Back to {state.name} guide <ArrowRight size={15} /></Link>
            </div>
            <div className="grid-3">
              {matchingPackages.map((pkg) => <PackageCard key={pkg.slug} pkg={pkg} />)}
            </div>
          </div>
        </section>
      ) : (
        <section className="section state-packages-section">
          <div className="container">
            <div className="city-stay-box">
              <div>
                <span className="section-kicker">— &nbsp; CUSTOM {city.name.toUpperCase()} ITINERARY</span>
                <h2>Private Sightseeing &amp; Multi-City {city.name} Tours</h2>
                <p className="muted">
                  Explore {city.name} with a dedicated private AC chauffeur, flexible sightseeing timings, and optional hotel stays tailored around your schedule.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link to={customCityUrl} className="btn btn-primary">
                  Customize {city.name} Trip <ArrowRight size={15} />
                </Link>
                <Link className="btn btn-outline" to={`/packages?state=${encodeURIComponent(state.slug)}`}>
                  {state.name} Packages
                </Link>
                <Link className="btn btn-outline" to={`/explore/${state.slug}`}>
                  {state.name} Guide
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
