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
import { PACKAGES, CIRCUITS, FLEET_IMAGES, INITIAL_FLEET, OUTSTATION_ROUTES, MOODS, FAQS, calculateRouteFareINR } from '../data/catalog';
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
  jalMahal: '/images/cities/jaipur-jal-mahal.jpg',
  cityPalaceJaipur: 'https://upload.wikimedia.org/wikipedia/commons/6/69/City_Palace%2C_Jaipur.jpg',
  cityPalaceUdaipur: '/images/cities/udaipur-city-palace.jpg',
  agraFort: '/images/cities/agra-fort.jpg',
  fatehpurSikri: '/images/cities/fatehpur-sikri.jpg',
  oldGoaHeritage: '/images/cities/old-goa-heritage.jpg',
  kashmirMughalGarden: '/images/cities/kashmir-mughal-garden.jpg',
  bikanerFort: '/images/cities/bikaner-junagarh.jpg',
  shimlaRidge: '/images/cities/shimla-ridge.jpg',
  solangValley: '/images/cities/solang-valley.jpg',
  fortKochi: '/images/cities/fort-kochi.jpg',
  prayagrajSangam: '/images/cities/prayagraj-sangam.jpg'
};
const circuitGalleries = {
  'Golden Triangle Classic': [
    { label: 'Delhi', src: homeImages.indiaGate },
    { label: 'Agra', src: homeImages.tajMahal },
    { label: 'Jaipur', src: homeImages.hawaMahal }
  ],
  'Royal Forts of Rajasthan': [
    { label: 'Jaipur Fort', src: homeImages.amberFort },
    { label: 'Jodhpur Fort', src: homeImages.jodhpur },
    { label: 'Jaisalmer Fort', src: homeImages.jaisalmer }
  ],
  'Spiritual UP Trail': [
    { label: 'Varanasi Ghats', src: homeImages.varanasi },
    { label: 'Ayodhya', src: homeImages.ayodhya },
    { label: 'Prayagraj', src: homeImages.prayagrajSangam }
  ],
  'Desert & Lakes Circuit': [
    { label: 'Bikaner', src: homeImages.bikanerFort },
    { label: 'Jaisalmer Dunes', src: homeImages.jaisalmer },
    { label: 'Udaipur Lakes', src: homeImages.udaipur }
  ],
  'Himalayan Escape': [
    { label: 'Shimla', src: homeImages.shimlaRidge },
    { label: 'Manali', src: homeImages.himachal },
    { label: 'Solang Valley', src: homeImages.solangValley }
  ],
  'South India Backwaters': [
    { label: 'Kochi', src: homeImages.fortKochi },
    { label: 'Munnar Hills', src: homeImages.munnar },
    { label: 'Alleppey', src: homeImages.kerala }
  ]
};
const packageGalleries = {
  'golden-triangle-classic': [
    { label: 'Old Delhi', src: homeImages.oldDelhi },
    { label: 'Agra · Taj', src: homeImages.tajMahal },
    { label: 'Jaipur', src: homeImages.hawaMahal }
  ],
  'jaipur-same-day-sightseeing': [
    { label: 'Jal Mahal', src: homeImages.jalMahal },
    { label: 'Amber Fort', src: homeImages.amberFort },
    { label: 'Hawa Mahal', src: homeImages.hawaMahal }
  ],
  'varanasi-ayodhya-spiritual-tour': [
    { label: 'Varanasi', src: homeImages.varanasi },
    { label: 'Ayodhya', src: homeImages.ayodhya },
    { label: 'Prayagraj', src: homeImages.prayagrajSangam }
  ],
  'royal-rajasthan-heritage': [
    { label: 'Jaipur', src: homeImages.amberFort },
    { label: 'Jodhpur', src: homeImages.jodhpur },
    { label: 'Jaisalmer', src: homeImages.jaisalmer }
  ],
  'delhi-heritage-day-tour': [
    { label: 'Qutub Minar', src: homeImages.southDelhi },
    { label: 'India Gate', src: homeImages.indiaGate },
    { label: 'Red Fort', src: homeImages.oldDelhi }
  ],
  'agra-taj-same-day': [
    { label: 'Agra Fort', src: homeImages.agraFort },
    { label: 'Taj Mahal', src: homeImages.tajMahal },
    { label: 'Fatehpur Sikri', src: homeImages.fatehpurSikri }
  ],
  'udaipur-lakes-escape': [
    { label: 'City Palace', src: homeImages.cityPalaceUdaipur },
    { label: 'Lake Pichola', src: homeImages.udaipur },
    { label: 'Jaipur Link', src: homeImages.hawaMahal }
  ],
  'desert-lakes-rajasthan': [
    { label: 'Bikaner', src: homeImages.bikanerFort },
    { label: 'Jaisalmer', src: homeImages.jaisalmer },
    { label: 'Udaipur', src: homeImages.udaipur }
  ],
  'himalayan-escape': [
    { label: 'Shimla', src: homeImages.shimlaRidge },
    { label: 'Manali', src: homeImages.himachal },
    { label: 'Solang Valley', src: homeImages.solangValley }
  ],
  'kerala-backwaters': [
    { label: 'Kochi', src: homeImages.fortKochi },
    { label: 'Munnar Hills', src: homeImages.munnar },
    { label: 'Alleppey', src: homeImages.kerala }
  ],
  'goa-coastal-escape': [
    { label: 'South Goa', src: homeImages.goa },
    { label: 'Fort Aguada', src: homeImages.northGoa },
    { label: 'Old Goa', src: homeImages.oldGoaHeritage }
  ],
  'kashmir-paradise-tour': [
    { label: 'Dal Lake', src: homeImages.kashmir },
    { label: 'Gulmarg', src: homeImages.gulmarg },
    { label: 'Mughal Gardens', src: homeImages.kashmirMughalGarden }
  ]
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
const cityCardsRowTop = cityCards.slice(0, 4);
const cityCardsRowBottom = [...cityCards.slice(4), cityCards[0]];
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
    { image: homeImages.hawaMahal, caption: 'Hawa Mahal — Jaipur, Rajasthan' },
    { image: homeImages.goa, caption: 'Palolem Beach — Goa Coast' },
    { image: homeImages.kerala, caption: 'Alleppey Backwaters — Kerala' },
    { image: homeImages.kashmir, caption: 'Dal Lake — Srinagar, Kashmir' },
    { image: homeImages.himachal, caption: 'Manali Valley — Himachal Pradesh' },
    { image: homeImages.amberFort, caption: 'Amber Fort — Royal Rajasthan' },
    { image: homeImages.indiaGate, caption: 'India Gate — New Delhi' },
    { image: homeImages.varanasi, caption: 'The Ganges Ghats — Varanasi, Uttar Pradesh' },
    { image: homeImages.udaipur, caption: 'Lake Pichola & Palace — Udaipur, Rajasthan' },
    { image: homeImages.munnar, caption: 'Munnar Tea Estates — Kerala' },
    { image: homeImages.northGoa, caption: 'Fort Aguada — North Goa' }
  ],
  rajasthan: [
    { image: homeImages.amberFort, caption: 'Amber Fort — Jaipur, Rajasthan' },
    { image: homeImages.udaipur, caption: 'Lake Pichola & Palace — Udaipur' },
    { image: homeImages.jodhpur, caption: 'Mehrangarh Fort — Jodhpur' },
    { image: homeImages.jaisalmer, caption: 'The Thar Dunes — Jaisalmer' },
    { image: homeImages.bikanerFort, caption: 'Junagarh Fort — Bikaner, Rajasthan' },
    { image: homeImages.cityPalaceUdaipur, caption: 'City Palace — Udaipur' },
    { image: homeImages.ranthambore, caption: 'Ranthambore Heritage & Safari — Rajasthan' }
  ],
  jaipur: [
    { image: homeImages.hawaMahal, caption: 'Hawa Mahal — Jaipur' },
    { image: homeImages.amberFort, caption: 'Amber Fort — Jaipur' },
    { image: homeImages.jalMahal, caption: 'Jal Mahal — Jaipur' },
    { image: homeImages.pushkar, caption: 'Pushkar Lake — Heritage Getaway' },
    { image: homeImages.ajmer, caption: 'Ana Sagar Lake — Ajmer & Jaipur Route' }
  ],
  delhi: [
    { image: homeImages.indiaGate, caption: 'India Gate — New Delhi' },
    { image: homeImages.oldDelhi, caption: 'Red Fort — Old Delhi' },
    { image: homeImages.southDelhi, caption: 'Qutub Minar — South Delhi' },
    { image: homeImages.tajMahal, caption: 'Golden Triangle Express — Delhi to Agra' },
    { image: homeImages.agraFort, caption: 'Mughal Heritage Trail — NCR Corridor' }
  ],
  'uttar-pradesh': [
    { image: homeImages.tajMahal, caption: 'Taj Mahal — Agra' },
    { image: homeImages.varanasi, caption: 'The Ganges Ghats — Varanasi' },
    { image: homeImages.ayodhya, caption: 'Ram Janmabhoomi — Ayodhya' },
    { image: homeImages.mathura, caption: 'Prem Mandir — Vrindavan' },
    { image: homeImages.agraFort, caption: 'Agra Fort — Royal Heritage' },
    { image: homeImages.fatehpurSikri, caption: 'Fatehpur Sikri — Buland Darwaza' },
    { image: homeImages.prayagrajSangam, caption: 'Triveni Sangam — Prayagraj' }
  ],
  goa: [
    { image: homeImages.goa, caption: 'Palolem Beach — South Goa' },
    { image: homeImages.northGoa, caption: 'Fort Aguada — North Goa' },
    { image: homeImages.oldGoaHeritage, caption: 'Old Goa Heritage Churches' },
    { image: homeImages.kerala, caption: 'Arabian Sea Coastal Trail' },
    { image: homeImages.fortKochi, caption: 'Konkan & Malabar Shoreline' }
  ],
  kerala: [
    { image: homeImages.kerala, caption: 'Alleppey Backwaters — Kerala' },
    { image: homeImages.munnar, caption: 'Munnar Tea Estates — Kerala' },
    { image: homeImages.fortKochi, caption: 'Fort Kochi — Heritage & Coast' },
    { image: homeImages.goa, caption: 'Tropical Coastal Retreat' },
    { image: homeImages.udaipur, caption: 'Serene Waterfront Pavilions' }
  ],
  kashmir: [
    { image: homeImages.kashmir, caption: 'Dal Lake — Srinagar, Kashmir' },
    { image: homeImages.gulmarg, caption: 'Snow Meadows — Gulmarg' },
    { image: homeImages.kashmirMughalGarden, caption: 'Shalimar & Nishat Mughal Gardens — Srinagar' },
    { image: homeImages.himachal, caption: 'Himalayan Pine Valleys' },
    { image: homeImages.solangValley, caption: 'High-Altitude Alpine Meadows' }
  ],
  'himachal-pradesh': [
    { image: homeImages.himachal, caption: 'Manali Valley — Himachal Pradesh' },
    { image: homeImages.shimlaRidge, caption: 'The Ridge — Shimla, Himachal Pradesh' },
    { image: homeImages.solangValley, caption: 'Solang Valley — Manali' },
    { image: homeImages.gulmarg, caption: 'Snow Peaks & Mountain Passes' },
    { image: homeImages.kashmir, caption: 'Serene Alpine Waters' }
  ]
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
  const [heroSlideState, setHeroSlideState] = useState({ index: 0, prev: null });
  const slideIndex = heroSlideState.index;
  const prevSlideIndex = heroSlideState.prev;
  const [tripType, setTripType] = useState('One-way');
  const [circuitProgress, setCircuitProgress] = useState(0);
  const [circuitPhotoTick, setCircuitPhotoTick] = useState(0);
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
    setActiveState('all-india');
  }, [setActiveState]);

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
          <div className="route-grid">{OUTSTATION_ROUTES.map((route) => {
            const displayFareINR = calculateRouteFareINR({
              distanceKm: route.distanceKm,
              ratePerKmINR: 12,
              isRoundTrip: tripType === 'Round trip'
            });
            const [pickupCity = '', destinationCity = ''] = route.route.split('→').map((part) => part.trim());
            const destMatch = findRideCity(destinationCity);
            const routeParams = new URLSearchParams();
            if (destMatch?.stateId) routeParams.set('state', destMatch.stateId);
            if (destMatch?.name || destinationCity) routeParams.set('tripCategory', destMatch?.name || destinationCity);
            if (pickupCity) routeParams.set('pickup', pickupCity);
            if (destinationCity) routeParams.set('destination', destinationCity);
            if (tripType === 'Round trip') routeParams.set('tripType', 'Round trip');
            return <article className="route-card reveal" key={route.route}>
              <div className="route-card-top"><span className="route-card-icon"><MapPin size={17} /></span><span className="route-card-type">{t('routesSection.badge')}</span></div>
              <h3>{route.route}</h3>
              <div className="route-card-meta"><span><CarFront size={14} /> {t('units.distanceKm', { km: route.distanceKm })}</span><span><span className="route-clock" aria-hidden="true">◷</span> {t('units.approxHrs', { hours: route.durationHours })}</span></div>
              <div className="route-card-bottom"><div><small>{tripType === 'Round trip' ? t('routesSection.roundTripFareFrom') : t('routesSection.oneWayFareFrom')}</small><strong>{formatPrice(displayFareINR)}</strong></div><Link to={`/book-a-ride?${routeParams.toString()}`} className="route-card-quote">{t('routesSection.getQuote')} <ArrowRight size={14} /></Link></div>
            </article>;
          })}</div><p className="tariff-footnote">{t('routesSection.footnote')}</p>
        </div>
      </section>

      <section className="section">
        <div className="container"><SectionTitle kicker={t('circuitsSection.kicker')} title={t('circuitsSection.title')} action={<div className="carousel-actions"><button onClick={() => scrollCircuits(-1)} aria-label="Previous circuits"><ChevronLeft /></button><button onClick={() => scrollCircuits(1)} aria-label="Next circuits"><ChevronRight /></button></div>} />
          <div className="circuit-track" ref={circuitsRef} onScroll={(event) => { const el = event.currentTarget; setCircuitProgress(el.scrollWidth > el.clientWidth ? el.scrollLeft / (el.scrollWidth - el.clientWidth) : 0); }}>{CIRCUITS.map((circuit, index) => {
            const gallery = circuitGalleries[circuit.title] || [{ label: circuit.title, src: homeImages.tajMahal }];
            const activePhotoIndex = circuitPhotoTick % gallery.length;
            const activePhoto = gallery[activePhotoIndex];
            return (
              <article className="circuit-card" key={circuit.title}>
                {gallery.map((photo, photoIdx) => (
                  <img
                    key={`${circuit.title}-${photo.label}`}
                    src={photo.src}
                    alt={`${circuit.title} — ${photo.label}`}
                    className={`circuit-slide-img ${photoIdx === activePhotoIndex ? 'is-active' : ''}`}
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
                  <strong>{t('circuitsSection.from')} {formatPrice(circuit.priceINR)}</strong>
                  <Link to="/custom-trip" aria-label={`Plan ${circuit.title}`}><ArrowRight size={17} /></Link>
                </div>
              </article>
            );
          })}</div>
          <div className="carousel-progress"><i style={{ transform: `scaleX(${Math.max(0.08, circuitProgress)})` }} /></div>
        </div>
      </section>

      <section className="section section-alt" id="tour-packages">
        <div className="container"><SectionTitle kicker={t('packagesSection.kicker')} title={t('packagesSection.title')} action={<div className="carousel-actions package-carousel-actions"><button onClick={() => scrollPackages(-1)} aria-label="Previous packages"><ChevronLeft /></button><button onClick={() => scrollPackages(1)} aria-label="Next packages"><ChevronRight /></button></div>} />
          <div className="package-tabs" role="tablist">{packageTabs.map((tab) => <button key={tab} type="button" role="tab" aria-selected={pkgTab === tab} className={pkgTab === tab ? 'active' : ''} onClick={() => { setPkgTab(tab); setExpandedPackage(null); packagesRef.current?.scrollTo({ left: 0, behavior: 'auto' }); }}>{t(`packagesSection.tabs.${tab}`, tab)}</button>)}</div>
          <div className="package-grid" ref={packagesRef}><aside className="custom-promo"><span className="promo-icon"><Compass /></span><div className="section-kicker">{t('packagesSection.promoKicker')}</div><h3>{t('packagesSection.promoTitle')}</h3><p>{t('packagesSection.promoDesc')}</p><ul>{(Array.isArray(promoBullets) ? promoBullets : []).map((bullet) => <li key={bullet}><Check size={15} /> {bullet}</li>)}</ul><Link to="/custom-trip" className="btn btn-accent">{t('packagesSection.promoCta')} <ArrowRight size={15} /></Link></aside>
            {visiblePackages.map((pkg) => {
              const pkgGallery = packageGalleries[pkg.slug] || [{ label: pkg.title, src: homeImages.tajMahal }];
              const activePkgPhotoIdx = circuitPhotoTick % pkgGallery.length;
              const activePkgPhoto = pkgGallery[activePkgPhotoIdx];
              return (
                <article className="package-card" key={pkg.slug}>
                  <div className="package-image">
                    {pkgGallery.map((photo, photoIdx) => (
                      <img
                        key={`${pkg.slug}-${photo.label}`}
                        src={photo.src}
                        alt={`${pkg.title} — ${photo.label}`}
                        className={`package-slide-img ${photoIdx === activePkgPhotoIdx ? 'is-active' : ''}`}
                        decoding="async"
                      />
                    ))}
                    <span className="package-category">{t(`packagesSection.tabs.${pkg.category}`, pkg.category)}</span>
                    <span className="duration-chip">{pkg.duration.split(' / ')[0]}</span>
                    <div className="package-slide-meta">
                      <span className="circuit-place-tag">{activePkgPhoto.label}</span>
                      <span className="circuit-dots" aria-hidden="true">
                        {pkgGallery.map((photo, dotIdx) => (
                          <i key={photo.label} className={dotIdx === activePkgPhotoIdx ? 'is-active' : ''} />
                        ))}
                      </span>
                    </div>
                    <button className={`wishlist-toggle ${savedTrips.includes(pkg.slug) ? 'is-saved' : ''}`} aria-label={savedTrips.includes(pkg.slug) ? `Remove ${pkg.title} from saved trips` : `Save ${pkg.title}`} onClick={() => toggleSavedTrip(pkg.slug)}><Heart size={18} fill={savedTrips.includes(pkg.slug) ? 'currentColor' : 'none'} /></button>
                  </div>
                  <div className="package-body"><h3>{pkg.title}</h3><p className="package-route">{pkg.cities.join(' → ')}</p><div className="package-specs"><span><CheckCircle2 size={14} />{pkg.duration}</span><span><CheckCircle2 size={14} />{pkg.vehicle}</span><span><CheckCircle2 size={14} />{pkg.hotelInfo.startsWith('No hotel') ? t('packagesSection.sameDayReturn') : t('packagesSection.hotelOptional')}</span></div><div className="package-price"><span>{t('packagesSection.startingAt')} <strong>{formatPrice(pkg.priceINR)}</strong></span><small>{t('packagesSection.indicativeFare')}</small></div><div className="package-actions"><Link to={`/packages/${pkg.slug}`} className="btn btn-primary">{t('packagesSection.viewDetails')}</Link><Link to="/book-a-ride" className="btn btn-accent">{t('packagesSection.bookNow')}</Link><Link to="/custom-trip" className="btn btn-quiet">{t('packagesSection.customizeTrip')}</Link><a className="btn btn-quiet" href={buildWhatsAppUrl({ page: `/packages/${pkg.slug}`, item: pkg.title, currency, language })} target="_blank" rel="noreferrer">{t('packagesSection.getQuote')}</a></div><button className="itinerary-toggle" aria-expanded={expandedPackage === pkg.slug} onClick={() => setExpandedPackage(expandedPackage === pkg.slug ? null : pkg.slug)}>{expandedPackage === pkg.slug ? t('packagesSection.hideItinerary') : t('packagesSection.viewFullItinerary')}<ChevronDown size={16} /></button>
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
            })}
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
        {(() => {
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
        })()}
      </section>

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
