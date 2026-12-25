import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight,
  Compass, Heart, MapPin, Minus, Plus, ShieldCheck, Sparkles, Star, X,
  Plane, CarFront
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { PACKAGES, CIRCUITS, INITIAL_FLEET, AIRPORT_TRANSFERS, OUTSTATION_ROUTES, MOODS, FAQS } from '../data/catalog';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { updatePageMeta } from '../utils/seo';

const photos = [
  'photo-1599661046827-dacff0c0f09a',
  'photo-1564507592333-c60657eea523',
  'photo-1514222134-b57cbb8ce073',
  'photo-1524492412937-b28074a5d7da',
  'photo-1514222134-b57cbb8ce073',
  'photo-1500530855697-b586d89ba3ee',
  'photo-1501785888041-af3ef285b470',
  'photo-1518509562904-e7ef99cdcc86',
  'photo-1530789253388-582c481c54b0',
  'photo-1519681393784-d120267933ba'
].map((id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=85`);
const vehiclePhotos = [
  'photo-1503376780353-7e6692767b70',
  'photo-1549317661-bd32c8ce0db2',
  'photo-1519641471654-76ce0107ad1b',
  'photo-1533473359331-0135ef1b58bf'
].map((id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=85`);

const destinations = [
  { title: 'Delhi', subtitle: 'Capital & IGI gateway', to: '/explore/delhi', image: photos[2] },
  { title: 'Rajasthan', subtitle: 'Jaipur · Udaipur · Jaisalmer', to: '/explore/rajasthan', image: photos[0] },
  { title: 'Uttar Pradesh', subtitle: 'Agra · Varanasi · Ayodhya', to: '/explore/uttar-pradesh', image: photos[1] },
  { title: 'Golden Triangle', subtitle: 'Delhi – Agra – Jaipur', to: '/packages/golden-triangle-classic', image: photos[3] },
  { title: 'Himachal / Kashmir', subtitle: 'Mountain escapes', to: '/explore/himachal-pradesh', image: photos[8] },
  { title: 'Kerala / Goa', subtitle: 'Backwaters & beaches', to: '/explore/kerala', image: photos[7] }
];
const marqueeBenefits = ['Jaipur-based team', 'Private AC cars', 'Experienced chauffeurs', 'Transparent tariffs', 'Airport meet & greet'];
const cityCards = [
  { name: 'Jaipur', subtitle: 'The Pink City', to: '/explore/rajasthan/jaipur', image: photos[0] },
  { name: 'New Delhi', subtitle: 'Imperial capital', to: '/explore/delhi/new-delhi', image: photos[2] },
  { name: 'Agra', subtitle: 'City of the Taj', to: '/explore/uttar-pradesh/agra', image: photos[1] },
  { name: 'Udaipur', subtitle: 'City of Lakes', to: '/explore/rajasthan/udaipur', image: photos[4] },
  { name: 'Varanasi', subtitle: 'The eternal city', to: '/explore/uttar-pradesh/varanasi', image: photos[3] },
  { name: 'Jaisalmer', subtitle: 'Golden desert city', to: '/explore/rajasthan/jaisalmer', image: photos[5] }
];
const reviewTrips = [
  'Golden Triangle Classic', 'Royal Forts of Rajasthan', 'Spiritual UP Trail',
  'Jaipur sightseeing', 'Delhi heritage tour', 'Agra same-day tour',
  'Airport transfer', 'Outstation ride', 'Custom India itinerary',
  'Udaipur lakes escape', 'Desert & Lakes circuit', 'Himalayan Escape',
  'South India Backwaters', 'Private car rental', 'Other'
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
const regionSlideOffsets = {
  'all-india': 0, rajasthan: 1, jaipur: 2, delhi: 3,
  'uttar-pradesh': 4, goa: 5, kerala: 6, kashmir: 7, 'himachal-pradesh': 8
};
const regionSlideCaptions = {
  'all-india': ['Amber Fort — Jaipur, Rajasthan', 'Taj Mahal — Agra, Uttar Pradesh', 'India Gate — New Delhi'],
  rajasthan: ['Amber Fort — Jaipur', 'Mehrangarh Fort — Jodhpur', 'Jaisalmer Fort — Jaisalmer'],
  jaipur: ['Hawa Mahal — Jaipur', 'Amber Fort — Jaipur', 'City Palace — Jaipur'],
  delhi: ['India Gate — New Delhi', 'Humayun’s Tomb — Delhi', 'Red Fort — Old Delhi'],
  'uttar-pradesh': ['Taj Mahal — Agra', 'Kashi Ghats — Varanasi', 'Ram Mandir — Ayodhya'],
  goa: ['Old Goa — Goa', 'Palolem Beach — South Goa', 'Aguada Fort — North Goa'],
  kerala: ['Alleppey Backwaters — Kerala', 'Tea Gardens — Munnar', 'Fort Kochi — Kerala'],
  kashmir: ['Dal Lake — Srinagar', 'Gulmarg — Kashmir', 'Pahalgam — Kashmir'],
  'himachal-pradesh': ['The Ridge — Shimla', 'Solang Valley — Manali', 'Kufri — Himachal']
};

function SectionTitle({ kicker, title, action }) {
  return <div className="section-header"><div><div className="section-kicker">{kicker}</div><h2>{title}</h2></div>{action}</div>;
}

function useLocalList(key) {
  const [value, setValue] = useState(() => {
    try {
      const savedValue = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(savedValue)) throw new TypeError(`${key} data must be a list`);
      return savedValue;
    } catch (error) {
      console.error(`Unable to read saved ${key} data.`, error);
      return [];
    }
  });
  return [value, setValue];
}

export default function Home() {
  const { allThemes, activeState, setActiveState, theme } = useTheme();
  const { formatPrice, currency } = useCurrency();
  const { language, t } = useLanguage();
  const [pkgTab, setPkgTab] = useState('All');
  const [openFaq, setOpenFaq] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [tripType, setTripType] = useState('One-way');
  const [circuitProgress, setCircuitProgress] = useState(0);
  const [savedTrips, setSavedTrips] = useLocalList('stt_wishlist');
  const [reviews, setReviews] = useLocalList('stt_reviews');
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reviewModal, setReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [expandedPackage, setExpandedPackage] = useState(null);
  const circuitsRef = useRef(null);
  const packagesRef = useRef(null);
  const visiblePackages = useMemo(() => pkgTab === 'All' ? PACKAGES : PACKAGES.filter((pkg) => pkg.category === pkgTab), [pkgTab]);
  const spotlight = PACKAGES[0];
  const slideCount = 8;
  const slideOffset = regionSlideOffsets[activeState] || 0;
  const activeSlides = Array.from({ length: slideCount }, (_, index) => photos[(index + slideOffset) % photos.length]);
  const slideCaptions = regionSlideCaptions[activeState] || regionSlideCaptions['all-india'];

  useEffect(() => {
    updatePageMeta({
      title: 'Sawariya Tours and Travels | Private Chauffeur Journeys Across India',
      description: 'Explore private chauffeur tours, curated India packages, airport transfers, and transparent outstation fares with Sawariya Tours and Travels.',
      canonicalPath: '/',
      schema: {
        '@context': 'https://schema.org',
        '@type': 'TravelAgency',
        name: 'Sawariya Tours and Travels',
        url: 'https://SawariyaToursTravels.in',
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
  const postReview = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const review = {
      id: `${Date.now()}`,
      name: formData.get('name').trim(),
      location: formData.get('location').trim(),
      trip: formData.get('trip'),
      message: formData.get('review').trim(),
      rating: reviewRating
    };
    const nextReviews = [review, ...reviews];
    setReviews(nextReviews);
    localStorage.setItem('stt_reviews', JSON.stringify(nextReviews));
    setReviewIndex(0);
    setReviewModal(false);
    setReviewRating(0);
  };

  return (
    <div>
      <section className="hero-banner hero-showcase" aria-label="Featured India journeys">
        {activeSlides.map((image, index) => (
          <div key={`${image}-${index}`} className={`hero-slide ${slideIndex === index ? 'hero-slide-active' : ''}`} style={{ backgroundImage: `linear-gradient(90deg, rgba(10,16,27,.82), rgba(10,16,27,.20)), linear-gradient(0deg, rgba(10,16,27,.64), transparent 55%), url("${image}")` }} />
        ))}
        <div className="container hero-content">
          <span className="hero-eyebrow"><Sparkles size={14} /> PRIVATE CHAUFFEUR JOURNEYS FROM JAIPUR</span>
          <h1>{t('heroTitle') === 'Private Chauffeur Tours Across India' ? 'Discover royal India at your own pace' : t('heroTitle')}</h1>
          <p>Tailor-made tours across Rajasthan, Delhi, Uttar Pradesh and beyond — in a clean private car with an experienced chauffeur and transparent pricing.</p>
          <Link to="/custom-trip" className="btn btn-accent">{t('planTrip')} <ArrowRight size={16} /></Link>
          <div className="hero-region-picker">
            <span className="hero-picker-label">CHOOSE A REGION THEME · ALL INDIA — ROYAL, PREMIUM, TIMELESS</span>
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
            <div className="hero-slide-copy"><strong>{regionHeroTitles[activeState] || 'DISCOVER INDIA — YOUR WAY'}</strong><span>{String(slideIndex + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')} · {slideCaptions[slideIndex % slideCaptions.length]}</span></div>
            <div className="hero-segments">{activeSlides.map((_, index) => <button key={index} aria-label={`Go to slide ${index + 1}`} className={`hero-segment ${index === slideIndex ? 'hero-segment-active' : ''}`} onClick={() => setSlideIndex(index)}><i /></button>)}</div>
            <div className="hero-arrows"><button onClick={() => changeSlide(-1)} aria-label="Previous slide"><ChevronLeft size={18} /></button><button onClick={() => changeSlide(1)} aria-label="Next slide"><ChevronRight size={18} /></button></div>
          </div>
          <div className="hero-floating-cards" aria-label="Popular travel services">
            <article className="hero-floating-card">
              <span className="hero-card-icon"><MapPin size={20} /></span>
              <div><h2>Tailor-made tour packages</h2><div className="hero-card-actions"><Link className="hero-card-primary" to="/packages">Explore tours <ArrowRight size={14} /></Link><Link className="hero-card-outline" to="/custom-trip">Build a custom trip</Link></div></div>
            </article>
            <article className="hero-floating-card">
              <span className="hero-card-icon"><CarFront size={20} /></span>
              <div><h2>Private car &amp; chauffeur</h2><div className="hero-card-actions"><Link className="hero-card-primary" to="/book-a-ride">Book a car <ArrowRight size={14} /></Link><Link className="hero-card-outline" to="/book-a-ride">Get fare quote</Link></div></div>
            </article>
          </div>
        </div>
      </section>

      <section className="quick-actions container reveal">
        <article className="quick-card"><span className="quick-icon"><Compass /></span><div><div className="section-kicker">MADE FOR YOUR JOURNEY</div><h2>Tailor-made tour packages</h2><p>Explore curated journeys or build a personal India itinerary.</p><div className="quick-links"><Link to="/packages">Explore tours <ArrowRight size={15} /></Link><Link to="/custom-trip">Build a custom trip <ArrowRight size={15} /></Link></div></div></article>
        <article className="quick-card"><span className="quick-icon"><MapPin /></span><div><div className="section-kicker">YOUR RIDE, YOUR WAY</div><h2>Private car &amp; chauffeur</h2><p>Airport pickups, outstation rides and local sightseeing.</p><div className="quick-links"><Link to="/book-a-ride">Book a car <ArrowRight size={15} /></Link><Link to="/book-a-ride">Get fare quote <ArrowRight size={15} /></Link></div></div></article>
      </section>

      <section className="section destination-section">
        <div className="container">
          <SectionTitle kicker="WHERE WOULD YOU LIKE TO GO?" title="Discover India" />
          <div className="destination-grid">
            {destinations.map((destination) => <Link className="destination-card reveal" to={destination.to} key={destination.title} style={{ backgroundImage: `linear-gradient(0deg, rgba(8,15,25,.75), transparent 80%), url("${destination.image}")` }}><span><strong>{destination.title}</strong><small>{destination.subtitle}</small></span><ArrowRight size={18} /></Link>)}
          </div>
        </div>
      </section>

      <div className="usp-marquee" aria-label="Our service highlights"><div className="marquee-track">{[...marqueeBenefits, ...marqueeBenefits].map((item, index) => <span key={`${item}-${index}`}><Sparkles size={13} />{item}</span>)}</div></div>

      <section className="section section-alt">
        <div className="container flagship-layout reveal">
          <div className="flagship-collage"><img src={photos[1]} alt="Taj Mahal in Agra" /><img src={photos[2]} alt="India Gate in New Delhi" /><img src={photos[0]} alt="Amber Fort in Jaipur" /><span className="flagship-badge">5D / 4N · one chauffeur<br />Delhi → Agra → Jaipur</span></div>
          <div className="flagship-copy"><div className="section-kicker">FLAGSHIP JOURNEY</div><h2>Golden Triangle: Delhi – Agra – Jaipur</h2><p>Explore three of India’s most iconic cities at your own pace, with one private chauffeur and a flexible day-wise itinerary.</p><div className="flagship-price">STARTING FROM <strong>{formatPrice(spotlight.priceINR)}</strong><small>per vehicle · 5D / 4N · ≈ 760 km</small></div><div className="quick-links"><Link className="btn btn-primary" to={`/packages/${spotlight.slug}`}>View full itinerary <ArrowRight size={15} /></Link><a className="btn btn-outline" href={buildWhatsAppUrl({ page: '/', item: spotlight.title, currency, language })} target="_blank" rel="noreferrer">Enquire on WhatsApp</a></div></div>
        </div>
      </section>
      <section className="stats-strip"><div className="container stats-grid">{[['6', 'States with curated tours'], ['27+', 'Cities & destinations'], ['9', 'Ready-made tour packages'], ['11', 'Website languages'], ['24/7', 'Chauffeur support']].map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div></section>

      <section className="section">
        <div className="container"><SectionTitle kicker="— DELHI IGI · JAIPUR · AGRA · VARANASI" title="Airport pickup & drop" action={<Link to="/book-a-ride" className="text-link">View all airport transfers <ArrowRight size={15} /></Link>} />
          <div className="airport-grid">{AIRPORT_TRANSFERS.map((item) => <article className="airport-card reveal" key={item.code}><span className="airport-plane"><Plane size={17} /></span><span className="iata-code">{item.code}</span><h3>{item.airport}</h3><p>{item.zones}</p><div className="airport-card-bottom"><strong>Starting sedan fare <b>{formatPrice(item.fareINR)}</b></strong><Link to="/book-a-ride" className="airport-book">Book pickup</Link></div></article>)}</div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container"><SectionTitle kicker="— INTERCITY TARIFF MATRIX" title="Popular outstation routes" action={<div className="segmented-control"><button className={tripType === 'One-way' ? 'selected' : ''} onClick={() => setTripType('One-way')}>One-way</button><button className={tripType === 'Round trip' ? 'selected' : ''} onClick={() => setTripType('Round trip')}>Round trip</button></div>} />
          <div className="table-wrap"><table className="fleet-table route-table"><thead><tr><th>Route</th><th>Distance</th><th>Approx. drive</th><th>{tripType} estimate</th><th /></tr></thead><tbody>{OUTSTATION_ROUTES.map((route, index) => {
            const fares = [3660,3096,3180,5040,4320,7020,10140,2460,4320,2460];
            const fare = fares[index] || route.fareINR;
            return <tr key={route.route}><td><strong>{route.route}</strong></td><td>{route.distance}</td><td>{route.duration}</td><td><strong>{formatPrice(Math.round(fare * (tripType === 'Round trip' ? 1.8 : 1)))}</strong></td><td><Link to="/book-a-ride" className="text-link">Get a quote <ArrowRight size={14} /></Link></td></tr>;
          })}</tbody></table></div><p className="tariff-footnote">Sedan fares incl. fuel &amp; chauffeur allowance. Tolls, parking &amp; state permits at actuals.</p>
        </div>
      </section>

      <section className="section">
        <div className="container"><SectionTitle kicker="— EXPERIENCES · SWIPE TO EXPLORE" title="Curated travel circuits" action={<div className="carousel-actions"><button onClick={() => scrollCircuits(-1)} aria-label="Previous circuits"><ChevronLeft /></button><button onClick={() => scrollCircuits(1)} aria-label="Next circuits"><ChevronRight /></button></div>} />
          <div className="circuit-track" ref={circuitsRef} onScroll={(event) => { const el = event.currentTarget; setCircuitProgress(el.scrollWidth > el.clientWidth ? el.scrollLeft / (el.scrollWidth - el.clientWidth) : 0); }}>{CIRCUITS.map((circuit, index) => <article className="circuit-card" key={circuit.title}><img src={photos[(index + 1) % photos.length]} alt={circuit.title} /><span className="circuit-number">{String(index + 1).padStart(2, '0')}</span><span className="duration-chip">{circuit.days}</span><div className="circuit-content"><h3>{circuit.title}</h3><p>{circuit.desc}</p><strong>From {formatPrice(circuit.priceINR)}</strong><Link to="/custom-trip" aria-label={`Plan ${circuit.title}`}><ArrowRight size={17} /></Link></div></article>)}</div>
          <div className="carousel-progress"><i style={{ transform: `scaleX(${Math.max(0.08, circuitProgress)})` }} /></div>
        </div>
      </section>

      <section className="section section-alt" id="tour-packages">
        <div className="container"><SectionTitle kicker="FIXED COMPANY PACKAGES" title="Tour packages" action={<div className="carousel-actions package-carousel-actions"><button onClick={() => scrollPackages(-1)} aria-label="Previous packages"><ChevronLeft /></button><button onClick={() => scrollPackages(1)} aria-label="Next packages"><ChevronRight /></button></div>} />
          <div className="package-tabs" role="tablist">{packageTabs.map((tab) => <button key={tab} role="tab" aria-selected={pkgTab === tab} className={pkgTab === tab ? 'active' : ''} onClick={() => setPkgTab(tab)}>{tab}</button>)}</div>
          <div className="package-grid" ref={packagesRef}><aside className="custom-promo"><span className="promo-icon"><Compass /></span><div className="section-kicker">MADE AROUND YOU</div><h3>Want a custom India itinerary?</h3><p>Choose your dates, destinations, pace and vehicle. We’ll shape a journey around you.</p><ul><li><Check size={15} /> Tailored destinations</li><li><Check size={15} /> Flexible travel pace</li><li><Check size={15} /> Clear private-car pricing</li></ul><Link to="/custom-trip" className="btn btn-accent">Build your custom trip <ArrowRight size={15} /></Link></aside>
            {visiblePackages.map((pkg, index) => <article className="package-card reveal" key={pkg.slug}><div className="package-image"><img src={photos[(index + 2) % photos.length]} alt={pkg.title} /><span className="package-category">{pkg.category}</span><span className="duration-chip">{pkg.duration.split(' / ')[0]}</span><button className={`wishlist-toggle ${savedTrips.includes(pkg.slug) ? 'is-saved' : ''}`} aria-label={savedTrips.includes(pkg.slug) ? `Remove ${pkg.title} from saved trips` : `Save ${pkg.title}`} onClick={() => toggleSavedTrip(pkg.slug)}><Heart size={18} fill={savedTrips.includes(pkg.slug) ? 'currentColor' : 'none'} /></button></div>
              <div className="package-body"><h3>{pkg.title}</h3><p className="package-route">{pkg.cities.join(' → ')}</p><div className="package-specs"><span><CheckCircle2 size={14} />{pkg.duration}</span><span><CheckCircle2 size={14} />{pkg.vehicle}</span><span><CheckCircle2 size={14} />{pkg.hotelInfo.startsWith('No hotel') ? 'Same-day return' : 'Hotel optional'}</span></div><div className="package-price"><span>Starting at <strong>{formatPrice(pkg.priceINR)}</strong></span><small>Indicative per-group / vehicle fare</small></div><div className="package-actions"><Link to={`/packages/${pkg.slug}`} className="btn btn-primary">View details</Link><Link to="/book-a-ride" className="btn btn-accent">Book now</Link><Link to="/custom-trip" className="btn btn-quiet">Customize trip</Link><a className="btn btn-quiet" href={buildWhatsAppUrl({ page: `/packages/${pkg.slug}`, item: pkg.title, currency, language })} target="_blank" rel="noreferrer">Get a quote</a></div><button className="itinerary-toggle" aria-expanded={expandedPackage === pkg.slug} onClick={() => setExpandedPackage(expandedPackage === pkg.slug ? null : pkg.slug)}>{expandedPackage === pkg.slug ? 'Hide itinerary' : 'View full itinerary'}<ChevronDown size={16} /></button>
                {expandedPackage === pkg.slug && <div className="itinerary-detail"><ol>{pkg.itinerary.map((day, dayIndex) => <li key={`${pkg.slug}-${dayIndex}`}>{day}</li>)}</ol><div className="inclusion-columns"><div><strong>Included</strong>{pkg.inclusions.map((item) => <span key={item}>✓ {item}</span>)}</div><div><strong>Not included</strong>{pkg.exclusions.map((item) => <span key={item}>× {item}</span>)}</div></div></div>}</div>
            </article>)}
          </div>
        </div>
      </section>

      <section className="section city-section"><div className="container"><SectionTitle kicker="— POPULAR CITIES" title="Explore top cities" action={<Link to="/explore" className="text-link">Explore all India <ArrowRight size={15} /></Link>} /></div><div className="city-marquee"><div className="city-track">{[...cityCards, ...cityCards].map((city, index) => <Link key={`${city.name}-${index}`} to={city.to} className="city-tile" style={{ backgroundImage: `linear-gradient(0deg, rgba(8,15,25,.75), transparent 78%), url("${city.image}")` }}><span className="city-tile-label"><strong>{city.name}</strong><small>{city.subtitle}</small></span><span className="city-arrow"><ArrowRight size={18} /></span></Link>)}</div></div></section>

      <section className="section section-alt mood-section"><div className="container"><SectionTitle kicker="— INSPIRED BY HOW YOU FEEL" title="Travel by mood" action={<Link to="/travel-by-mood" className="text-link">See all travel styles <ArrowRight size={15} /></Link>} /></div><div className="mood-marquee"><div className="mood-track">{[...MOODS, ...MOODS].map((mood, index) => <Link key={`${mood}-${index}`} to="/travel-by-mood" className="mood-card"><img src={photos[(index + 3) % photos.length]} alt="" /><span>{mood}<ArrowRight size={14} /></span></Link>)}</div></div></section>

      <section className="section"><div className="container"><SectionTitle kicker="OUR VERIFIED FLEET" title="Compare our fleet" action={<Link to="/fleet" className="text-link">View full fleet <ArrowRight size={15} /></Link>} />
        <div className="fleet-grid">{INITIAL_FLEET.map((vehicle, index) => <article className="fleet-card reveal" key={vehicle.id}><div className="fleet-photo"><img src={vehiclePhotos[index % vehiclePhotos.length]} alt={`${vehicle.name} representative vehicle`} loading="lazy" /><span className="availability">{vehicle.status}</span><span className="representative-tag">Representative image</span></div><h3>{vehicle.name}</h3><p>{vehicle.idealFor}</p><div className="fleet-specs"><span>{vehicle.passengers}</span><span>{vehicle.luggage}</span><span>{vehicle.ac}</span></div><div className="fleet-prices"><span>{formatPrice(vehicle.ratePerKmINR)}<small> / km</small></span><span>{formatPrice(vehicle.perDayMinINR)}<small> / day</small></span></div><Link to="/book-a-ride" className="btn btn-primary">Book a car <ArrowRight size={15} /></Link></article>)}</div>
        <div className="fleet-guide"><div><div className="section-kicker">A QUICK GUIDE</div><h3>Which car should I pick?</h3></div><div className="guide-mapping"><span><strong>Small family / couple</strong> → Sedan</span><span><strong>Family trip</strong> → Ertiga / Innova</span><span><strong>Larger family / group</strong> → Innova Crysta</span><span><strong>Large group</strong> → Urbania / minibus / coach — coming soon</span></div></div>
        <div className="coming-soon"><strong>Coming to our fleet</strong>{['Tempo Traveller', 'Force Urbania', 'Cruiser & larger vans', 'Minibus', 'Luxury coach', 'Large travel bus', 'Luxury / premium cars'].map((item) => <span key={item}>{item}</span>)}</div>
      </div></section>

      <section className="tariff-section"><div className="container"><SectionTitle kicker="— NO HIDDEN FEES" title="Transparent tariff rules" /><div className="tariff-grid">{[['Fuel', 'Fuel charges are shown clearly in your final quote.'], ['Chauffeur allowance (bata)', 'Daily driver bata is itemized before you confirm.'], ['Toll taxes', 'Actual toll charges are shared transparently.'], ['State border permits', 'Applicable state permits are disclosed in advance.'], ['Parking', 'Parking charges depend on your stops and destination.'], ['Minimum km / day', 'Outstation plans use a 250 km per day minimum.']].map(([title, copy]) => <article key={title}><span><ShieldCheck /></span><h3>{title}</h3><p>{copy}</p></article>)}</div></div></section>

      <section className="section section-alt"><div className="container"><SectionTitle kicker="— SIMPLE & HONEST" title="How booking works" /><div className="booking-steps">{[['01', 'Share your plan', 'Tell us your dates, route and group size.'], ['02', 'Get a clear quote', 'Review the vehicle, inclusions and fare details.'], ['03', 'Confirm your booking', 'Our team confirms availability and pickup details.'], ['04', 'Meet your chauffeur', 'Enjoy the journey with support along the way.']].map(([number, title, copy]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div><div className="trust-grid">{[['Owner-driven service', 'Direct communication with our Jaipur-based team.'], ['Transparent tariffs', 'Clear estimates and itemized trip details.'], ['Private vehicles only', 'Your own car and chauffeur for your group.'], ['Direct contact', 'Real people to help plan and confirm your trip.']].map(([title, copy]) => <article key={title}><ShieldCheck size={21} /><strong>{title}</strong><span>{copy}</span></article>)}</div></div></section>

      <section className="section"><div className="container"><SectionTitle kicker="— GENUINE GUEST REVIEWS" title="What our guests say" action={<button className="btn btn-primary" onClick={() => setReviewModal(true)}>Write a review <Plus size={16} /></button>} />
        {reviews.length ? <div className="review-panel"><button className="review-arrow" aria-label="Previous review" onClick={() => setReviewIndex((index) => (index - 1 + reviews.length) % reviews.length)}><ChevronLeft /></button><article><div className="review-stars">{Array.from({ length: reviews[reviewIndex].rating }, (_, index) => <Star key={index} size={16} fill="currentColor" />)}</div><blockquote>“{reviews[reviewIndex].message}”</blockquote><strong>{reviews[reviewIndex].name}</strong><span>{[reviews[reviewIndex].location, reviews[reviewIndex].trip].filter(Boolean).join(' · ')}</span></article><button className="review-arrow" aria-label="Next review" onClick={() => setReviewIndex((index) => (index + 1) % reviews.length)}><ChevronRight /></button></div> : <div className="review-empty"><Star size={26} /><h3>Be the first to share your journey</h3></div>}
      </div></section>

      <section className="section section-alt"><div className="container"><SectionTitle kicker="— HELP" title="Frequently asked questions" /><div className="faq-grid">{FAQS.slice(0, 8).map((item, index) => <article className="faq-item" key={item.q}><button className="faq-trigger" aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? -1 : index)}><span>{item.q}</span>{openFaq === index ? <Minus size={17} /> : <Plus size={17} />}</button><div className={`faq-body-wrap ${openFaq === index ? 'faq-open' : ''}`}><div className="faq-body">{item.a}</div></div></article>)}</div></div></section>

      {reviewModal && <div className="modal-backdrop" role="presentation" onClick={() => setReviewModal(false)}><section className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close review form" onClick={() => setReviewModal(false)}><X /></button><div className="section-kicker">YOUR EXPERIENCE MATTERS</div><h2 id="review-title">Write a review</h2><p>Share an honest note about a trip or service.</p><form onSubmit={postReview}><label className="label">Your rating*</label><div className="rating-picker">{Array.from({ length: 5 }, (_, index) => <button key={index} type="button" aria-label={`Rate ${index + 1} out of 5`} aria-pressed={reviewRating > index} onClick={() => setReviewRating(index + 1)}><Star fill={reviewRating > index ? 'currentColor' : 'none'} /></button>)}</div><input className="input" name="name" placeholder="Full name*" required maxLength={80} /><input className="input" name="location" placeholder="City / country" maxLength={100} /><select className="select" name="trip" defaultValue="" required><option value="" disabled>Trip taken*</option>{reviewTrips.map((trip) => <option key={trip}>{trip}</option>)}</select><textarea className="textarea" name="review" placeholder="Your review*" required minLength={10} maxLength={1200} rows="4" /><button className="btn btn-primary" type="submit" disabled={!reviewRating}>Post review <ArrowRight size={15} /></button></form></section></div>}
    </div>
  );
}
