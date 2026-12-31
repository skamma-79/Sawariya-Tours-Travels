import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight,
  Compass, Heart, MapPin, Minus, Plus, ShieldCheck, Sparkles,
  CarFront
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCatalog } from '../context/CatalogContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { FAQS } from '../data/catalog';
import { FOUNDER_PROFILE } from '../data/brand';
import { findDestinationCity } from '../utils/customTrip';
import { resolvePackageCitySlides } from '../utils/cityImages';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { buildBreadcrumbListSchema, getSiteUrl, updatePageMeta } from '../utils/seo';
import CarRentalBuilder from '../components/fleet/CarRentalBuilder';
import FleetCard from '../components/fleet/FleetCard';
import OutstationRouteFilter, { mergeOutstationRoutes, useRouteCustomization } from '../components/fleet/OutstationRouteFilter';
import GoldenTriangleShowcase from '../components/packages/GoldenTriangleShowcase';
import PackageItineraryDetails from '../components/packages/PackageItineraryDetails';
import WhyTravelWithUs from '../components/home/WhyTravelWithUs';
import GuestReviewsSection from '../components/reviews/GuestReviewsSection';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import PriceWithUsd from '../components/common/PriceWithUsd';

const packageTabs = ['All', 'Golden Triangle', 'Rajasthan', 'Delhi & UP', 'Same-Day Tours', 'Multi-Day Heritage', 'Pan-India'];
const regionHeroTitles = {
  rajasthan: 'RAJASTHAN — ROYAL HERITAGE',
  jaipur: 'JAIPUR — THE PINK CITY',
  goa: 'GOA — TROPICAL ESCAPE',
  kerala: 'KERALA — NATURE RETREAT',
  delhi: 'DELHI — THE CAPITAL GATEWAY',
  'uttar-pradesh': 'UTTAR PRADESH — LIVING HERITAGE',
  kashmir: 'KASHMIR — ALPINE SERENITY',
  'himachal-pradesh': 'HIMACHAL — MOUNTAIN ESCAPE'
};

const normalizeCategory = (value = '') => value.trim().toLowerCase().replace(/&/g, 'and');

function SectionTitle({ kicker, title, action }) {
  return <div className="section-header"><div><div className="section-kicker">{kicker}</div><h2>{title}</h2></div>{action}</div>;
}

function useLocalList(key, fallback = []) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const savedValue = JSON.parse(raw);
      if (!Array.isArray(savedValue)) throw new TypeError(`${key} data must be a list`);
      return savedValue.length ? savedValue : fallback;
    } catch (error) {
      console.error(`Unable to read saved ${key} data.`, error);
      return fallback;
    }
  });
  return [value, setValue];
}

export default function Home() {
  const { allThemes, activeState, setActiveState } = useTheme();
  const {
    vehicles,
    vehiclesLoading,
    vehiclesError,
    reloadVehicles,
    packages,
    packagesLoading,
    packagesError,
    reloadPackages,
    circuits,
    moods,
    moodsLoading,
    moodsError,
    reloadMoods,
    states,
    exploreStates,
    rideStates,
    allCities,
    featuredCities,
    statesLoading,
    statesError,
    reloadStates,
    routes,
    routesLoading,
    routesError,
    reloadRoutes,
    oneWayFares,
    reviews,
    reviewsLoading,
    reviewsError,
    reloadReviews
  } = useCatalog();
  const { currency } = useCurrency();
  const { language, t } = useLanguage();
  const [pkgTab, setPkgTab] = useState('All');
  const [openFaq, setOpenFaq] = useState(0);
  const [heroSlideState, setHeroSlideState] = useState({ index: 0, prev: null });
  const slideIndex = heroSlideState.index;
  const prevSlideIndex = heroSlideState.prev;
  const [tripType, setTripType] = useState('One-way');
  const [routePickupFilter, setRoutePickupFilter] = useState('');
  const unifiedRoutes = useMemo(
    () => mergeOutstationRoutes(routes, oneWayFares),
    [routes, oneWayFares]
  );
  const {
    filteredRoutes: filteredOutstationRoutes,
    pickupCityToken: filteredPickupCity
  } = useRouteCustomization(unifiedRoutes, routePickupFilter);
  const [circuitProgress, setCircuitProgress] = useState(0);
  const [circuitPhotoTick, setCircuitPhotoTick] = useState(0);
  const [packagePhotoTick, setPackagePhotoTick] = useState(0);
  const [savedTrips, setSavedTrips] = useLocalList('stt_wishlist', []);
  const [selectedRentalVehicleId, setSelectedRentalVehicleId] = useState('');
  const [rentalLiveSummary, setRentalLiveSummary] = useState(null);
  const handleRentalSummaryChange = useCallback((summary) => {
    setRentalLiveSummary(summary);
  }, []);
  const [expandedPackage, setExpandedPackage] = useState(null);
  const homeRentalBuilderRef = useRef(null);
  const circuitsRef = useRef(null);
  const packagesRef = useRef(null);

  useEffect(() => {
    if (vehicles.length && (!selectedRentalVehicleId || !vehicles.some((v) => (v.slug || v.id) === selectedRentalVehicleId))) {
      setSelectedRentalVehicleId(vehicles[0].slug || vehicles[0].id);
    }
  }, [vehicles, selectedRentalVehicleId]);

  const visiblePackages = useMemo(() => {
    if (pkgTab === 'All') return packages;
    const target = normalizeCategory(pkgTab);
    return packages.filter((pkg) => normalizeCategory(pkg.category) === target);
  }, [pkgTab, packages]);
  const spotlight = useMemo(
    () => packages.find((p) => p.slug === 'golden-triangle-classic') || packages.find((p) => p.featured) || packages[0] || null,
    [packages]
  );
  const vrindavanAgraPkg = useMemo(
    () => packages.find((p) => p.slug === 'delhi-vrindavan-mathura-agra-2d1n') || null,
    [packages]
  );

  const destinations = useMemo(() => {
    const stateCards = exploreStates.map((st) => ({
      key: st.slug,
      to: `/explore/${st.slug}`,
      image: st.cardImage || st.heroImage,
      fallbackTitle: st.name,
      fallbackSubtitle: st.tagline || st.themeName
    }));
    if (!stateCards.length) return [];
    return [
      ...stateCards,
      {
        key: 'golden-triangle',
        to: '/packages/golden-triangle-classic',
        image: spotlight?.heroImage || '/images/cities/fatehpur-sikri.webp',
        fallbackTitle: 'Golden Triangle',
        fallbackSubtitle: 'Delhi · Agra · Jaipur'
      }
    ];
  }, [exploreStates, spotlight]);

  const cityCards = useMemo(() => {
    const source = featuredCities.length ? featuredCities : allCities.slice(0, 7);
    return source.map((city) => ({
      name: city.name,
      subtitle: city.subtitle || city.stateName,
      to: `/explore/${city.stateSlug}/${city.slug}`,
      image: city.homeCardImage || city.image
    }));
  }, [featuredCities, allCities]);

  const cityCardsRowTop = useMemo(() => cityCards.slice(0, 4), [cityCards]);
  const cityCardsRowBottom = useMemo(
    () => (cityCards.length > 4 ? [...cityCards.slice(4), cityCards[0]] : cityCards),
    [cityCards]
  );

  const activeSlides = useMemo(() => {
    if (!states.length) return [];
    if (activeState === 'all-india') {
      const preferredOrder = ['uttar-pradesh', 'jaipur', 'goa', 'kerala', 'kashmir', 'himachal-pradesh', 'rajasthan', 'delhi'];
      const bySlug = new Map(states.map((st) => [st.slug, st.heroSlides || []]));
      const collected = [];
      for (let round = 0; round < 3 && collected.length < 12; round += 1) {
        for (const slug of preferredOrder) {
          const slide = bySlug.get(slug)?.[round];
          if (slide && !collected.some((s) => s.image === slide.image)) {
            collected.push(slide);
          }
          if (collected.length >= 12) break;
        }
      }
      return collected;
    }
    const matched = states.find((st) => st.slug === activeState);
    if (matched?.heroSlides?.length) return matched.heroSlides;
    return states.find((st) => st.heroSlides?.length)?.heroSlides || [];
  }, [states, activeState]);

  const slideCount = activeSlides.length;

  const promoBullets = t('packagesSection.promoBullets', { returnObjects: true });
  const guideItems = t('fleetSection.guideItems', { returnObjects: true });
  const comingItems = t('fleetSection.comingItems', { returnObjects: true });
  const tariffItems = t('tariffs.items', { returnObjects: true });
  const bookingSteps = t('booking.steps', { returnObjects: true });
  const trustItems = t('booking.trust', { returnObjects: true });
  const faqItems = t('faq.items', { returnObjects: true });

  useEffect(() => {
    setActiveState('all-india');
  }, [setActiveState]);

  useEffect(() => {
    const siteUrl = getSiteUrl();
    const resolvedFaqs = Array.isArray(faqItems) && faqItems.length ? faqItems : FAQS;
    const validReviews = Array.isArray(reviews) ? reviews.filter((r) => r && (r.reviewText || r.text || r.comment)) : [];
    const avgRating = validReviews.length
      ? (validReviews.reduce((acc, item) => acc + (Number(item.rating) || 5), 0) / validReviews.length).toFixed(1)
      : null;

    const travelAgencySchema = {
      '@type': 'TravelAgency',
      '@id': `${siteUrl}/#travelagency`,
      name: 'Sawariya Tour and Travels',
      url: siteUrl,
      image: `${siteUrl}/images/home/udxjcriflkl0xxxpvusx.webp`,
      description: 'Private chauffeur-driven car tours, Golden Triangle circuits, Rajasthan itineraries and transparent outstation cab services across India since 2014.',
      foundingDate: String(FOUNDER_PROFILE.foundedYear),
      founder: {
        '@type': 'Person',
        name: FOUNDER_PROFILE.name,
        email: FOUNDER_PROFILE.email
      },
      email: FOUNDER_PROFILE.email,
      telephone: ['+91-7374817474', '+91-8561997438'],
      areaServed: ['Delhi', 'Uttar Pradesh', 'Rajasthan', 'India'],
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Jaipur',
        addressRegion: 'Rajasthan',
        addressCountry: 'IN'
      },
      ...(avgRating && validReviews.length > 0
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: avgRating,
              reviewCount: String(validReviews.length)
            }
          }
        : {})
    };

    const websiteSchema = {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      name: 'Sawariya Tour and Travels',
      url: siteUrl,
      publisher: { '@id': `${siteUrl}/#travelagency` }
    };

    const faqSchema = resolvedFaqs.length
      ? {
          '@type': 'FAQPage',
          mainEntity: resolvedFaqs.map((item) => ({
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
      title: language === 'en'
        ? 'Private Chauffeur Service India & Custom Tours | Sawariya Tour and Travels'
        : `${t('hero.title')} | Sawariya Tour and Travels`,
      description: language === 'en'
        ? 'Explore India with vetted English-speaking chauffeurs, private AC cars and transparent pricing across Delhi, Agra, Jaipur, Rajasthan and Uttar Pradesh.'
        : t('hero.subtitle'),
      canonicalPath: '/',
      robots: 'index, follow',
      image: '/images/home/udxjcriflkl0xxxpvusx.webp',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          travelAgencySchema,
          websiteSchema,
          buildBreadcrumbListSchema([{ name: 'Home', path: '/' }]),
          ...(faqSchema ? [faqSchema] : [])
        ].filter(Boolean)
      }
    });
  }, [faqItems, reviews, language, t]);

  useEffect(() => {
    if (slideCount <= 1) return undefined;
    const timer = window.setTimeout(() => {
      setHeroSlideState((state) => ({
        index: (state.index + 1) % slideCount,
        prev: state.index
      }));
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [slideCount, activeState, slideIndex]);

  useEffect(() => {
    setHeroSlideState({ index: 0, prev: null });
  }, [activeState]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCircuitPhotoTick((tick) => tick + 1);
    }, 2500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPackagePhotoTick((tick) => tick + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal:not(.is-visible)').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [destinations.length]);

  const changeSlide = (direction) => {
    setHeroSlideState((state) => {
      const next = (state.index + direction + slideCount) % slideCount;
      return { index: next, prev: next !== state.index ? state.index : state.prev };
    });
  };
  const selectSlide = (targetIndex) => {
    setHeroSlideState((state) => {
      const next = ((targetIndex % slideCount) + slideCount) % slideCount;
      return { index: next, prev: next !== state.index ? state.index : state.prev };
    });
  };
  const toggleSavedTrip = (slug) => {
    const next = savedTrips.includes(slug) ? savedTrips.filter((saved) => saved !== slug) : [...savedTrips, slug];
    setSavedTrips(next);
    localStorage.setItem('stt_wishlist', JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('stt:wishlist-updated', { detail: next }));
  };
  const scrollCircuits = (direction) => circuitsRef.current?.scrollBy({ left: direction * 360, behavior: 'smooth' });
  const scrollPackages = (direction) => packagesRef.current?.scrollBy({ left: direction * 360, behavior: 'smooth' });

  return (
    <div>
      <section className="hero-banner hero-showcase" aria-label="Featured India journeys">
        {activeSlides.map((slide, index) => {
          const isActive = slideIndex === index;
          const isPrev = prevSlideIndex === index;
          const slideClass = isActive
            ? `hero-slide hero-slide-active${prevSlideIndex === null ? ' is-initial' : ''}`
            : isPrev
              ? 'hero-slide hero-slide-prev'
              : 'hero-slide';
          return (
            <div
              key={`${activeState}-${slide.image}-${index}`}
              className={slideClass}
              role={isActive ? 'img' : undefined}
              aria-label={isActive ? (slide.caption || `Featured ${activeState} landmark`) : undefined}
              aria-hidden={!isActive || undefined}
              style={{ backgroundImage: `linear-gradient(90deg, rgba(10,16,27,.82), rgba(10,16,27,.20)), linear-gradient(0deg, rgba(10,16,27,.64), transparent 55%), url("${slide.image}")` }}
            />
          );
        })}
        <div className="container hero-content">
          <div className="hero-primary-copy">
            <span className="hero-eyebrow"><Sparkles size={14} /> {t('hero.eyebrow')}</span>
            <h1>{t('hero.title')}</h1>
            <p>{t('hero.subtitle')}</p>
            <Link to="/custom-trip" className="btn btn-accent">{t('hero.planTrip')} <ArrowRight size={16} /></Link>
            <div className="hero-region-picker">
              <span className="hero-picker-label">{t('hero.pickerLabel')}</span>
              <div className="theme-pills">
                {Object.values(allThemes).map((region) => (
                  <button key={region.id} className={`theme-pill ${activeState === region.id ? 'theme-pill-active' : ''}`} onClick={() => setActiveState(region.id)} aria-pressed={activeState === region.id}>
                    {region.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="hero-controls">
              <div className="hero-slide-copy"><strong>{regionHeroTitles[activeState] || 'DISCOVER INDIA — YOUR WAY'}</strong><span>{String(slideIndex + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')} · {activeSlides[slideIndex]?.caption}</span></div>
              <div className="hero-segments">{activeSlides.map((_, index) => <button key={index} aria-label={`Go to slide ${index + 1}`} className={`hero-segment ${index === slideIndex ? 'hero-segment-active' : ''}`} onClick={() => selectSlide(index)}><i /></button>)}</div>
              <div className="hero-arrows"><button onClick={() => changeSlide(-1)} aria-label="Previous slide"><ChevronLeft size={18} /></button><button onClick={() => changeSlide(1)} aria-label="Next slide"><ChevronRight size={18} /></button></div>
            </div>
          </div>
        </div>
      </section>

      <WhyTravelWithUs />

      <section className="quick-actions container reveal">
        <article className="quick-card"><span className="quick-icon"><Compass /></span><div><div className="section-kicker">{t('hero.quickMade')}</div><h2>{t('hero.cardToursTitle')}</h2><p>{t('hero.quickMadeDesc')}</p><div className="quick-links"><Link to="/packages">{t('hero.exploreTours')} <ArrowRight size={15} /></Link><Link to="/custom-trip">{t('hero.buildCustomTrip')} <ArrowRight size={15} /></Link></div></div></article>
        <article className="quick-card"><span className="quick-icon"><MapPin /></span><div><div className="section-kicker">{t('hero.quickRide')}</div><h2>{t('hero.cardRideTitle')}</h2><p>{t('hero.quickRideDesc')}</p><div className="quick-links"><Link to="/fleet#car-rental-builder">{t('hero.bookCar')} <ArrowRight size={15} /></Link><Link to="/book-a-ride">{t('hero.getFareQuote')} <ArrowRight size={15} /></Link></div></div></article>
      </section>

      <section className="section destination-section">
        <div className="container">
          <SectionTitle kicker={t('destinations.kicker')} title={t('destinations.title')} />
          {statesLoading && destinations.length === 0 ? (
            <LoadingSkeletonGrid count={4} columns={4} compact />
          ) : statesError && destinations.length === 0 ? (
            <ApiErrorState message={statesError} onRetry={reloadStates} />
          ) : destinations.length ? (
            <div className="destination-grid">
              {destinations.map((destination) => (
                <Link className="destination-card" to={destination.to} key={destination.key} style={{ backgroundImage: `linear-gradient(0deg, rgba(8,15,25,.75), transparent 80%), url("${destination.image}")` }}>
                  <span><strong>{t(`destinations.items.${destination.key}.title`, destination.fallbackTitle)}</strong><small>{t(`destinations.items.${destination.key}.subtitle`, destination.fallbackSubtitle)}</small></span>
                  <ArrowRight size={18} />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyCatalogState title="No destinations available right now" />
          )}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container reveal">
          <GoldenTriangleShowcase pkg={spotlight} mode="home" />
        </div>
      </section>

      <section className="stats-strip"><div className="container stats-grid">{[[statesLoading ? '…' : String(exploreStates.length || 0), t('stats.states')], [statesLoading ? '…' : `${allCities.length}+`, t('stats.cities')], [packagesLoading ? '…' : String(packages.length), t('stats.packages')], ['13', t('stats.languages')], ['24/7', t('stats.support')]].map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div></section>

      <section className="section section-alt">
        <div className="container"><SectionTitle kicker={t('routesSection.kicker')} title={t('routesSection.title')} />
          {routesLoading && routes.length === 0 ? (
            <LoadingSkeletonGrid count={3} columns={3} compact />
          ) : routesError && routes.length === 0 ? (
            <ApiErrorState message={routesError} onRetry={reloadRoutes} />
          ) : routes.length ? (
            <>
              <OutstationRouteFilter
                tripType={tripType}
                onTripTypeChange={setTripType}
                routes={unifiedRoutes}
                selectedPickup={routePickupFilter}
                onPickupChange={setRoutePickupFilter}
                matchCount={filteredOutstationRoutes.length}
              />
              {filteredOutstationRoutes.length ? (
                <div className="route-grid">{filteredOutstationRoutes.map((route) => {
                  const activeFixedSpec = tripType === 'One-way' ? route.fixedFareSpec : null;
                  const displayFareINR = tripType === 'Round trip'
                    ? (route.roundTripFareINR ?? route.fareINR)
                    : (activeFixedSpec ? activeFixedSpec.sedanINR : (route.oneWayFareINR ?? route.fareINR));
                  const pickupCity = route.from || route.route.split('→')[0]?.trim() || '';
                  const destinationCity = route.to || route.route.split('→')[1]?.trim() || '';
                  const destMatch = findDestinationCity(allCities, destinationCity);
                  const routeParams = new URLSearchParams();
                  if (activeFixedSpec?.slug) {
                    routeParams.set('fixedRoute', activeFixedSpec.slug);
                    routeParams.set('vehicle', 'swift-dzire');
                  } else if (route.slug) {
                    routeParams.set('route', route.slug);
                  }
                  if (destMatch?.stateSlug || route.destinationStateSlug) routeParams.set('state', destMatch?.stateSlug || route.destinationStateSlug);
                  if (destMatch?.name || destinationCity) routeParams.set('tripCategory', destMatch?.name || destinationCity);
                  if (pickupCity) routeParams.set('pickup', pickupCity);
                  if (destinationCity) routeParams.set('destination', destinationCity);
                  if (tripType === 'Round trip') routeParams.set('tripType', 'Round trip');
                  return <article className="route-card" key={route.slug || route.route}>
                    <div className="route-card-top"><span className="route-card-icon"><MapPin size={17} /></span><span className="route-card-type">{activeFixedSpec ? 'ALL-INCLUSIVE ONE-WAY' : t('routesSection.badge')}</span></div>
                    <h3>{route.route}</h3>
                    <div className="route-card-meta"><span><CarFront size={14} /> {t('units.distanceKm', { km: route.distanceKm })}</span><span><span className="route-clock" aria-hidden="true">◷</span> {t('units.approxHrs', { hours: route.durationHours })}</span></div>
                    <div className="route-card-bottom"><div><small>{tripType === 'Round trip' ? t('routesSection.roundTripFareFrom') : (activeFixedSpec ? 'Fixed one-way sedan fare' : t('routesSection.oneWayFareFrom'))}</small><PriceWithUsd amount={displayFareINR} /></div><Link to={`/book-a-ride?${routeParams.toString()}#route-trip-builder`} className="route-card-quote">{t('routesSection.getQuote')} <ArrowRight size={14} /></Link></div>
                  </article>;
                })}</div>
              ) : (
                <div className="route-grid">
                  <article className="route-card">
                    <div className="route-card-top"><span className="route-card-icon"><MapPin size={17} /></span><span className="route-card-type">CUSTOM PICKUP ROUTE</span></div>
                    <h3>{filteredPickupCity || routePickupFilter} → Your Chosen Destination</h3>
                    <div className="route-card-meta"><span><CarFront size={14} /> Custom highway route</span><span>{tripType}</span></div>
                    <div className="route-card-bottom">
                      <div><small>Fare basis</small><strong>Confirmed on Quote</strong></div>
                      <Link
                        to={`/book-a-ride?${new URLSearchParams({
                          ...(filteredPickupCity ? { pickup: filteredPickupCity } : {}),
                          ...(tripType === 'Round trip' ? { tripType: 'Round trip' } : {})
                        }).toString()}`}
                        className="route-card-quote"
                      >
                        {t('routesSection.getQuote')} <ArrowRight size={14} />
                      </Link>
                    </div>
                  </article>
                </div>
              )}
            </>
          ) : (
            <EmptyCatalogState title="No outstation routes published yet" />
          )}
          <p className="tariff-footnote">{t('routesSection.footnote')}</p>
        </div>
      </section>

      <section className="section">
        <div className="container"><SectionTitle kicker={t('circuitsSection.kicker')} title={t('circuitsSection.title')} action={<div className="carousel-actions"><button onClick={() => scrollCircuits(-1)} aria-label="Previous circuits"><ChevronLeft /></button><button onClick={() => scrollCircuits(1)} aria-label="Next circuits"><ChevronRight /></button></div>} />
          {packagesLoading ? (
            <LoadingSkeletonGrid count={3} columns={3} />
          ) : packagesError ? (
            <ApiErrorState message={packagesError} onRetry={reloadPackages} />
          ) : circuits.length ? (
            <>
              <div className="circuit-track" ref={circuitsRef} onScroll={(event) => { const el = event.currentTarget; setCircuitProgress(el.scrollWidth > el.clientWidth ? el.scrollLeft / (el.scrollWidth - el.clientWidth) : 0); }}>{circuits.map((circuit, index) => {
                const gallery = circuit.gallery?.length ? circuit.gallery : [{ label: circuit.title, src: '/images/home/kex3kcdk0qyf5p9xh8ez.webp' }];
                const activePhotoIndex = circuitPhotoTick % gallery.length;
                const activePhoto = gallery[activePhotoIndex];
                return (
                  <article className="circuit-card" key={circuit.slug || circuit.title}>
                    {gallery.map((photo, photoIdx) => (
                      <img
                        key={`${circuit.title}-${photo.label}`}
                        src={photo.src}
                        alt={`${circuit.title} — ${photo.label}`}
                        className={`circuit-slide-img ${photoIdx === activePhotoIndex ? 'is-active' : ''}`}
                        loading="lazy"
                        fetchpriority={photoIdx === activePhotoIndex ? undefined : 'low'}
                        decoding="async"
                      />
                    ))}
                    <span className="circuit-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="duration-chip">{circuit.days}</span>
                    <div className="circuit-content">
                      <div className="circuit-slide-meta">
                        <span className="circuit-place-tag">{activePhoto.label}</span>
                        <span className="circuit-dots" aria-hidden="true">
                          {gallery.map((photo, dotIdx) => (
                            <i key={photo.label} className={dotIdx === activePhotoIndex ? 'is-active' : ''} />
                          ))}
                        </span>
                      </div>
                      <h3>{circuit.title}</h3>
                      <p>{circuit.desc}</p>
                      <PriceWithUsd amount={circuit.priceINR} prefix={`${t('circuitsSection.from')} `} className="price-dual-circuit" />
                      <Link to={`/packages/${circuit.slug}`} aria-label={`Plan ${circuit.title}`}><ArrowRight size={17} /></Link>
                    </div>
                  </article>
                );
              })}</div>
              <div className="carousel-progress"><i style={{ transform: `scaleX(${Math.max(0.08, circuitProgress)})` }} /></div>
            </>
          ) : (
            <EmptyCatalogState title="No travel circuits published yet" />
          )}
        </div>
      </section>

      <section className="section section-alt" id="tour-packages">
        <div className="container"><SectionTitle kicker={t('packagesSection.kicker')} title={t('packagesSection.title')} action={<div className="carousel-actions package-carousel-actions"><button onClick={() => scrollPackages(-1)} aria-label="Previous packages"><ChevronLeft /></button><button onClick={() => scrollPackages(1)} aria-label="Next packages"><ChevronRight /></button></div>} />
          <div className="package-tabs" role="tablist">{packageTabs.map((tab) => <button key={tab} type="button" role="tab" aria-selected={pkgTab === tab} className={pkgTab === tab ? 'active' : ''} onClick={() => { setPkgTab(tab); setExpandedPackage(null); packagesRef.current?.scrollTo({ left: 0, behavior: 'auto' }); }}>{t(`packagesSection.tabs.${tab}`, tab)}</button>)}</div>
          {packagesLoading ? (
            <LoadingSkeletonGrid count={3} columns={3} />
          ) : packagesError ? (
            <ApiErrorState message={packagesError} onRetry={reloadPackages} />
          ) : (
            <div className="package-grid" ref={packagesRef}><aside className="custom-promo"><span className="promo-icon"><Compass /></span><div className="section-kicker">{t('packagesSection.promoKicker')}</div><h3>{t('packagesSection.promoTitle')}</h3><p>{t('packagesSection.promoDesc')}</p><ul>{(Array.isArray(promoBullets) ? promoBullets : []).map((bullet) => <li key={bullet}><Check size={15} /> {bullet}</li>)}</ul><Link to="/custom-trip" className="btn btn-accent">{t('packagesSection.promoCta')} <ArrowRight size={15} /></Link></aside>
              {visiblePackages.length ? visiblePackages.map((pkg) => {
                const pkgGallery = resolvePackageCitySlides(pkg, allCities);
                const activePkgPhotoIdx = pkgGallery.length ? packagePhotoTick % pkgGallery.length : 0;
                const activePkgPhoto = pkgGallery[activePkgPhotoIdx] || { city: pkg.title, src: pkg.heroImage || '/images/home/kex3kcdk0qyf5p9xh8ez.webp', alt: pkg.title };
                return (
                  <article className="package-card" key={pkg.slug}>
                    <div className="package-image">
                      <Link to={`/packages/${pkg.slug}`} className="package-image-link" aria-label={`View details for ${pkg.title}`} data-active-city={activePkgPhoto.city} data-slide-count={pkgGallery.length}>
                        {pkgGallery.map((photo, photoIdx) => (
                          <img
                            key={`${pkg.slug}-${photo.city}-${photoIdx}`}
                            src={photo.src}
                            alt={photo.alt}
                            className={`package-slide-img ${photoIdx === activePkgPhotoIdx ? 'is-active' : ''}`}
                            data-city={photo.city}
                            loading="lazy"
                            fetchpriority={photoIdx === activePkgPhotoIdx ? undefined : 'low'}
                            decoding="async"
                          />
                        ))}
                      </Link>
                      <span className="package-category">{t(`packagesSection.tabs.${pkg.category}`, pkg.category)}</span>
                      <span className="duration-chip">{(pkg.duration || '').split(' / ')[0]}</span>
                      <div className="package-slide-meta">
                        <span className="circuit-place-tag">
                          {activePkgPhoto.city}
                          {pkgGallery.length > 1 ? ` · ${activePkgPhotoIdx + 1}/${pkgGallery.length}` : ''}
                        </span>
                        {pkgGallery.length > 1 && (
                          <span className="circuit-dots" aria-hidden="true">
                            {pkgGallery.map((photo, dotIdx) => (
                              <i key={`${photo.city}-${dotIdx}`} className={dotIdx === activePkgPhotoIdx ? 'is-active' : ''} />
                            ))}
                          </span>
                        )}
                      </div>
                      <button className={`wishlist-toggle ${savedTrips.includes(pkg.slug) ? 'is-saved' : ''}`} aria-label={savedTrips.includes(pkg.slug) ? `Remove ${pkg.title} from saved trips` : `Save ${pkg.title}`} onClick={() => toggleSavedTrip(pkg.slug)}><Heart size={18} fill={savedTrips.includes(pkg.slug) ? 'currentColor' : 'none'} /></button>
                    </div>
                    <div className="package-body"><h3><Link to={`/packages/${pkg.slug}`} className="package-title-link">{pkg.title}</Link></h3><p className="package-route">{pkg.cities.join(' → ')}</p><div className="package-specs"><span><CheckCircle2 size={14} />{pkg.duration}</span><span><CheckCircle2 size={14} />{pkg.tiers?.length ? 'Std: Dzire · Sup: Ertiga · Lux: Crysta / Hycross' : pkg.vehicle}</span><span><CheckCircle2 size={14} />{pkg.hotelInfo?.startsWith('No hotel') || pkg.hotelInfo?.startsWith('Same-day') ? t('packagesSection.sameDayReturn') : t('packagesSection.hotelOptional')}</span></div><div className="package-price"><span>{t('packagesSection.startingAt')}</span><PriceWithUsd amount={pkg.priceINR} /><small>{pkg.tiers?.length ? 'Standard · Superior · Luxury options inside' : t('packagesSection.indicativeFare')}</small></div><div className="package-actions"><Link to={`/packages/${pkg.slug}`} className="btn btn-primary" aria-label={`${t('packagesSection.viewDetails')} — ${pkg.title}`}>{t('packagesSection.viewDetails')}</Link><Link to="/book-a-ride" className="btn btn-accent" aria-label={`${t('packagesSection.bookNow')} — ${pkg.title}`}>{t('packagesSection.bookNow')}</Link><Link to="/custom-trip" className="btn btn-quiet" aria-label={`${t('packagesSection.customizeTrip')} — ${pkg.title}`}>{t('packagesSection.customizeTrip')}</Link><a className="btn btn-quiet" aria-label={`${t('packagesSection.getQuote')} — ${pkg.title}`} href={buildWhatsAppUrl({ page: `/packages/${pkg.slug}`, item: pkg.title, currency, language })} target="_blank" rel="noreferrer">{t('packagesSection.getQuote')}</a></div><button className="itinerary-toggle" aria-expanded={expandedPackage === pkg.slug} onClick={() => setExpandedPackage(expandedPackage === pkg.slug ? null : pkg.slug)}>{expandedPackage === pkg.slug ? t('packagesSection.hideItinerary') : t('packagesSection.viewFullItinerary')}<ChevronDown size={16} /></button>
                      {expandedPackage === pkg.slug && (
                        <PackageItineraryDetails
                          pkg={pkg}
                          variant="compact"
                          includedLabel={t('packagesSection.included')}
                          excludedLabel={t('packagesSection.notIncluded')}
                        />
                      )}</div>
                  </article>
                );
              }) : (
                <div style={{ gridColumn: 'span 2' }}>
                  <EmptyCatalogState title={t('pages.noPackages')} description={t('pages.noPackagesHint')} />
                </div>
              )}
            </div>
          )}
          <div style={{ marginTop: '2.5rem' }}>
            <GoldenTriangleShowcase
              pkg={vrindavanAgraPkg}
              variantSlug="delhi-vrindavan-mathura-agra-2d1n"
              mode="home"
            />
          </div>
        </div>
      </section>

      <section className="section city-section">
        <div className="container">
          <SectionTitle
            kicker={t('citiesSection.kicker')}
            title={t('citiesSection.title')}
            action={<Link to="/explore" className="text-link">{t('citiesSection.action')} <ArrowRight size={15} /></Link>}
          />
        </div>
        {statesLoading && cityCards.length === 0 ? (
          <div className="container"><LoadingSkeletonGrid count={4} columns={4} compact /></div>
        ) : statesError && cityCards.length === 0 ? (
          <div className="container"><ApiErrorState message={statesError} onRetry={reloadStates} /></div>
        ) : cityCards.length ? (() => {
          const renderCityTile = (city, keyPrefix, index, arrowSize = 18) => (
            <Link
              key={`${keyPrefix}-${city.name}-${index}`}
              to={city.to}
              className="city-tile"
              style={{ backgroundImage: `linear-gradient(0deg, rgba(8,15,25,.8) 0%, rgba(8,15,25,.24) 55%, transparent 85%), url("${city.image}")` }}
            >
              <span className="city-tile-label">
                <strong>{city.name}</strong>
                <small>{city.subtitle}</small>
              </span>
              <span className="city-arrow"><ArrowRight size={arrowSize} /></span>
            </Link>
          );
          return (
            <>
              <div className="city-marquee city-marquee-desktop">
                <div className="city-track">
                  {[...cityCards, ...cityCards].map((city, idx) => renderCityTile(city, 'desk', idx, 18))}
                </div>
              </div>
              <div className="city-marquee-mobile">
                <div className="city-marquee">
                  <div className="city-track city-track-row1">
                    {[...cityCardsRowTop, ...cityCardsRowTop].map((city, idx) => renderCityTile(city, 'top', idx, 14))}
                  </div>
                </div>
                <div className="city-marquee">
                  <div className="city-track city-track-row2">
                    {[...cityCardsRowBottom, ...cityCardsRowBottom].map((city, idx) => renderCityTile(city, 'bot', idx, 14))}
                  </div>
                </div>
              </div>
            </>
          );
        })() : (
          <div className="container"><EmptyCatalogState title="No featured cities published yet" /></div>
        )}
      </section>

      <section className="section section-alt mood-section"><div className="container"><SectionTitle kicker={t('moodsSection.kicker')} title={t('moodsSection.title')} action={<Link to="/travel-by-mood" className="text-link">{t('moodsSection.action')} <ArrowRight size={15} /></Link>} /></div>
        {moodsLoading ? (
          <div className="container"><LoadingSkeletonGrid count={4} columns={4} compact /></div>
        ) : moodsError ? (
          <div className="container"><ApiErrorState message={moodsError} onRetry={reloadMoods} /></div>
        ) : moods.length ? (
          <div className="mood-marquee"><div className="mood-track">{[...moods, ...moods].map((item, index) => {
            const label = item.name || item.mood;
            return (
              <Link key={`${item.slug || label}-${index}`} to={`/travel-by-mood?mood=${encodeURIComponent(label)}`} className="mood-card">
                <img src={item.image || '/images/home/ezvikiqgdffpxbrb5ibh.webp'} alt={item.tagline ? `${label} — ${item.tagline}` : `${label} private journey in India`} loading="lazy" decoding="async" />
                <span>{t(`moodsSection.items.${label}`, label)}<ArrowRight size={14} /></span>
              </Link>
            );
          })}</div></div>
        ) : (
          <div className="container"><EmptyCatalogState title="No travel moods published yet" /></div>
        )}
      </section>

      <section className="section"><div className="container"><SectionTitle kicker={t('fleetSection.kicker')} title={t('fleetSection.title')} action={<Link to="/fleet" className="text-link">{t('fleetSection.viewFullFleet')} <ArrowRight size={15} /></Link>} />
        {vehiclesLoading ? (
          <LoadingSkeletonGrid count={4} columns={4} compact />
        ) : vehiclesError ? (
          <ApiErrorState message={vehiclesError} onRetry={reloadVehicles} />
        ) : vehicles.length ? (
          <div className="fleet-grid">{vehicles.map((vehicle) => {
            const slug = vehicle.slug || vehicle.id;
            return (
              <FleetCard
                key={slug}
                vehicle={vehicle}
                image={vehicle.heroImage}
                variant="home"
                isSelected={selectedRentalVehicleId === slug}
                liveQuote={rentalLiveSummary?.vehicleId === slug ? rentalLiveSummary : null}
                onSelectVehicle={(car) => {
                  setSelectedRentalVehicleId(car.slug || car.id);
                  homeRentalBuilderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />
            );
          })}</div>
        ) : (
          <EmptyCatalogState title="No vehicles published yet" />
        )}
        <div className="fleet-guide">
          <div className="fleet-guide-intro">
            <span className="fleet-guide-badge" aria-hidden="true">
              <Compass size={20} />
            </span>
            <div>
              <div className="section-kicker">{t('fleetSection.guideKicker')}</div>
              <h3>{t('fleetSection.guideTitle')}</h3>
            </div>
            <Link to="/fleet#car-rental-builder" className="fleet-guide-cta">
              {t('fleetSection.bookCar')} <ArrowRight size={15} />
            </Link>
          </div>
          <div className="guide-mapping">
            {(Array.isArray(guideItems) ? guideItems : []).map((g, idx) => {
              const targetVehicles = ['swift-dzire', 'maruti-ertiga', 'innova-crysta', ''];
              const vParam = targetVehicles[idx] ? `?vehicle=${targetVehicles[idx]}` : '';
              return (
                <Link to={`/fleet${vParam}#car-rental-builder`} className="guide-mapping-card" key={g.group}>
                  <span className="guide-step-num" aria-hidden="true">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="guide-item-copy">
                    <strong>{g.group}</strong>
                    <span>{g.car}</span>
                  </div>
                  <ArrowRight size={15} className="guide-item-arrow" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </div>

        <div className="coming-soon">
          <div className="coming-soon-head">
            <div className="coming-soon-title">
              <span className="coming-soon-pulse" aria-hidden="true" />
              <strong>{t('fleetSection.comingTitle')}</strong>
            </div>
            <Link to="/fleet#car-rental-builder" className="coming-soon-cta">
              {t('hero.getFareQuote')} <ArrowRight size={14} />
            </Link>
          </div>
          <div className="coming-soon-grid">
            {(Array.isArray(comingItems) ? comingItems : []).map((item) => (
              <div className="coming-soon-pill" key={item}>
                <Sparkles size={13} aria-hidden="true" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
        <div ref={homeRentalBuilderRef} style={{ marginTop: '1.6rem', scrollMarginTop: '90px' }}>
          <CarRentalBuilder
            sourcePage="/"
            selectedVehicleId={selectedRentalVehicleId}
            onSelectVehicleId={setSelectedRentalVehicleId}
            onSummaryChange={handleRentalSummaryChange}
          />
        </div>
      </div></section>

      <section className="tariff-section"><div className="container"><SectionTitle kicker={t('tariffs.kicker')} title={t('tariffs.title')} /><div className="tariff-grid">{(Array.isArray(tariffItems) ? tariffItems : []).map((item) => <article key={item.title}><span><ShieldCheck /></span><h3>{item.title}</h3><p>{item.copy}</p></article>)}</div></div></section>

      <section className="section section-alt"><div className="container"><SectionTitle kicker={t('booking.kicker')} title={t('booking.title')} /><div className="booking-steps">{(Array.isArray(bookingSteps) ? bookingSteps : []).map((step, index) => <article key={step.title}><span>{String(index + 1).padStart(2, '0')}</span><h3>{step.title}</h3><p>{step.copy}</p></article>)}</div><div className="trust-grid">{(Array.isArray(trustItems) ? trustItems : []).map((item) => <article key={item.title}><ShieldCheck size={21} /><strong>{item.title}</strong><span>{item.copy}</span></article>)}</div></div></section>

      <GuestReviewsSection
        reviews={reviews}
        loading={reviewsLoading}
        error={reviewsError}
        onRetry={reloadReviews}
      />

      <section className="section section-alt"><div className="container"><SectionTitle kicker={t('faq.kicker')} title={t('faq.title')} /><div className="faq-grid">{(Array.isArray(faqItems) ? faqItems : FAQS).map((item, index) => <article className="faq-item" key={item.q}><button className="faq-trigger" aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? -1 : index)}><span>{item.q}</span>{openFaq === index ? <Minus size={17} /> : <Plus size={17} />}</button><div className={`faq-body-wrap ${openFaq === index ? 'faq-open' : ''}`}><div className="faq-body">{item.a}</div></div></article>)}</div></div></section>
    </div>
  );
}
