import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CarFront, Clock, Compass, Hotel, MapPin } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

const GOLDEN_TRIANGLE_STOPS = [
  {
    id: 'delhi',
    step: '01',
    city: 'Delhi',
    role: 'Arrival & Imperial Heritage',
    days: 'Day 1 – 2',
    driveInfo: 'Starting Point · Hotel Pickup',
    summary: 'Explore Mughal walled-city lanes in Old Delhi alongside wide imperial boulevards and UNESCO monuments in New & South Delhi.',
    highlights: ['India Gate', 'Red Fort', 'Humayun’s Tomb', 'Qutub Minar'],
    image: '/images/home/udxjcriflkl0xxxpvusx.webp',
    alt: 'India Gate in New Delhi — Stop 1 of the Golden Triangle',
    secondaryImages: [
      { src: '/images/cities/xqibsk7bizmgmszjliqn.webp', caption: 'Red Fort, Old Delhi' },
      { src: '/images/cities/uebrnu0idgwx9jfyjphq.webp', caption: 'Qutub Minar, South Delhi' }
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
    image: '/images/home/kex3kcdk0qyf5p9xh8ez.webp',
    alt: 'Taj Mahal in Agra — Stop 2 of the Golden Triangle',
    secondaryImages: [
      { src: '/images/cities/mathura-prem-mandir.webp', caption: 'Braj En-route Heritage' },
      { src: '/images/home/kex3kcdk0qyf5p9xh8ez.webp', caption: 'Taj Mahal Reflection Grounds' }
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
    image: '/images/home/hdd8b9bsyrsefrzqkgan.webp',
    alt: 'Hawa Mahal in Jaipur — Stop 3 of the Golden Triangle',
    secondaryImages: [
      { src: '/images/home/po71el3cayjwxmtjszgb.webp', caption: 'Amber Fort, Jaipur' },
      { src: '/images/home/hdd8b9bsyrsefrzqkgan.webp', caption: 'Hawa Mahal Old City' }
    ]
  }
];

export default function GoldenTriangleShowcase({
  pkg,
  mode = 'home',
  onBookOnline,
  bookingBusy = false,
  bookingStatus = ''
}) {
  const { formatPrice, currency } = useCurrency();
  const { language, t } = useLanguage();
  const [activeStopId, setActiveStopId] = useState('delhi');

  const activeStop = GOLDEN_TRIANGLE_STOPS.find((stop) => stop.id === activeStopId) || GOLDEN_TRIANGLE_STOPS[0];
  const isPage = mode === 'page';
  const priceINR = pkg?.priceINR ?? 18500;
  const durationLabel = pkg?.duration || '5 Days / 4 Nights';
  const whatsappHref = buildWhatsAppUrl({
    page: isPage ? `/packages/${pkg?.slug || 'golden-triangle-classic'}` : '/',
    item: pkg?.title || 'Golden Triangle Classic (Delhi – Agra – Jaipur)',
    currency,
    language
  });

  return (
    <div className={`gt-showcase ${isPage ? 'gt-showcase-page' : ''}`}>
      <div className="gt-visual-col">
        <div className="gt-route-tabs" role="tablist" aria-label="Golden Triangle stops">
          {GOLDEN_TRIANGLE_STOPS.map((stop, idx) => (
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
              {idx < GOLDEN_TRIANGLE_STOPS.length - 1 && (
                <ArrowRight size={13} className="gt-tab-arrow" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>

        <div className="gt-stage-frame">
          <img src={activeStop.image} alt={activeStop.alt} />
          <div className="gt-stage-overlay">
            <div className="gt-stage-badges">
              <span className="gt-stage-pill">{activeStop.step} · {activeStop.city}</span>
              <span className="gt-stage-drive"><CarFront size={13} /> {activeStop.driveInfo}</span>
            </div>
            <h3>{activeStop.city} — {activeStop.role}</h3>
            <p>{activeStop.summary}</p>
            <div className="gt-stage-landmarks">
              {activeStop.highlights.map((place) => (
                <span key={place}><MapPin size={11} /> {place}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="gt-thumbs-row" aria-label="All three Golden Triangle cities">
          {GOLDEN_TRIANGLE_STOPS.map((stop) => (
            <button
              key={stop.id}
              type="button"
              className={`gt-thumb-card ${activeStop.id === stop.id ? 'is-active' : ''}`}
              onClick={() => setActiveStopId(stop.id)}
            >
              <img src={stop.image} alt={stop.city} loading="lazy" />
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
                <img src={item.src} alt={item.caption} loading="lazy" />
                <figcaption>{item.caption}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      <div className="gt-copy-col">
        <div className="section-kicker">{t('flagship.kicker')}</div>
        {isPage ? (
          <h1>{pkg?.title || t('flagship.title')}</h1>
        ) : (
          <h2>{t('flagship.title')}</h2>
        )}
        <p className="gt-lead">{t('flagship.desc')}</p>

        <div className="gt-route-journey">
          <div className="gt-journey-step">
            <strong>Delhi (1N–2N)</strong>
            <span>India Gate, Red Fort, Qutub Minar &amp; Humayun’s Tomb</span>
          </div>
          <div className="gt-journey-step">
            <strong>Agra (1N)</strong>
            <span>Taj Mahal sunrise tour, Agra Fort &amp; Mehtab Bagh</span>
          </div>
          <div className="gt-journey-step">
            <strong>Jaipur (2N)</strong>
            <span>Fatehpur Sikri en route, Amber Fort, Hawa Mahal &amp; City Palace</span>
          </div>
        </div>

        <div className="gt-meta-strip">
          <span><Clock size={14} /> {durationLabel}</span>
          <span><CarFront size={14} /> Private AC Chauffeur (~760 km)</span>
          <span><Hotel size={14} /> {pkg?.hotelInfo || 'Car-only or 3★ / 4★ / 5★ Stays'}</span>
          <span><Compass size={14} /> English-speaking driver support</span>
        </div>

        <div className="flagship-price">
          <span>{t('flagship.startingFrom')}</span>
          <strong>{formatPrice(priceINR)}</strong>
          <small>{t('flagship.meta')}</small>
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
              <Link
                className="btn btn-outline"
                to="/custom-trip?state=Rajasthan&cities=Delhi%2C%20Agra%2C%20Jaipur&days=5&nights=4&accommodation=Standard%20Stay&vehicle=Toyota%20Innova%20Crysta"
              >
                Customize Golden Triangle <ArrowRight size={15} />
              </Link>
              <Link
                className="btn btn-accent"
                to="/book-a-ride?state=rajasthan&tripCategory=Jaipur&pickup=New%20Delhi&destination=Jaipur"
              >
                {t('fleetSection.bookCar')}
              </Link>
            </>
          ) : (
            <Link className="btn btn-primary" to="/packages/golden-triangle-classic">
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
