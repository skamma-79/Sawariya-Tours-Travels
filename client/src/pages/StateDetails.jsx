import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight, CalendarDays, CarFront, CheckCircle2, Clock, Compass,
  Hotel, MapPin, ShieldCheck, Sparkles
} from 'lucide-react';
import WhatsAppIcon from '../components/layout/WhatsAppIcon';
import { useTheme } from '../context/ThemeContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { PACKAGES } from '../data/catalog';
import { STATE_CONTENT, STATE_DISPLAY_NAMES, buildCustomTripUrl } from '../data/stateContent';
import PackageCard from '../components/packages/PackageCard';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { updatePageMeta } from '../utils/seo';

const highlightIcons = [Compass, Hotel, CarFront, ShieldCheck];

export default function StateDetails() {
  const { stateId } = useParams();
  const { allThemes, setActiveState } = useTheme();
  const { currency } = useCurrency();
  const { language } = useLanguage();
  const state = allThemes[stateId];
  const content = STATE_CONTENT[stateId];

  useEffect(() => {
    if (!state) return;
    setActiveState(state.id);
    updatePageMeta({
      title: `${state.name} Tours, Hotel Stays & Custom Trips | Sawariya Tour and Travels`,
      description: content?.intro || state.tagline,
      canonicalPath: `/explore/${state.id}`
    });
  }, [stateId, state, content?.intro, setActiveState]);

  if (!state || !content) {
    return (
      <div className="container section">
        <h2>Destination not found</h2>
        <p className="muted">Please choose a state from Explore India to view curated tours and hotel stay options.</p>
        <Link className="btn btn-primary" to="/explore">Back to Explore India</Link>
      </div>
    );
  }

  const displayName = STATE_DISPLAY_NAMES[state.id] || state.name;
  const stateCustomUrl = buildCustomTripUrl({
    state: displayName,
    cities: content.suggestedCitiesText,
    days: content.suggestedDays,
    nights: content.suggestedNights,
    accommodation: content.defaultAccommodation,
    vehicle: content.recommendedVehicle,
    preferences: `Looking for a private chauffeur ${displayName} tour with multi-place sightseeing and optional hotel stay.`
  });

  const cities = state.cities.map((city) => {
    const entry = content.cities?.[city.id] || {};
    return {
      ...city,
      subtitle: entry.subtitle || `Private guide to ${city.name}`,
      description: entry.description || `Explore ${city.name} at your own pace with comfortable AC chauffeur service and optional hotel stay arrangements.`,
      image: entry.image || content.heroImage,
      highlights: entry.highlights || city.attractions.slice(0, 3),
      idealStay: entry.idealStay || '1–2 nights',
      hotelNote: entry.hotelNote || 'Optional 3★ / 4★ / 5★ hotel stays available on request.'
    };
  });

  const packages = content.relatedPackageSlugs?.length
    ? content.relatedPackageSlugs.map((slug) => PACKAGES.find((item) => item.slug === slug)).filter(Boolean)
    : PACKAGES.filter((item) => item.state === state.id);

  const whatsappUrl = buildWhatsAppUrl({
    page: `/explore/${state.id}`,
    item: `${displayName} Custom Tour (Car + Optional Hotel Stay)`,
    currency,
    language
  });

  return (
    <div className="state-page">
      <div className="state-breadcrumb">
        <div className="container">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/explore">India</Link>
          <span>/</span>
          <span>{state.name}</span>
        </div>
      </div>

      <section
        className="state-hero"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(12,19,31,.9), rgba(12,19,31,.58) 56%, rgba(12,19,31,.24)), linear-gradient(0deg, rgba(12,19,31,.38), transparent 55%), url('${content.heroImage}')`
        }}
      >
        <div className="container state-hero-content">
          <span className="state-eyebrow"><Sparkles size={14} />{content.eyebrow}</span>
          <h1>{state.name}</h1>
          <p>{content.intro}</p>
          <div className="state-hero-meta">
            <span className="state-season"><CalendarDays size={16} /> Best time: {content.bestTime}</span>
            <span className="state-season"><Clock size={16} /> Ideal stay: {content.idealDuration}</span>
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
              <p className="muted">Choose a car-only sightseeing plan or let our team arrange your comfortable hotel stays across every stop in {state.name}.</p>
            </div>
          </div>
          <div className="state-highlight-grid">
            {content.highlights.map((item, index) => {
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

      <section className="section state-cities-section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-kicker">— &nbsp; PLACES &amp; CITIES TO EXPLORE</span>
              <h2>Where we take you in {state.name}</h2>
              <p className="muted">Every destination opens its own detailed guide with top attractions, stay suggestions and tailored trip options.</p>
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
                accommodation: content.defaultAccommodation,
                vehicle: content.recommendedVehicle,
                preferences: `Interested in visiting ${city.name} (${state.name}) with private car sightseeing and optional hotel stay.`
              });
              return (
                <article className="state-city-card" key={city.id}>
                  <Link to={`/explore/${state.id}/${city.id}`} className="state-city-media">
                    <img src={city.image} alt={`${city.name}, ${state.name}`} loading="lazy" />
                    <span className="state-city-stay-pill"><Clock size={12} /> {city.idealStay}</span>
                  </Link>
                  <div className="state-city-body">
                    <h3><Link to={`/explore/${state.id}/${city.id}`}>{city.name}</Link></h3>
                    <span className="state-city-subtitle">{city.subtitle}</span>
                    <p>{city.description}</p>
                    <div className="state-tags">
                      {city.highlights.map((item) => <span key={item}>{item}</span>)}
                    </div>
                    <p className="state-city-hotel"><Hotel size={14} /> {city.hotelNote}</p>
                    <div className="state-city-actions">
                      <Link to={`/explore/${state.id}/${city.id}`} className="state-city-link">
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
                {content.hotelTiers.map((hotel) => (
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
                {content.sampleRoute.map((stop) => (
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

      <section className="section state-packages-section" id="state-packages">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-kicker">— &nbsp; CURATED {state.name.toUpperCase()} PACKAGES</span>
              <h2>Popular {state.name} packages</h2>
              <p className="muted">Ready-made private-car itineraries you can book as-is or tailor with extra cities and hotel stays.</p>
            </div>
            <Link className="text-link" to="/packages">View all packages <ArrowRight size={15} /></Link>
          </div>
          <div className="grid-3">
            {packages.map((pkg) => <PackageCard key={pkg.slug} pkg={pkg} />)}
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
                Pick your exact cities ({content.suggestedCitiesText}), travel dates, hotel stay preference
                (or car-only), and vehicle category. Our Jaipur team reviews every request personally and sends a transparent quote.
              </p>
              <ul className="state-custom-points">
                <li><CheckCircle2 size={15} /> Multi-city sightseeing across {state.name}</li>
                <li><CheckCircle2 size={15} /> Optional 3★ / 4★ / 5★ hotel stay included in quote</li>
                <li><CheckCircle2 size={15} /> Pre-filled for {state.name} ({content.suggestedDays}D / {content.suggestedNights}N suggested)</li>
              </ul>
              <div className="state-hero-actions">
                <Link className="btn btn-accent" to={stateCustomUrl}>
                  Start {state.name} Custom Trip <ArrowRight size={16} />
                </Link>
                <a className="btn btn-ghost-light" href={whatsappUrl} target="_blank" rel="noreferrer">
                  <WhatsAppIcon size={17} /> Ask on WhatsApp
                </a>
              </div>
            </div>
            <div className="state-facts-card">
              <h3>Quick {state.name} Travel Info</h3>
              <dl>
                <div><dt><CalendarDays size={14} /> Best Season</dt><dd>{content.bestTime}</dd></div>
                <div><dt><Clock size={14} /> Ideal Duration</dt><dd>{content.idealDuration}</dd></div>
                <div><dt><MapPin size={14} /> Tour Starting Hubs</dt><dd>{content.arrivalHubs}</dd></div>
                <div><dt><CarFront size={14} /> Recommended Car</dt><dd>{content.recommendedVehicle}</dd></div>
              </dl>
              <p className="state-tip"><strong>Chauffeur Tip:</strong> {content.travelTip}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
