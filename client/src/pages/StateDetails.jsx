import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight, CalendarDays, CarFront, CheckCircle2, Clock, Compass,
  Hotel, MapPin, Minus, Plus, ShieldCheck, Sparkles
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

const RAJASTHAN_FAQS = [
  {
    q: 'How much do Rajasthan tour packages cost with a private driver?',
    a: 'Private AC car Rajasthan tour packages start from ₹16,000 for 3 Days / 2 Nights and ₹23,000 for 4 Days / 3 Nights in Udaipur, up to ₹32,000–₹38,000 for 6–7 day Jaipur, Jodhpur, Jaisalmer & Udaipur circuits. All-inclusive hotel tiers with 3★, 4★ & 5★ stays range from ₹34,500 to ₹95,500 depending on season and vehicle class.'
  },
  {
    q: 'What is included in a 5–7 day Rajasthan itinerary from Jaipur?',
    a: 'A 5–7 day Rajasthan itinerary from Jaipur typically connects Pushkar, Jodhpur (Mehrangarh Fort & Blue City), Jaisalmer (Sonar Quila & Sam Sand Dunes), and Udaipur (Lake Pichola & City Palace) in one dedicated AC chauffeur vehicle with flexible sightseeing timings.'
  },
  {
    q: 'Can I book a private driver in Rajasthan for car-only travel or add 3★–5★ hotels?',
    a: 'Yes. You can book Rajasthan private tours as vehicle-and-chauffeur only (with upfront vehicle, fuel, toll & permit terms) or add curated 3★ Comfort, 4★ Heritage, or 5★ Luxury hotel accommodations inside one transparent written quotation.'
  },
  {
    q: 'Which vehicles can international couples, families & groups choose in Rajasthan?',
    a: 'Solo travellers and couples commonly pick AC Sedans (Swift Dzire / Etios), families of 3–7 choose SUVs (Maruti Ertiga, Innova Hycross, or Innova Crysta), and groups of 8–35+ guests travel by Force Urbania, Tempo Traveller, or coach.'
  }
];

const UP_FAQS = [
  {
    q: 'How much do Uttar Pradesh spiritual and Agra tour packages cost?',
    a: 'A Delhi to Agra Taj Mahal same-day tour costs ₹6,500 by AC Sedan, the 2D/1N Delhi–Vrindavan–Mathura–Agra package is ₹17,000, the 4D/3N Varanasi–Ayodhya–Prayagraj tour is ₹25,000 by Innova, and 3★–5★ tiered packages range from ₹31,000–₹78,000 (Varanasi 5D) to ₹39,500–₹96,000 (Delhi–Kashi 6D).'
  },
  {
    q: 'Can we cover Varanasi, Ayodhya and Prayagraj in one private car tour?',
    a: 'Yes. Choose our 4 Days / 3 Nights Spiritual UP car-only tour (₹25,000) or 5D/4N Sacred Ganga & Divine Heartland private tour (Standard ₹31,000, Superior ₹48,500, Luxury ₹78,000) with Varanasi, Sarnath, Ayodhya Ram Mandir & Triveni Sangam.'
  },
  {
    q: 'Does the Agra Mathura Vrindavan private tour return to Delhi cleanly?',
    a: 'Yes. Our 2 Days / 1 Night Delhi–Vrindavan–Mathura–Agra package (₹17,000) covers Prem Mandir, Banke Bihari Temple & Janmabhoomi on Day 1 before an overnight stop in Agra, followed by morning Taj Mahal & Agra Fort visits and evening return to Delhi.'
  },
  {
    q: 'Are fixed one-way cabs available from Delhi to Agra or Lucknow routes?',
    a: 'Yes. Fixed all-inclusive one-way Delhi–Agra cabs start at ₹3,399 (Sedan), ₹4,499 (Ertiga), and ₹6,499 (Innova Crysta), and you can also request intercity Varanasi, Ayodhya, or Agra–Lucknow transfers in a private AC vehicle.'
  }
];

const STATE_SEO_OVERRIDES = {
  rajasthan: {
    title: 'Rajasthan Tour Packages with Private Driver | Sawariya',
    description: 'Book Rajasthan tour packages with private driver across Jaipur, Jodhpur, Udaipur & Jaisalmer. 3–7 day private tours ₹16,000–₹38,000; luxury up to ₹95,500.',
    h1: 'Rajasthan Tour Packages & Private Chauffeur Tours',
    highlightsH2: '5–7 Day Rajasthan Itinerary & Private Driver Highlights',
    packagesH2: 'Popular Rajasthan Tour Packages with Price',
    staysH2: '3★–5★ Hotel & Private Car Options',
    citiesH2: 'Best Cities to Visit in Rajasthan'
  },
  delhi: {
    title: 'Delhi Travel Agency & Private Car Tours | Sawariya Tours',
    description: 'Trusted India travel agency in Delhi for private car hire with driver, ₹3,500 Delhi tours, Delhi–Agra ₹3,399, Delhi–Jaipur ₹3,499 & Golden Triangle trips.',
    h1: 'Delhi Travel Agency & Private Car Tours',
    highlightsH2: 'Car Hire with Driver in Delhi & NCR Tour Standards',
    packagesH2: 'Popular Tours & Delhi Agra Jaipur Packages from Delhi',
    staysH2: '3★–5★ Hotel & Private Car Options',
    citiesH2: 'Best Areas & Sightseeing Hubs in Delhi / NCR'
  },
  'uttar-pradesh': {
    title: 'Uttar Pradesh Spiritual & Agra Tours | Sawariya Travels',
    description: 'Book Uttar Pradesh spiritual & Agra tours by private car: ₹6,500 Taj day trip, ₹17,000 Mathura–Agra 2D/1N, ₹25,000 Varanasi–Ayodhya & Kashi up to ₹96,000.',
    h1: 'Uttar Pradesh Spiritual & Agra Tour Packages',
    highlightsH2: 'Agra Mathura Vrindavan & Varanasi Private Car Highlights',
    packagesH2: 'Varanasi Ayodhya & Agra Tour Packages with Price',
    staysH2: '3★–5★ Hotel & Private Car Options in Uttar Pradesh',
    citiesH2: 'Best Cities to Visit in Uttar Pradesh'
  },
  goa: {
    title: 'Goa Private Car Tours & Holiday Packages | Sawariya',
    description: 'Plan relaxed Goa private car tours across North Goa beaches & South Goa heritage sites with vetted chauffeurs. 4D/3N Goa escapes start at ₹18,000 per cab.',
    h1: 'Goa Beaches, Churches & Private Car Tours'
  },
  kerala: {
    title: 'Kerala Backwaters & Hills Private Tours | Sawariya Travels',
    description: 'Explore Kerala backwaters, Munnar tea hills & Alleppey houseboats by private AC car with chauffeur. 6D/5N South India & Kerala tours start from ₹29,000.',
    h1: 'Kerala Backwaters, Munnar & Private Car Tours'
  },
  kashmir: {
    title: 'Kashmir Srinagar & Gulmarg Car Tours | Sawariya Travels',
    description: 'Discover Srinagar Dal Lake, Mughal gardens & Gulmarg snow meadows by private AC chauffeur car. 5D/4N Kashmir Valley retreat tours start from ₹26,000.',
    h1: 'Kashmir Valley, Srinagar & Gulmarg Car Tours'
  },
  'himachal-pradesh': {
    title: 'Himachal Shimla Manali Private Car Tours | Sawariya',
    description: 'Travel Shimla heritage ridges & Manali alpine valleys with experienced hill chauffeurs in private AC cars. 6D/5N Himalayan Escape tours start from ₹29,000.',
    h1: 'Himachal Pradesh Shimla & Manali Car Tours'
  }
};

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
  const [openFaq, setOpenFaq] = useState(0);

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
    const fallbackDesc = `Plan ${state.name} private chauffeur tours${topCities ? ` across ${topCities}` : ''} (${state.idealDuration || '4–6 Days'}) with AC cars, optional 3★–5★ stays & transparent pricing.`;
    const stateSeo = STATE_SEO_OVERRIDES[state.slug] || null;
    const stateTitle = stateSeo?.title || formatSeoTitle(`${state.name} Private Chauffeur Tours`, { fallback: `${state.name} Private Tours` });
    const stateDesc = stateSeo?.description || (fallbackDesc.length <= 155 ? fallbackDesc : (state.tagline || state.intro || fallbackDesc));

    const activeStateFaqs = state.slug === 'rajasthan'
      ? RAJASTHAN_FAQS
      : state.slug === 'uttar-pradesh'
        ? UP_FAQS
        : null;

    const faqSchemaNode = activeStateFaqs
      ? {
          '@type': 'FAQPage',
          mainEntity: activeStateFaqs.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a
            }
          }))
        }
      : null;

    updatePageMeta({
      title: stateTitle,
      description: stateDesc,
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
            containedInPlace: {
              '@type': 'Country',
              name: 'India'
            },
            includesAttraction: cityAttractions
          },
          faqSchemaNode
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
          <h1>{STATE_SEO_OVERRIDES[state.slug]?.h1 || `${state.name} Private Chauffeur Tours`}</h1>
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
              <h2>{STATE_SEO_OVERRIDES[state.slug]?.highlightsH2 || 'Multi-place travel, private car & hotel stay'}</h2>
              <p className="muted">
                Begin from {state.arrivalHubs} in a private AC {state.recommendedVehicle || 'chauffeur car'}, choosing car-only sightseeing or bundled {state.name} hotel stays over a recommended {state.idealDuration} window.
                {state.slug === 'rajasthan' && (
                  <>
                    {' '}Explore <Link to="/explore/rajasthan/jaipur" style={{ textDecoration: 'underline', fontWeight: 600 }}>Jaipur sightseeing tours</Link>, book a <Link to="/packages/royal-rajasthan-heritage" style={{ textDecoration: 'underline', fontWeight: 600 }}>7-day Rajasthan itinerary from Jaipur (₹38,000)</Link>, or <Link to="/fleet?state=rajasthan#car-rental-builder" style={{ textDecoration: 'underline', fontWeight: 600 }}>hire a private driver in Rajasthan</Link>.
                  </>
                )}
                {state.slug === 'delhi' && (
                  <>
                    {' '}Launch our <Link to="/packages/golden-triangle-classic" style={{ textDecoration: 'underline', fontWeight: 600 }}>5-day Delhi Agra Jaipur Golden Triangle tour (₹26,000)</Link>, book fixed outstation drops via <Link to="/book-a-ride?state=delhi" style={{ textDecoration: 'underline', fontWeight: 600 }}>Delhi–Agra ₹3,399 &amp; Delhi–Jaipur ₹3,499 cabs</Link>, or <Link to="/fleet?city=New%20Delhi#car-rental-builder" style={{ textDecoration: 'underline', fontWeight: 600 }}>hire a car with driver in Delhi</Link>.
                  </>
                )}
                {state.slug === 'uttar-pradesh' && (
                  <>
                    {' '}Book our <Link to="/packages/varanasi-ayodhya-spiritual-tour" style={{ textDecoration: 'underline', fontWeight: 600 }}>Varanasi–Ayodhya–Prayagraj tour (₹25,000)</Link>, take a <Link to="/packages/agra-taj-same-day" style={{ textDecoration: 'underline', fontWeight: 600 }}>Delhi–Agra Taj same-day tour (₹6,500)</Link>, explore <Link to="/explore/uttar-pradesh/varanasi" style={{ textDecoration: 'underline', fontWeight: 600 }}>Varanasi &amp; Sarnath guides</Link>, or check <Link to="/book-a-ride?state=uttar-pradesh" style={{ textDecoration: 'underline', fontWeight: 600 }}>Uttar Pradesh outstation cabs</Link>.
                  </>
                )}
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
              <h2>{STATE_SEO_OVERRIDES[state.slug]?.packagesH2 || `Popular ${state.name} packages`}</h2>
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
                  <h2>{STATE_SEO_OVERRIDES[state.slug]?.staysH2 || `Stay comfortably in ${state.name}`}</h2>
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
              <h2>{STATE_SEO_OVERRIDES[state.slug]?.citiesH2 || `Where we take you in ${state.name}`}</h2>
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

      {(state.slug === 'rajasthan' || state.slug === 'uttar-pradesh') && (
        <section className="section section-alt">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="section-kicker">
                  — &nbsp; {state.slug === 'rajasthan' ? 'RAJASTHAN TRAVEL FAQS' : 'UTTAR PRADESH TRAVEL FAQS'}
                </span>
                <h2>
                  {state.slug === 'rajasthan'
                    ? 'Rajasthan Tour Packages FAQs'
                    : 'Uttar Pradesh Spiritual & Agra Tour FAQs'}
                </h2>
              </div>
              <Link
                className="text-link"
                to={state.slug === 'rajasthan' ? '/packages?state=rajasthan' : '/packages?state=uttar-pradesh'}
              >
                Compare {state.name} packages with price <ArrowRight size={15} />
              </Link>
            </div>
            <div className="faq-grid">
              {(state.slug === 'rajasthan' ? RAJASTHAN_FAQS : UP_FAQS).map((item, index) => (
                <article className="faq-item" key={item.q}>
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={openFaq === index}
                    onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                  >
                    <span>{item.q}</span>
                    {openFaq === index ? <Minus size={17} /> : <Plus size={17} />}
                  </button>
                  <div className={`faq-body-wrap ${openFaq === index ? 'faq-open' : ''}`}>
                    <div className="faq-body">{item.a}</div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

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
