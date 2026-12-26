import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight,
  Compass, Heart, MapPin, Minus, Plus, ShieldCheck, Sparkles,
  CarFront
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { PACKAGES, CIRCUITS, FLEET_IMAGES, INITIAL_FLEET, OUTSTATION_ROUTES, MOODS, FAQS } from '../data/catalog';
import { FOUNDER_PROFILE } from '../data/brand';
import { GUEST_REVIEWS } from '../data/reviews';
import { findRideCity } from '../data/rideDestinations';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { updatePageMeta } from '../utils/seo';
import CarRentalBuilder from '../components/fleet/CarRentalBuilder';
import FleetCard from '../components/fleet/FleetCard';
import GoldenTriangleShowcase from '../components/packages/GoldenTriangleShowcase';
import PackageItineraryDetails from '../components/packages/PackageItineraryDetails';
import GuestReviewsSection from '../components/reviews/GuestReviewsSection';

const homeImages = {
  amberFort: '/images/home/rajasthan-amber-fort.jpg',
  hawaMahal: '/images/home/jaipur-hawa-mahal.jpg',
  indiaGate: '/images/home/delhi-india-gate.jpg',
  tajMahal: '/images/home/agra-taj-mahal.jpg',
  varanasi: '/images/home/varanasi-ghats.jpg',
  goa: '/images/home/goa-beach.jpg',
  kerala: '/images/home/kerala-backwaters.jpg',
  udaipur: '/images/home/udaipur-lake-palace.jpg',
  jaisalmer: '/images/home/jaisalmer-desert.jpg',
  jodhpur: '/images/home/jodhpur-blue-city.jpg',
  ranthambore: '/images/home/ranthambore-tiger.jpg',
  kashmir: '/images/home/kashmir-dal-lake.jpg',
  himachal: '/images/home/himachal-manali.jpg',
  oldDelhi: '/images/cities/old-delhi-red-fort.jpg',
  southDelhi: '/images/cities/south-delhi-qutub.jpg',
  ayodhya: '/images/cities/ayodhya-ram-mandir.jpg',
  mathura: '/images/cities/mathura-prem-mandir.jpg',
  pushkar: '/images/cities/pushkar-lake-ghats.jpg',
  ajmer: '/images/cities/ajmer-ana-sagar.jpg',
  northGoa: '/images/cities/north-goa-aguada.jpg',
  munnar: '/images/cities/munnar-tea-gardens.jpg',
  gulmarg: '/images/cities/gulmarg-snow-valley.jpg',
  jalMahal: 'https://upload.wikimedia.org/wikipedia/commons/7/77/Jaipur%2C_Jal_Mahal.jpg',
  cityPalaceJaipur: 'https://upload.wikimedia.org/wikipedia/commons/6/69/City_Palace%2C_Jaipur.jpg',
  cityPalaceUdaipur: 'https://upload.wikimedia.org/wikipedia/commons/6/69/Udaipur_City_Palace.jpg',
  agraFort: 'https://upload.wikimedia.org/wikipedia/commons/8/8d/Agra_03-2016_16_Agra_Fort.jpg',
  fatehpurSikri: 'https://upload.wikimedia.org/wikipedia/commons/4/47/Fatehpur_Sikri_042.JPG',
  bikanerFort: 'https://upload.wikimedia.org/wikipedia/commons/6/66/Junagarh_Fort_%28inside_area%29.jpg',
  shimlaRidge: 'https://commons.wikimedia.org/wiki/Special:FilePath/Christ_Church_Shimla.jpg?width=1200'
};
const circuitImages = {
  'Golden Triangle Classic': homeImages.agraFort,
  'Royal Forts of Rajasthan': homeImages.bikanerFort,
  'Spiritual UP Trail': homeImages.mathura,
  'Desert & Lakes Circuit': homeImages.cityPalaceUdaipur,
  'Himalayan Escape': homeImages.shimlaRidge,
  'South India Backwaters': homeImages.kerala
};
const packageImages = {
  'golden-triangle-classic': homeImages.fatehpurSikri,
  'jaipur-same-day-sightseeing': homeImages.jalMahal,
  'varanasi-ayodhya-spiritual-tour': homeImages.varanasi,
  'royal-rajasthan-heritage': homeImages.cityPalaceJaipur,
  'delhi-heritage-day-tour': homeImages.southDelhi,
  'agra-taj-same-day': homeImages.agraFort,
  'udaipur-lakes-escape': homeImages.cityPalaceUdaipur,
  'desert-lakes-rajasthan': homeImages.jaisalmer,
  'himalayan-escape': homeImages.himachal,
  'kerala-backwaters': homeImages.kerala,
  'goa-coastal-escape': homeImages.goa,
  'kashmir-paradise-tour': homeImages.kashmir
};
const moodImages = {
  'Family Holiday': homeImages.ajmer,
  'Romantic Escape': homeImages.udaipur,
  Adventure: homeImages.gulmarg,
  'Spiritual Travel': homeImages.pushkar,
  Wildlife: homeImages.ranthambore,
  'Luxury Travel': homeImages.cityPalaceJaipur,
  'Weekend Getaway': homeImages.goa,
  'Nature Retreat': homeImages.munnar,
  'Heritage Experience': homeImages.oldDelhi,
  'Group Trip': homeImages.ayodhya
};

const destinations = [
  { key: 'delhi', to: '/explore/delhi', image: homeImages.oldDelhi },
  { key: 'rajasthan', to: '/explore/rajasthan', image: homeImages.amberFort },
  { key: 'uttar-pradesh', to: '/explore/uttar-pradesh', image: homeImages.ayodhya },
  { key: 'goa', to: '/explore/goa', image: homeImages.northGoa },
  { key: 'kerala', to: '/explore/kerala', image: homeImages.munnar },
  { key: 'kashmir', to: '/explore/kashmir', image: homeImages.gulmarg },
  { key: 'himachal-pradesh', to: '/explore/himachal-pradesh', image: homeImages.himachal },
  { key: 'golden-triangle', to: '/packages/golden-triangle-classic', image: homeImages.fatehpurSikri }
];
const cityCards = [
  { name: 'Jaipur', subtitle: 'The Pink City', to: '/explore/rajasthan/jaipur', image: homeImages.hawaMahal },
  { name: 'New Delhi', subtitle: 'Imperial capital', to: '/explore/delhi/new-delhi', image: homeImages.indiaGate },
  { name: 'Agra', subtitle: 'City of the Taj', to: '/explore/uttar-pradesh/agra', image: homeImages.tajMahal },
  { name: 'Udaipur', subtitle: 'City of Lakes', to: '/explore/rajasthan/udaipur', image: homeImages.udaipur },
  { name: 'Varanasi', subtitle: 'The eternal city', to: '/explore/uttar-pradesh/varanasi', image: homeImages.varanasi },
  { name: 'Jaisalmer', subtitle: 'Golden desert city', to: '/explore/rajasthan/jaisalmer', image: homeImages.jaisalmer },
  { name: 'Jodhpur', subtitle: 'The Blue City', to: '/explore/rajasthan/jodhpur', image: homeImages.jodhpur }
];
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
const heroSlides = {
  'all-india': [
    { image: homeImages.tajMahal, caption: 'Taj Mahal — Agra, Uttar Pradesh' },
    { image: homeImages.amberFort, caption: 'Amber Fort — Jaipur, Rajasthan' },
    { image: homeImages.varanasi, caption: 'The Ganges ghats — Varanasi, Uttar Pradesh' }
  ],
  rajasthan: [
    { image: homeImages.amberFort, caption: 'Amber Fort — Jaipur' },
    { image: homeImages.jodhpur, caption: 'Mehrangarh Fort — Jodhpur' },
    { image: homeImages.jaisalmer, caption: 'The Thar dunes — Jaisalmer' }
  ],
  jaipur: [
    { image: homeImages.hawaMahal, caption: 'Hawa Mahal — Jaipur' },
    { image: homeImages.amberFort, caption: 'Amber Fort — Jaipur' }
  ],
  delhi: [{ image: homeImages.indiaGate, caption: 'India Gate — New Delhi' }],
  'uttar-pradesh': [
    { image: homeImages.varanasi, caption: 'The Ganges ghats — Varanasi' },
    { image: homeImages.tajMahal, caption: 'Taj Mahal — Agra' }
  ],
  goa: [{ image: homeImages.goa, caption: 'Palolem Beach — Goa' }],
  kerala: [{ image: homeImages.kerala, caption: 'Alleppey Backwaters — Kerala' }],
  kashmir: [{ image: homeImages.kashmir, caption: 'Dal Lake — Srinagar, Kashmir' }],
  'himachal-pradesh': [{ image: homeImages.himachal, caption: 'Manali valley — Himachal Pradesh' }]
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
  const { formatPrice, currency } = useCurrency();
  const { language, t } = useLanguage();
  const [pkgTab, setPkgTab] = useState('All');
  const [openFaq, setOpenFaq] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [tripType, setTripType] = useState('One-way');
  const [circuitProgress, setCircuitProgress] = useState(0);
  const [savedTrips, setSavedTrips] = useLocalList('stt_wishlist', []);
  const [selectedRentalVehicleId, setSelectedRentalVehicleId] = useState(INITIAL_FLEET[0].id);
  const [expandedPackage, setExpandedPackage] = useState(null);
  const homeRentalBuilderRef = useRef(null);
  const circuitsRef = useRef(null);
  const packagesRef = useRef(null);
  const visiblePackages = useMemo(() => {
    if (pkgTab === 'All') return PACKAGES;
    const target = normalizeCategory(pkgTab);
    return PACKAGES.filter((pkg) => normalizeCategory(pkg.category) === target);
  }, [pkgTab]);
  const spotlight = PACKAGES[0];
  const activeSlides = heroSlides[activeState] || heroSlides['all-india'];
  const slideCount = activeSlides.length;

  const promoBullets = t('packagesSection.promoBullets', { returnObjects: true });
  const guideItems = t('fleetSection.guideItems', { returnObjects: true });
  const comingItems = t('fleetSection.comingItems', { returnObjects: true });
  const tariffItems = t('tariffs.items', { returnObjects: true });
  const bookingSteps = t('booking.steps', { returnObjects: true });
  const trustItems = t('booking.trust', { returnObjects: true });
  const faqItems = t('faq.items', { returnObjects: true });

  useEffect(() => {
    updatePageMeta({
      title: 'Sawariya Tour and Travels | Private Chauffeur Journeys Across India',
      description: 'Explore private chauffeur tours, curated India packages, and transparent outstation fares with Sawariya Tour and Travels.',
      canonicalPath: '/',
      schema: {
        '@context': 'https://schema.org',
        '@type': 'TravelAgency',
        name: 'Sawariya Tour and Travels',
        url: 'https://SawariyaToursTravels.in',
        foundingDate: String(FOUNDER_PROFILE.foundedYear),
        founder: { '@type': 'Person', name: FOUNDER_PROFILE.name, email: FOUNDER_PROFILE.email },
        telephone: ['+91-7374817474', '+91-8561997438'],
        address: { '@type': 'PostalAddress', addressLocality: 'Jaipur', addressRegion: 'Rajasthan', addressCountry: 'IN' }
      }
    });
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setSlideIndex((index) => (index + 1) % slideCount), 6500);
    return () => window.clearInterval(timer);
  }, [slideCount]);

  useEffect(() => {
    setSlideIndex(0);
  }, [activeState]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const changeSlide = (direction) => setSlideIndex((index) => (index + direction + slideCount) % slideCount);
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
        {activeSlides.map((slide, index) => (
          <div key={`${slide.image}-${index}`} className={`hero-slide ${slideIndex === index ? 'hero-slide-active' : ''}`} style={{ backgroundImage: `linear-gradient(90deg, rgba(10,16,27,.82), rgba(10,16,27,.20)), linear-gradient(0deg, rgba(10,16,27,.64), transparent 55%), url("${slide.image}")` }} />
        ))}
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
                    <span className="theme-swatches"><i style={{ background: region.colors.primary }} /><i style={{ background: region.colors.accent }} /><i style={{ background: region.colors.secondary }} /></span>
                    {region.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="hero-controls">
              <div className="hero-slide-copy"><strong>{regionHeroTitles[activeState] || 'DISCOVER INDIA — YOUR WAY'}</strong><span>{String(slideIndex + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')} · {activeSlides[slideIndex]?.caption}</span></div>
              <div className="hero-segments">{activeSlides.map((_, index) => <button key={index} aria-label={`Go to slide ${index + 1}`} className={`hero-segment ${index === slideIndex ? 'hero-segment-active' : ''}`} onClick={() => setSlideIndex(index)}><i /></button>)}</div>
              <div className="hero-arrows"><button onClick={() => changeSlide(-1)} aria-label="Previous slide"><ChevronLeft size={18} /></button><button onClick={() => changeSlide(1)} aria-label="Next slide"><ChevronRight size={18} /></button></div>
            </div>
          </div>
          <div className="hero-floating-cards" aria-label="Popular travel services">
            <article className="hero-floating-card">
              <span className="hero-card-icon"><MapPin size={20} /></span>
              <div><h2>{t('hero.cardToursTitle')}</h2><div className="hero-card-actions"><Link className="hero-card-primary" to="/packages">{t('hero.exploreTours')} <ArrowRight size={14} /></Link><Link className="hero-card-outline" to="/custom-trip">{t('hero.buildCustomTrip')}</Link></div></div>
            </article>
            <article className="hero-floating-card">
              <span className="hero-card-icon"><CarFront size={20} /></span>
              <div><h2>{t('hero.cardRideTitle')}</h2><div className="hero-card-actions"><Link className="hero-card-primary" to="/fleet#car-rental-builder">{t('hero.bookCar')} <ArrowRight size={14} /></Link><Link className="hero-card-outline" to="/book-a-ride">{t('hero.getFareQuote')}</Link></div></div>
            </article>
          </div>
        </div>
      </section>

      <section className="quick-actions container reveal">
        <article className="quick-card"><span className="quick-icon"><Compass /></span><div><div className="section-kicker">{t('hero.quickMade')}</div><h2>{t('hero.cardToursTitle')}</h2><p>{t('hero.quickMadeDesc')}</p><div className="quick-links"><Link to="/packages">{t('hero.exploreTours')} <ArrowRight size={15} /></Link><Link to="/custom-trip">{t('hero.buildCustomTrip')} <ArrowRight size={15} /></Link></div></div></article>
        <article className="quick-card"><span className="quick-icon"><MapPin /></span><div><div className="section-kicker">{t('hero.quickRide')}</div><h2>{t('hero.cardRideTitle')}</h2><p>{t('hero.quickRideDesc')}</p><div className="quick-links"><Link to="/fleet#car-rental-builder">{t('hero.bookCar')} <ArrowRight size={15} /></Link><Link to="/book-a-ride">{t('hero.getFareQuote')} <ArrowRight size={15} /></Link></div></div></article>
      </section>

      <section className="section destination-section">
        <div className="container">
          <SectionTitle kicker={t('destinations.kicker')} title={t('destinations.title')} />
          <div className="destination-grid">
            {destinations.map((destination) => <Link className="destination-card reveal" to={destination.to} key={destination.key} style={{ backgroundImage: `linear-gradient(0deg, rgba(8,15,25,.75), transparent 80%), url("${destination.image}")` }}><span><strong>{t(`destinations.items.${destination.key}.title`)}</strong><small>{t(`destinations.items.${destination.key}.subtitle`)}</small></span><ArrowRight size={18} /></Link>)}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container reveal">
          <GoldenTriangleShowcase pkg={spotlight} mode="home" />
        </div>
      </section>

      <section className="stats-strip"><div className="container stats-grid">{[['7', t('stats.states')], ['24+', t('stats.cities')], [String(PACKAGES.length), t('stats.packages')], ['13', t('stats.languages')], ['24/7', t('stats.support')]].map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div></section>

      <section className="section section-alt">
        <div className="container"><SectionTitle kicker={t('routesSection.kicker')} title={t('routesSection.title')} action={<div className="segmented-control" aria-label="Choose trip type"><button type="button" aria-pressed={tripType === 'One-way'} className={tripType === 'One-way' ? 'selected' : ''} onClick={() => setTripType('One-way')}>{t('routesSection.oneWay')}</button><button type="button" aria-pressed={tripType === 'Round trip'} className={tripType === 'Round trip' ? 'selected' : ''} onClick={() => setTripType('Round trip')}>{t('routesSection.roundTrip')}</button></div>} />
          <div className="route-grid">{OUTSTATION_ROUTES.map((route, index) => {
            const fares = [3660,3096,3180,5040,4320,7020,10140,2460,4320,2460];
            const fare = fares[index] || route.fareINR;
            const [pickupCity = '', destinationCity = ''] = route.route.split('→').map((part) => part.trim());
            const destMatch = findRideCity(destinationCity);
            const routeParams = new URLSearchParams();
            if (destMatch?.stateId) routeParams.set('state', destMatch.stateId);
            if (destMatch?.name || destinationCity) routeParams.set('tripCategory', destMatch?.name || destinationCity);
            if (pickupCity) routeParams.set('pickup', pickupCity);
            if (destinationCity) routeParams.set('destination', destinationCity);
            return <article className="route-card reveal" key={route.route}>
              <div className="route-card-top"><span className="route-card-icon"><MapPin size={17} /></span><span className="route-card-type">{t('routesSection.badge')}</span></div>
              <h3>{route.route}</h3>
              <div className="route-card-meta"><span><CarFront size={14} /> {t('units.distanceKm', { km: route.distanceKm })}</span><span><span className="route-clock" aria-hidden="true">◷</span> {t('units.approxHrs', { hours: route.durationHours })}</span></div>
              <div className="route-card-bottom"><div><small>{tripType === 'Round trip' ? t('routesSection.roundTripFareFrom') : t('routesSection.oneWayFareFrom')}</small><strong>{formatPrice(Math.round(fare * (tripType === 'Round trip' ? 1.8 : 1)))}</strong></div><Link to={`/book-a-ride?${routeParams.toString()}`} className="route-card-quote">{t('routesSection.getQuote')} <ArrowRight size={14} /></Link></div>
            </article>;
          })}</div><p className="tariff-footnote">{t('routesSection.footnote')}</p>
        </div>
      </section>

      <section className="section">
        <div className="container"><SectionTitle kicker={t('circuitsSection.kicker')} title={t('circuitsSection.title')} action={<div className="carousel-actions"><button onClick={() => scrollCircuits(-1)} aria-label="Previous circuits"><ChevronLeft /></button><button onClick={() => scrollCircuits(1)} aria-label="Next circuits"><ChevronRight /></button></div>} />
          <div className="circuit-track" ref={circuitsRef} onScroll={(event) => { const el = event.currentTarget; setCircuitProgress(el.scrollWidth > el.clientWidth ? el.scrollLeft / (el.scrollWidth - el.clientWidth) : 0); }}>{CIRCUITS.map((circuit, index) => <article className="circuit-card" key={circuit.title}><img src={circuitImages[circuit.title] || homeImages.tajMahal} alt={circuit.title} loading="lazy" /><span className="circuit-number">{String(index + 1).padStart(2, '0')}</span><span className="duration-chip">{circuit.days}</span><div className="circuit-content"><h3>{circuit.title}</h3><p>{circuit.desc}</p><strong>{t('circuitsSection.from')} {formatPrice(circuit.priceINR)}</strong><Link to="/custom-trip" aria-label={`Plan ${circuit.title}`}><ArrowRight size={17} /></Link></div></article>)}</div>
          <div className="carousel-progress"><i style={{ transform: `scaleX(${Math.max(0.08, circuitProgress)})` }} /></div>
        </div>
      </section>

      <section className="section section-alt" id="tour-packages">
        <div className="container"><SectionTitle kicker={t('packagesSection.kicker')} title={t('packagesSection.title')} action={<div className="carousel-actions package-carousel-actions"><button onClick={() => scrollPackages(-1)} aria-label="Previous packages"><ChevronLeft /></button><button onClick={() => scrollPackages(1)} aria-label="Next packages"><ChevronRight /></button></div>} />
          <div className="package-tabs" role="tablist">{packageTabs.map((tab) => <button key={tab} type="button" role="tab" aria-selected={pkgTab === tab} className={pkgTab === tab ? 'active' : ''} onClick={() => { setPkgTab(tab); setExpandedPackage(null); packagesRef.current?.scrollTo({ left: 0, behavior: 'auto' }); }}>{t(`packagesSection.tabs.${tab}`, tab)}</button>)}</div>
          <div className="package-grid" ref={packagesRef}><aside className="custom-promo"><span className="promo-icon"><Compass /></span><div className="section-kicker">{t('packagesSection.promoKicker')}</div><h3>{t('packagesSection.promoTitle')}</h3><p>{t('packagesSection.promoDesc')}</p><ul>{(Array.isArray(promoBullets) ? promoBullets : []).map((bullet) => <li key={bullet}><Check size={15} /> {bullet}</li>)}</ul><Link to="/custom-trip" className="btn btn-accent">{t('packagesSection.promoCta')} <ArrowRight size={15} /></Link></aside>
            {visiblePackages.map((pkg) => <article className="package-card" key={pkg.slug}><div className="package-image"><img src={packageImages[pkg.slug] || homeImages.tajMahal} alt={pkg.title} loading="lazy" /><span className="package-category">{t(`packagesSection.tabs.${pkg.category}`, pkg.category)}</span><span className="duration-chip">{pkg.duration.split(' / ')[0]}</span><button className={`wishlist-toggle ${savedTrips.includes(pkg.slug) ? 'is-saved' : ''}`} aria-label={savedTrips.includes(pkg.slug) ? `Remove ${pkg.title} from saved trips` : `Save ${pkg.title}`} onClick={() => toggleSavedTrip(pkg.slug)}><Heart size={18} fill={savedTrips.includes(pkg.slug) ? 'currentColor' : 'none'} /></button></div>
              <div className="package-body"><h3>{pkg.title}</h3><p className="package-route">{pkg.cities.join(' → ')}</p><div className="package-specs"><span><CheckCircle2 size={14} />{pkg.duration}</span><span><CheckCircle2 size={14} />{pkg.vehicle}</span><span><CheckCircle2 size={14} />{pkg.hotelInfo.startsWith('No hotel') ? t('packagesSection.sameDayReturn') : t('packagesSection.hotelOptional')}</span></div><div className="package-price"><span>{t('packagesSection.startingAt')} <strong>{formatPrice(pkg.priceINR)}</strong></span><small>{t('packagesSection.indicativeFare')}</small></div><div className="package-actions"><Link to={`/packages/${pkg.slug}`} className="btn btn-primary">{t('packagesSection.viewDetails')}</Link><Link to="/book-a-ride" className="btn btn-accent">{t('packagesSection.bookNow')}</Link><Link to="/custom-trip" className="btn btn-quiet">{t('packagesSection.customizeTrip')}</Link><a className="btn btn-quiet" href={buildWhatsAppUrl({ page: `/packages/${pkg.slug}`, item: pkg.title, currency, language })} target="_blank" rel="noreferrer">{t('packagesSection.getQuote')}</a></div><button className="itinerary-toggle" aria-expanded={expandedPackage === pkg.slug} onClick={() => setExpandedPackage(expandedPackage === pkg.slug ? null : pkg.slug)}>{expandedPackage === pkg.slug ? t('packagesSection.hideItinerary') : t('packagesSection.viewFullItinerary')}<ChevronDown size={16} /></button>
                {expandedPackage === pkg.slug && (
                  <PackageItineraryDetails
                    pkg={pkg}
                    variant="compact"
                    includedLabel={t('packagesSection.included')}
                    excludedLabel={t('packagesSection.notIncluded')}
                  />
                )}</div>
            </article>)}
          </div>
        </div>
      </section>

      <section className="section city-section"><div className="container"><SectionTitle kicker={t('citiesSection.kicker')} title={t('citiesSection.title')} action={<Link to="/explore" className="text-link">{t('citiesSection.action')} <ArrowRight size={15} /></Link>} /></div><div className="city-marquee"><div className="city-track">{[...cityCards, ...cityCards].map((city, index) => <Link key={`${city.name}-${index}`} to={city.to} className="city-tile" style={{ backgroundImage: `linear-gradient(0deg, rgba(8,15,25,.75), transparent 78%), url("${city.image}")` }}><span className="city-tile-label"><strong>{city.name}</strong><small>{city.subtitle}</small></span><span className="city-arrow"><ArrowRight size={18} /></span></Link>)}</div></div></section>

      <section className="section section-alt mood-section"><div className="container"><SectionTitle kicker={t('moodsSection.kicker')} title={t('moodsSection.title')} action={<Link to="/travel-by-mood" className="text-link">{t('moodsSection.action')} <ArrowRight size={15} /></Link>} /></div><div className="mood-marquee"><div className="mood-track">{[...MOODS, ...MOODS].map((mood, index) => <Link key={`${mood}-${index}`} to={`/travel-by-mood?mood=${encodeURIComponent(mood)}`} className="mood-card"><img src={moodImages[mood] || homeImages.udaipur} alt={`${mood} in India`} loading="lazy" /><span>{t(`moodsSection.items.${mood}`, mood)}<ArrowRight size={14} /></span></Link>)}</div></div></section>

      <section className="section"><div className="container"><SectionTitle kicker={t('fleetSection.kicker')} title={t('fleetSection.title')} action={<Link to="/fleet" className="text-link">{t('fleetSection.viewFullFleet')} <ArrowRight size={15} /></Link>} />
        <div className="fleet-grid">{INITIAL_FLEET.map((vehicle) => (
          <FleetCard
            key={vehicle.id}
            vehicle={vehicle}
            image={FLEET_IMAGES[vehicle.id]}
            variant="home"
            isSelected={selectedRentalVehicleId === vehicle.id}
            onSelectVehicle={(car) => {
              setSelectedRentalVehicleId(car.id);
              homeRentalBuilderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        ))}</div>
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
          />
        </div>
      </div></section>

      <section className="tariff-section"><div className="container"><SectionTitle kicker={t('tariffs.kicker')} title={t('tariffs.title')} /><div className="tariff-grid">{(Array.isArray(tariffItems) ? tariffItems : []).map((item) => <article key={item.title}><span><ShieldCheck /></span><h3>{item.title}</h3><p>{item.copy}</p></article>)}</div></div></section>

      <section className="section section-alt"><div className="container"><SectionTitle kicker={t('booking.kicker')} title={t('booking.title')} /><div className="booking-steps">{(Array.isArray(bookingSteps) ? bookingSteps : []).map((step, index) => <article key={step.title}><span>{String(index + 1).padStart(2, '0')}</span><h3>{step.title}</h3><p>{step.copy}</p></article>)}</div><div className="trust-grid">{(Array.isArray(trustItems) ? trustItems : []).map((item) => <article key={item.title}><ShieldCheck size={21} /><strong>{item.title}</strong><span>{item.copy}</span></article>)}</div></div></section>

      <GuestReviewsSection reviews={GUEST_REVIEWS} />

      <section className="section section-alt"><div className="container"><SectionTitle kicker={t('faq.kicker')} title={t('faq.title')} /><div className="faq-grid">{(Array.isArray(faqItems) ? faqItems : FAQS).map((item, index) => <article className="faq-item" key={item.q}><button className="faq-trigger" aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? -1 : index)}><span>{item.q}</span>{openFaq === index ? <Minus size={17} /> : <Plus size={17} />}</button><div className={`faq-body-wrap ${openFaq === index ? 'faq-open' : ''}`}><div className="faq-body">{item.a}</div></div></article>)}</div></div></section>
    </div>
  );
}
