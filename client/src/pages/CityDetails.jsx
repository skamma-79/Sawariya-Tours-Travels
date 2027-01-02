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

const CITY_SEO_OVERRIDES = {
  jaipur: {
    title: 'Jaipur Sightseeing Tour & Cab Packages | Sawariya Travels',
    description: 'Book a private Jaipur sightseeing tour & Jaipur tour packages from ₹2,900–₹3,500 (under ₹5,000) or rent AC cabs with driver from ₹1,599 (6h/60km, ₹12/km).',
    h1: 'Jaipur Sightseeing Tour & Private Car Packages',
    attractionsHeading: 'Places Covered in Jaipur City Sightseeing Tour',
    stayHeading: 'Car Rental in Jaipur with Driver & Hotel Stay Options',
    packagesHeading: 'Jaipur Tour Packages & One-Day Sightseeing Trips',
    primaryPackagePath: '/packages/jaipur-same-day-sightseeing',
    primaryPackageLabel: 'Jaipur 1-Day Tour Package ₹3,500',
    fleetPath: '/fleet?city=Jaipur#car-rental-builder',
    fleetLabel: 'Car Rental in Jaipur (₹1,599 / ₹12 km)'
  },
  agra: {
    title: 'Agra Taj Mahal Private Car Tours & Transfers | Sawariya',
    description: 'Visit the Taj Mahal, Agra Fort & Fatehpur Sikri by private AC car. Book same-day Agra tour packages from Delhi (₹6,500) or one-way Delhi–Agra cabs ₹3,399.',
    h1: 'Agra Taj Mahal Sightseeing & Private Car Tours',
    primaryPackagePath: '/packages/agra-taj-same-day',
    primaryPackageLabel: 'Delhi–Agra Same-Day Tour ₹6,500',
    routePath: '/book-a-ride?state=delhi&pickup=New%20Delhi&destination=Agra',
    routeLabel: 'One-Way Delhi–Agra Cab ₹3,399'
  },
  udaipur: {
    title: 'Udaipur Sightseeing Tours & Lake City Cabs | Sawariya',
    description: 'Explore Udaipur City Palace, Lake Pichola & Monsoon Palace by private AC chauffeur car, multi-day Rajasthan tours or fixed Jaipur–Udaipur cabs from ₹5,399.',
    h1: 'Udaipur Sightseeing Tours & Private Car Packages',
    primaryPackagePath: '/packages/udaipur-lakes-escape',
    primaryPackageLabel: 'Udaipur 4D/3N Tour ₹23,000',
    routePath: '/book-a-ride?state=rajasthan&pickup=Jaipur&destination=Udaipur',
    routeLabel: 'One-Way Jaipur–Udaipur Cab ₹5,399'
  },
  jodhpur: {
    title: 'Jodhpur Blue City Private Car Tours & Cabs | Sawariya',
    description: 'Tour Mehrangarh Fort, Umaid Bhawan Palace & Jaswant Thada in Jodhpur by private AC car with driver, Rajasthan circuits or Jaipur–Jodhpur cabs from ₹4,599.',
    h1: 'Jodhpur Blue City Sightseeing & Private Car Tours',
    primaryPackagePath: '/packages/royal-rajasthan-heritage',
    primaryPackageLabel: '7-Day Rajasthan Tour ₹38,000',
    routePath: '/book-a-ride?state=rajasthan&pickup=Jaipur&destination=Jodhpur',
    routeLabel: 'One-Way Jaipur–Jodhpur Cab ₹4,599'
  },
  varanasi: {
    title: 'Varanasi Kashi & Sarnath Private Car Tours | Sawariya',
    description: 'Experience Varanasi Ganga Aarti, Kashi Vishwanath Corridor, Dashashwamedh Ghat & Sarnath by private AC chauffeur car or spiritual Uttar Pradesh packages.',
    h1: 'Varanasi Private Car Sightseeing & Spiritual Tours',
    primaryPackagePath: '/packages/varanasi-ayodhya-spiritual-tour',
    primaryPackageLabel: 'Spiritual UP 4D/3N ₹25,000',
    routePath: '/packages/grand-spiritual-triangle-delhi-to-kashi',
    routeLabel: 'Delhi–Kashi 6D/5N Package'
  },
  jaisalmer: {
    title: 'Jaisalmer Desert Tour & Sightseeing Cab | Sawariya',
    description: 'Book a Jaisalmer desert tour & sightseeing by car covering Sonar Quila, Havelis & Sam Sand Dunes, 6D/5N desert packages or Jaipur–Jaisalmer cabs ₹7,499.',
    h1: 'Jaisalmer Desert Tour & Sightseeing by Private Car',
    primaryPackagePath: '/packages/painted-havelis-thar-desert-experience',
    primaryPackageLabel: '6D/5N Thar Desert Tour ₹37,500',
    fleetPath: '/packages/desert-lakes-rajasthan',
    fleetLabel: 'Desert & Lakes 6D Tour ₹32,000',
    routePath: '/book-a-ride?state=rajasthan&pickup=Jaipur&destination=Jaisalmer',
    routeLabel: 'One-Way Jaipur–Jaisalmer Cab ₹7,499'
  },
  ayodhya: {
    title: 'Ayodhya Ram Mandir Tour & Private Cab | Sawariya Travels',
    description: 'Arrange an Ayodhya Ram Mandir tour & private cab covering Hanuman Garhi and Saryu Ghats, plus Varanasi–Ayodhya spiritual packages starting from ₹25,000.',
    h1: 'Ayodhya Ram Mandir Tour & Private Cab Transfers',
    primaryPackagePath: '/packages/varanasi-ayodhya-spiritual-tour',
    primaryPackageLabel: 'Varanasi–Ayodhya 4D/3N ₹25,000',
    routePath: '/packages/sacred-ganga-divine-heartland-tour',
    routeLabel: 'Sacred Ganga 5D/4N Tiered Package'
  },
  mathura: {
    title: 'Mathura Vrindavan Private Car Tour | Sawariya Travels',
    description: 'Book a Mathura Vrindavan private car tour for Banke Bihari, Prem Mandir & Krishna Janmabhoomi, or our 2D/1N Delhi–Mathura–Vrindavan–Agra tour at ₹17,000.',
    h1: 'Mathura & Vrindavan Private Car Tour Packages',
    primaryPackagePath: '/packages/delhi-vrindavan-mathura-agra-2d1n',
    primaryPackageLabel: 'Delhi–Vrindavan–Mathura–Agra 2D/1N ₹17,000',
    routePath: '/book-a-ride?state=uttar-pradesh&pickup=New%20Delhi&destination=Mathura',
    routeLabel: 'Delhi–Mathura Outstation Cab Route'
  },
  'new-delhi': {
    title: 'New Delhi Sightseeing Tour by Private Car | Sawariya',
    description: 'Enjoy a New Delhi sightseeing tour by private car past India Gate, Humayun Tomb & Lodhi Gardens. Book 1-day Delhi heritage tours at ₹3,500 or driver hire.',
    h1: 'New Delhi Sightseeing Tour by Private AC Car',
    primaryPackagePath: '/packages/delhi-heritage-day-tour',
    primaryPackageLabel: 'Delhi Heritage 1-Day Tour ₹3,500',
    fleetPath: '/fleet?city=New%20Delhi#car-rental-builder',
    fleetLabel: 'Car Hire in Delhi from ₹1,599'
  },
  ranthambore: {
    title: 'Ranthambore Tiger Safari & Cab Tour | Sawariya Travels',
    description: 'Plan a Ranthambore tiger safari & private car tour to Sawai Madhopur, 3D/2N Rajasthan wildlife safaris from ₹16,000 or Jaipur–Ranthambore cabs at ₹2,799.',
    h1: 'Ranthambore Tiger Safari & Private Car Transfers',
    primaryPackagePath: '/packages/rajasthan-wildlife-leopard-safari-escape',
    primaryPackageLabel: '3D/2N Wildlife & Leopard Safari ₹16,000',
    routePath: '/book-a-ride?state=rajasthan&pickup=Jaipur&destination=Ranthambore',
    routeLabel: 'One-Way Jaipur–Ranthambore Cab ₹2,799'
  },
  pushkar: {
    title: 'Pushkar Sightseeing & Brahma Temple Cabs | Sawariya',
    description: 'Book a Pushkar sightseeing & Brahma Temple day trip by private AC car at ₹2,499 one-way from Jaipur, or pair Pushkar with 6-day Rajasthan private tours.',
    h1: 'Pushkar Sightseeing & Brahma Temple Private Car Guide',
    primaryPackagePath: '/packages/royal-rajasthan-blue-city-tour',
    primaryPackageLabel: '6D/5N Jaipur–Pushkar–Udaipur ₹34,500',
    routePath: '/book-a-ride?state=rajasthan&pickup=Jaipur&destination=Pushkar',
    routeLabel: 'One-Way Jaipur–Pushkar Cab ₹2,499'
  }
};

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
    const citySeo = CITY_SEO_OVERRIDES[city.slug] || null;
    const rawCityDesc = city.description || `Explore ${city.name}, ${state.name} by private AC chauffeur car with sightseeing stops, local travel tips and optional hotel stays.`;
    const expandedFallbackDesc = rawCityDesc.length < 128
      ? `${rawCityDesc.replace(/\.$/, '')}. Private AC car tours & vetted chauffeur pickups by Sawariya Travels.`
      : rawCityDesc;
    updatePageMeta({
      title: citySeo?.title || formatSeoTitle(`${city.name}, ${state.name} Private Car Tours`, { fallback: `${city.name} Private Car Sightseeing Tours` }),
      description: citySeo?.description || expandedFallbackDesc,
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
            containedInPlace: {
              '@type': 'AdministrativeArea',
              name: state.name,
              containedInPlace: {
                '@type': 'Country',
                name: 'India'
              }
            },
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

  const citySeo = CITY_SEO_OVERRIDES[city.slug] || null;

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
          <h1>{citySeo?.h1 || `${city.name} Private Car Sightseeing & Tour Guide`}</h1>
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
              <h2>{citySeo?.attractionsHeading || `Attractions covered in ${city.name}`}</h2>
              <p className="muted">
                Explore {city.attractions.slice(0, 3).join(', ')}{city.attractions.length > 3 ? ` and more across ${city.name}` : ''} in a private AC car with flexible photo stops and chauffeur guidance.
                {citySeo && (
                  <>
                    {' '}Book <Link to={citySeo.primaryPackagePath} style={{ textDecoration: 'underline', fontWeight: 600 }}>{citySeo.primaryPackageLabel}</Link>
                    {citySeo.fleetPath && (
                      <>, browse <Link to={citySeo.fleetPath} style={{ textDecoration: 'underline', fontWeight: 600 }}>{citySeo.fleetLabel}</Link></>
                    )}
                    {citySeo.routePath && (
                      <>, or reserve a <Link to={citySeo.routePath} style={{ textDecoration: 'underline', fontWeight: 600 }}>{citySeo.routeLabel}</Link></>
                    )}
                    {' '}or return to <Link to={`/explore/${state.slug}`} style={{ textDecoration: 'underline', fontWeight: 600 }}>{state.name} tour packages</Link>.
                  </>
                )}
              </p>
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
              <h2>{citySeo?.stayHeading || `Hotel Stay Options in ${city.name}`}</h2>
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
                <h2>{citySeo?.packagesHeading || 'Recommended tours'}</h2>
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
