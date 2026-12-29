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
import { updatePageMeta } from '../utils/seo';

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
    if (!state || !city) return;
    setActiveState(state.slug);
    updatePageMeta({
      title: `${city.name}, ${state.name} Travel Guide & Tours | Sawariya Tour and Travels`,
      description: city.description || `Private chauffeur sightseeing and optional hotel stays in ${city.name}, ${state.name}.`,
      canonicalPath: `/explore/${state.slug}/${city.slug}`
    });
  }, [state, city, setActiveState]);

  if (loading) {
    return (
      <div className="container section">
        <LoadingSkeletonGrid count={3} columns={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container section">
        <ApiErrorState message={error} onRetry={loadCity} />
      </div>
    );
  }

  if (notFound || !state || !city) {
    return (
      <div className="container section">
        <h2>City not found</h2>
        <Link className="btn btn-primary" to="/explore">Back to Explore India</Link>
      </div>
    );
  }

  const displayName = state.name;
  const heroImage = city.image || state.heroImage;
  const description = city.description || `Explore ${city.name} in ${state.name} with a private AC car, flexible sightseeing stops, and optional hotel stay arrangements.`;
  const idealStay = city.idealStay || '1–2 nights';
  const hotelNote = city.hotelNote || 'Optional 3★ / 4★ / 5★ hotel stays can be added to your itinerary.';

  const customCityUrl = buildCustomTripUrl({
    state: displayName,
    cities: city.name,
    days: 2,
    nights: 1,
    accommodation: state.defaultAccommodation || 'Standard Stay',
    vehicle: state.recommendedVehicle || 'Maruti Suzuki Ertiga',
    preferences: `Tailored ${city.name} (${state.name}) sightseeing tour with optional hotel stay.`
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
      <div className="state-breadcrumb">
        <div className="container">
          <Link to="/">Home</Link><span>/</span>
          <Link to="/explore">India</Link><span>/</span>
          <Link to={`/explore/${state.slug}`}>{state.name}</Link><span>/</span>
          <span>{city.name}</span>
        </div>
      </div>

      <section
        className="state-hero city-hero"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(12,19,31,.88), rgba(12,19,31,.52) 58%, rgba(12,19,31,.2)), url('${heroImage}')`
        }}
      >
        <div className="container state-hero-content">
          <span className="state-eyebrow"><Sparkles size={14} /> {(city.subtitle || state.themeName || state.name).toUpperCase()}</span>
          <h1>{city.name}</h1>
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
              <p className="muted">All spots can be covered in a flexible private AC car with photo stops and local driver guidance.</p>
            </div>
          </div>
          <div className="grid-3">
            {city.attractions.map((attraction) => (
              <article className="state-highlight-card" key={attraction}>
                <span className="state-highlight-icon"><MapPin size={18} /></span>
                <h3>{attraction}</h3>
                <p>Available in custom multi-day itineraries and private same-day {city.name} sightseeing tours.</p>
              </article>
            ))}
          </div>

          <div className="city-stay-box">
            <div>
              <span className="section-kicker"><Hotel size={14} /> STAY &amp; COMFORT</span>
              <h3>Hotel Stay Options in {city.name}</h3>
              <p className="muted">{hotelNote}</p>
            </div>
            <Link to={customCityUrl} className="btn btn-primary">
              Add Hotel &amp; Customize <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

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
                <h3>Private Sightseeing &amp; Multi-City {city.name} Tours</h3>
                <p className="muted">
                  Explore {city.name} with a dedicated private AC chauffeur, flexible sightseeing timings, and optional hotel stays tailored around your schedule.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link to={customCityUrl} className="btn btn-primary">
                  Customize {city.name} Trip <ArrowRight size={15} />
                </Link>
                <Link className="btn btn-outline" to={`/explore/${state.slug}`}>
                  All {state.name} Packages
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
