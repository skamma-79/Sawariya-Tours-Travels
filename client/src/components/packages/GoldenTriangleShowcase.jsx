import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CarFront, Clock, Compass, Hotel, MapPin } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import PriceWithUsd from '../common/PriceWithUsd';

const GOLDEN_TRIANGLE_CONFIG = {
  slug: 'golden-triangle-classic',
  tablistLabel: 'Golden Triangle stops',
  thumbsLabel: 'All three Golden Triangle cities',
  defaultStopId: 'delhi',
  fallbackPriceINR: 26000,
  fallbackDuration: '5 Days / 4 Nights',
  fallbackHotelInfo: 'Car-only or 3★ / 4★ / 5★ Stays',
  kickerKey: 'flagship.kicker',
  fallbackKicker: 'FLAGSHIP JOURNEY',
  titleKey: 'flagship.title',
  fallbackTitle: 'Golden Triangle: Delhi – Agra – Jaipur',
  leadKey: 'flagship.desc',
  fallbackLead: 'Explore three of India’s most iconic cities at your own pace, with one private chauffeur and a flexible day-wise itinerary.',
  metaKey: 'flagship.meta',
  fallbackMeta: 'per vehicle · 5D / 4N · ≈ 760 km',
  driveBadge: 'Private AC Chauffeur (~760 km)',
  supportBadge: 'English-speaking driver support',
  detailsUrl: '/packages/golden-triangle-classic',
  customizeLabel: 'Customize Golden Triangle',
  customizeUrl: '/custom-trip?state=Rajasthan&cities=Delhi%2C%20Agra%2C%20Jaipur&days=5&nights=4&accommodation=Standard%20Stay&vehicle=Toyota%20Innova%20Crysta',
  bookUrl: '/book-a-ride?state=rajasthan&tripCategory=Jaipur&pickup=New%20Delhi&destination=Jaipur',
  journeySteps: [
    {
      title: 'Delhi (1N–2N)',
      desc: 'India Gate, Red Fort, Qutub Minar & Humayun’s Tomb'
    },
    {
      title: 'Agra (1N)',
      desc: 'Taj Mahal sunrise tour, Agra Fort & Mehtab Bagh'
    },
    {
      title: 'Jaipur (2N)',
      desc: 'Fatehpur Sikri en route, Amber Fort, Hawa Mahal & City Palace'
    }
  ],
  stops: [
    {
      id: 'delhi',
      step: '01',
      city: 'Delhi',
      role: 'Arrival & Imperial Heritage',
      days: 'Day 1 – 2',
      driveInfo: 'Starting Point · Hotel Pickup',
      summary: 'Explore Mughal walled-city lanes in Old Delhi alongside wide imperial boulevards and UNESCO monuments in New & South Delhi.',
      highlights: ['India Gate', 'Red Fort', 'Humayun’s Tomb', 'Qutub Minar'],
      image: '/images/home/new-delhi-india-gate.webp',
      alt: 'India Gate in New Delhi — Stop 1 of the Golden Triangle',
      secondaryImages: [
        { src: '/images/cities/red-fort-old-delhi.webp', caption: 'Red Fort, Old Delhi' },
        { src: '/images/cities/qutub-minar-south-delhi.webp', caption: 'Qutub Minar, South Delhi' }
      ]
    },
    {
      id: 'agra',
      step: '02',
      city: 'Agra',
      role: 'Taj Mahal & Mughal Grandeur',
      days: 'Day 2 – 3',
      driveInfo: '~230 km · 3.5 hrs via Yamuna Expressway',
      summary: 'Witness the ivory marble Taj Mahal at sunrise, explore red-sandstone Agra Fort, and enjoy sunset views across the Yamuna River.',
      highlights: ['Taj Mahal Sunrise', 'Agra Fort', 'Mehtab Bagh', 'Marble Craft Quarter'],
      image: '/images/home/agra-taj-mahal.webp',
      alt: 'Taj Mahal in Agra — Stop 2 of the Golden Triangle',
      secondaryImages: [
        { src: '/images/cities/mathura-prem-mandir.webp', caption: 'Braj En-route Heritage' },
        { src: '/images/home/agra-taj-mahal.webp', caption: 'Taj Mahal Reflection Grounds' }
      ]
    },
    {
      id: 'jaipur',
      step: '03',
      city: 'Jaipur',
      role: 'Pink City Forts & Palaces',
      days: 'Day 3 – 5',
      driveInfo: '~240 km · 4.5 hrs via Fatehpur Sikri',
      summary: 'Ascend hilltop Amber Fort, admire the honeycomb facade of Hawa Mahal, tour royal City Palace courtyards, and browse colourful bazaars.',
      highlights: ['Amber Fort', 'Hawa Mahal', 'City Palace', 'Jal Mahal'],
      image: '/images/home/jaipur-hawa-mahal.webp',
      alt: 'Hawa Mahal in Jaipur — Stop 3 of the Golden Triangle',
      secondaryImages: [
        { src: '/images/home/jaipur-amber-fort.webp', caption: 'Amber Fort, Jaipur' },
        { src: '/images/home/jaipur-hawa-mahal.webp', caption: 'Hawa Mahal Old City' }
      ]
    }
  ]
};

const VRINDAVAN_AGRA_CONFIG = {
  slug: 'delhi-vrindavan-mathura-agra-2d1n',
  tablistLabel: 'Delhi Vrindavan Mathura Agra stops',
  thumbsLabel: 'All stops on the 2D/1N Braj & Taj circuit',
  defaultStopId: 'delhi-pickup',
  fallbackPriceINR: 17000,
  fallbackDuration: '2 Days / 1 Night',
  fallbackHotelInfo: '1-Night Agra hotel stay optional or car-only',
  fallbackKicker: 'BRAJ & TAJ EXPRESS CIRCUIT · 2D / 1N',
  fallbackTitle: 'Delhi – Vrindavan – Mathura – Agra 2D/1N Tour',
  fallbackLead: 'Pickup at 7:00–8:00 AM from Delhi, spend 8–9 hours visiting Mathura & Vrindavan temples, arrive in Agra by 8–9 PM for 1-night stay, tour Taj Mahal & Agra Fort on Day 2, and drop back in Delhi by 9–10 PM.',
  fallbackMeta: 'per vehicle · 2D / 1N · Return Delhi Drop',
  driveBadge: '7–8 AM Pickup → 9–10 PM Return Drop',
  supportBadge: 'Mathura 8–9 hrs Darshan + 1N Agra Stay',
  detailsUrl: '/packages/delhi-vrindavan-mathura-agra-2d1n',
  customizeLabel: 'Customize 2D/1N Tour',
  customizeUrl: '/custom-trip?pickupState=Delhi+%2F+NCR&pickup=New+Delhi&state=Uttar+Pradesh&cities=Vrindavan%2C%20Mathura%2C%20Agra&days=2&nights=1&accommodation=Standard%20Stay&vehicle=Toyota%20Innova%20Crysta',
  bookUrl: '/book-a-ride?route=delhi-to-agra&state=uttar-pradesh&tripCategory=Agra&pickup=Delhi&destination=Agra&tripType=Round%20trip',
  journeySteps: [
    {
      title: 'Delhi Pickup (7–8 AM)',
      desc: 'Pickup from your chosen Delhi location; arrive Mathura–Vrindavan by ~10:00 AM'
    },
    {
      title: 'Vrindavan & Mathura (8–9 Hrs)',
      desc: 'Janmabhoomi, Banke Bihari, Prem Mandir, Char Dham, then 8–9 PM drive to Agra'
    },
    {
      title: 'Agra (1N Stay) → Delhi Drop',
      desc: 'Morning Taj Mahal & Agra Fort; depart 5–6 PM for 9–10 PM final Delhi drop'
    }
  ],
  stops: [
    {
      id: 'delhi-pickup',
      step: '01',
      city: 'Delhi Pickup',
      role: 'Morning Start & Final Return Drop',
      days: 'Day 1 (7–8 AM) → Day 2 Night',
      driveInfo: 'Custom Delhi Pickup · ~2.5 hrs to Vrindavan',
      summary: 'Your private AC chauffeur picks you up from your home, hotel, or airport in Delhi around 7:00–8:00 AM for a smooth morning drive into Braj Bhumi, arriving by ~10:00 AM — with final return drop around 9:00–10:00 PM on Day 2.',
      highlights: ['7:00–8:00 AM Pickup', 'Yamuna / NH-19 Drive', '10:00 AM Mathura Arrival', '9:00–10:00 PM Final Drop'],
      image: '/images/home/new-delhi-india-gate.webp',
      alt: 'New Delhi pickup starting point for Vrindavan, Mathura & Agra tour',
      secondaryImages: [
        { src: '/images/cities/red-fort-old-delhi.webp', caption: 'Delhi Departure Point' },
        { src: '/images/cities/qutub-minar-south-delhi.webp', caption: 'Private AC Chauffeur Pickup' }
      ]
    },
    {
      id: 'vrindavan-mathura',
      step: '02',
      city: 'Vrindavan & Mathura',
      role: '8–9 Hours Sacred Temple Darshan',
      days: 'Day 1 (10:00 AM – 8:00 PM)',
      driveInfo: 'Full Day Braj Circuit · 8–9 PM (~1 hr) to Agra',
      summary: 'Dedicated 8–9 hours exploring Shri Krishna Janmabhoomi, Banke Bihari Temple, illuminated Prem Mandir, Char Dham, ISKCON & Dwarkadhish Temple, before a short 1-hour evening drive (8:00–9:00 PM) to Agra for your night stay.',
      highlights: ['Krishna Janmabhoomi', 'Prem Mandir', 'Banke Bihari', 'Char Dham & ISKCON'],
      image: '/images/cities/mathura-prem-mandir.webp',
      alt: 'Prem Mandir in Vrindavan & Mathura — Stop 2 of 2D/1N Spiritual & Taj Tour',
      secondaryImages: [
        { src: '/images/cities/mathura-prem-mandir.webp', caption: 'Prem Mandir Evening Lights' },
        { src: '/images/home/agra-taj-mahal.webp', caption: 'Evening 1-hr Drive to Agra' }
      ]
    },
    {
      id: 'agra-taj-drop',
      step: '03',
      city: 'Agra (1N Stay & Taj)',
      role: 'Overnight Rest, Taj Mahal & Delhi Drop',
      days: 'Day 1 Night → Day 2 (5–6 PM Depart)',
      driveInfo: '1-Night Stay · Morning Taj & Fort → Return Delhi',
      summary: 'Check in at Agra for a peaceful 1-night stay. Wake up fresh for the Taj Mahal, Agra Fort, and 1–2 nearby heritage spots (Itimad-ud-Daulah / Mehtab Bagh), depart Agra around 5:00–6:00 PM, and reach your Delhi drop point by 9:00–10:00 PM.',
      highlights: ['1-Night Agra Stay', 'Taj Mahal Morning', 'Agra Fort', '5–6 PM Return → Delhi'],
      image: '/images/home/agra-taj-mahal.webp',
      alt: 'Taj Mahal & Agra Fort — Day 2 of 2D/1N Tour before evening Delhi drop',
      secondaryImages: [
        { src: '/images/cities/agra-fort.webp', caption: 'Agra Fort Red Sandstone Citadel' },
        { src: '/images/cities/fatehpur-sikri.webp', caption: 'Mughal Heritage Highlights' }
      ]
    }
  ]
};

const SHOWCASE_CONFIGS = {
  'golden-triangle-classic': GOLDEN_TRIANGLE_CONFIG,
  'delhi-vrindavan-mathura-agra-2d1n': VRINDAVAN_AGRA_CONFIG
};

export default function GoldenTriangleShowcase({
  pkg,
  variantSlug,
  mode = 'home',
  onBookOnline,
  bookingBusy = false,
  bookingStatus = ''
}) {
  const { currency } = useCurrency();
  const { language, t } = useLanguage();

  const resolvedSlug = variantSlug || pkg?.slug || 'golden-triangle-classic';
  const cfg = SHOWCASE_CONFIGS[resolvedSlug] || GOLDEN_TRIANGLE_CONFIG;
  const [activeStopId, setActiveStopId] = useState(cfg.defaultStopId);

  useEffect(() => {
    setActiveStopId(cfg.defaultStopId);
  }, [cfg.defaultStopId]);

  const activeStop = cfg.stops.find((stop) => stop.id === activeStopId) || cfg.stops[0];
  const isPage = mode === 'page';
  const priceINR = pkg?.priceINR ?? cfg.fallbackPriceINR;
  const durationLabel = pkg?.duration || cfg.fallbackDuration;
  const whatsappHref = buildWhatsAppUrl({
    page: isPage ? `/packages/${pkg?.slug || cfg.slug}` : '/',
    item: pkg?.title || cfg.fallbackTitle,
    currency,
    language
  });

  const kickerText = cfg.kickerKey ? t(cfg.kickerKey, cfg.fallbackKicker) : cfg.fallbackKicker;
  const isGoldenTrianglePageEn = isPage && resolvedSlug === 'golden-triangle-classic' && language === 'en';
  const isVrindavanAgraPageEn = isPage && resolvedSlug === 'delhi-vrindavan-mathura-agra-2d1n' && language === 'en';
  const titleText = isGoldenTrianglePageEn
    ? 'Golden Triangle Tour — 5 Days Delhi Agra Jaipur by Car'
    : isVrindavanAgraPageEn
      ? 'Delhi Mathura Vrindavan Agra 2 Days Tour'
      : (pkg?.title || (cfg.titleKey ? t(cfg.titleKey, cfg.fallbackTitle) : cfg.fallbackTitle));
  const leadText = isGoldenTrianglePageEn
    ? 'Experience our 5-day Golden Triangle tour by car covering the Delhi Agra Jaipur tour route from ₹26,000 (under ₹30,000). Enjoy sunrise Taj Mahal, Agra Fort, Fatehpur Sikri & Amber Fort with one private AC vehicle, vetted chauffeur & optional 3★–5★ hotel upgrades.'
    : isVrindavanAgraPageEn
      ? 'Travel comfortably on our 2 Days / 1 Night Delhi Mathura Vrindavan Agra tour by AC Innova at ₹17,000. Enjoy 8–9 hrs temple darshan in Mathura & Vrindavan, overnight Agra halt (optional 3★–5★ stay), and Taj Mahal & Agra Fort sightseeing with evening Delhi drop.'
      : (cfg.leadKey ? t(cfg.leadKey, cfg.fallbackLead) : cfg.fallbackLead);
  const metaText = cfg.metaKey ? t(cfg.metaKey, cfg.fallbackMeta) : cfg.fallbackMeta;

  return (
    <div className={`gt-showcase ${isPage ? 'gt-showcase-page' : ''}`}>
      <div className="gt-visual-col">
        <div className="gt-route-tabs" role="tablist" aria-label={cfg.tablistLabel}>
          {cfg.stops.map((stop, idx) => (
            <button
              key={stop.id}
              type="button"
              role="tab"
              aria-selected={activeStop.id === stop.id}
              className={`gt-route-tab ${activeStop.id === stop.id ? 'is-active' : ''}`}
              onClick={() => setActiveStopId(stop.id)}
            >
              <span className="gt-tab-step">{stop.step}</span>
              <span className="gt-tab-label">
                <strong>{stop.city}</strong>
                <small>{stop.days}</small>
              </span>
              {idx < cfg.stops.length - 1 && (
                <ArrowRight size={13} className="gt-tab-arrow" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>

        <div className="gt-stage-frame">
          <img
            src={activeStop.image}
            alt={activeStop.alt}
            width={960}
            height={540}
            fetchpriority={isPage ? 'high' : undefined}
            loading={isPage ? 'eager' : 'lazy'}
            decoding="async"
          />
          <div className="gt-stage-overlay">
            <div className="gt-stage-badges">
              <span className="gt-stage-pill">{activeStop.step} · {activeStop.city}</span>
              <span className="gt-stage-drive"><CarFront size={13} /> {activeStop.driveInfo}</span>
            </div>
            <div className="gt-stage-title">{activeStop.city} — {activeStop.role}</div>
            <p>{activeStop.summary}</p>
            <div className="gt-stage-landmarks">
              {activeStop.highlights.map((place) => (
                <span key={place}><MapPin size={11} /> {place}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="gt-thumbs-row" aria-label={cfg.thumbsLabel}>
          {cfg.stops.map((stop) => (
            <button
              key={stop.id}
              type="button"
              className={`gt-thumb-card ${activeStop.id === stop.id ? 'is-active' : ''}`}
              onClick={() => setActiveStopId(stop.id)}
            >
              <img src={stop.image} alt={`${stop.city} stop on tour`} width={240} height={135} loading="lazy" decoding="async" />
              <div className="gt-thumb-caption">
                <span>{stop.step} · {stop.days}</span>
                <strong>{stop.city}</strong>
              </div>
            </button>
          ))}
        </div>

        {isPage && (
          <div className="gt-extra-gallery">
            {activeStop.secondaryImages.map((item) => (
              <figure className="gt-extra-photo" key={item.caption}>
                <img src={item.src} alt={item.caption} width={480} height={270} loading="lazy" decoding="async" />
                <figcaption>{item.caption}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      <div className="gt-copy-col">
        <div className="section-kicker">{kickerText}</div>
        {isPage ? <h1>{titleText}</h1> : <h2>{titleText}</h2>}
        <p className="gt-lead">{leadText}</p>

        <div className="gt-route-journey">
          {cfg.journeySteps.map((stepItem) => (
            <div className="gt-journey-step" key={stepItem.title}>
              <strong>{stepItem.title}</strong>
              <span>{stepItem.desc}</span>
            </div>
          ))}
        </div>

        <div className="gt-meta-strip">
          <span><Clock size={14} /> {durationLabel}</span>
          <span><CarFront size={14} /> {cfg.driveBadge}</span>
          <span><Hotel size={14} /> {pkg?.hotelInfo || cfg.fallbackHotelInfo}</span>
          <span><Compass size={14} /> {cfg.supportBadge}</span>
        </div>

        <div className="flagship-price">
          <span>{t('flagship.startingFrom')}</span>
          <PriceWithUsd amount={priceINR} />
          <small>{metaText}</small>
        </div>

        <div className="quick-links">
          {isPage ? (
            <>
              {onBookOnline && (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={bookingBusy}
                  onClick={onBookOnline}
                >
                  {bookingBusy ? 'Creating Booking…' : 'Book Online'}
                </button>
              )}
              <Link className="btn btn-outline" to={cfg.customizeUrl}>
                {cfg.customizeLabel} <ArrowRight size={15} />
              </Link>
              <Link className="btn btn-accent" to={cfg.bookUrl}>
                {t('fleetSection.bookCar')}
              </Link>
            </>
          ) : (
            <Link className="btn btn-primary" to={cfg.detailsUrl}>
              {t('flagship.viewItinerary')} <ArrowRight size={15} />
            </Link>
          )}
          <a className="btn btn-outline" href={whatsappHref} target="_blank" rel="noreferrer">
            {t('flagship.enquireWhatsapp')}
          </a>
        </div>
        {bookingStatus && (
          <p style={{ marginTop: 10, fontWeight: 600 }}>
            {bookingStatus} <Link to="/my-bookings" style={{ textDecoration: 'underline' }}>Go to My Bookings</Link>
          </p>
        )}
      </div>
    </div>
  );
}
