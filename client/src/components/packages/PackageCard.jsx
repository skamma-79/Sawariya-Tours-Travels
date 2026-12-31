import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { useCatalog } from '../../context/CatalogContext';
import { buildCustomTripUrl } from '../../utils/customTrip';
import { resolvePackageCitySlides } from '../../utils/cityImages';
import PriceWithUsd from '../common/PriceWithUsd';

const parseDuration = (duration = '') => {
  const daysMatch = duration.match(/(\d+)\s*Day/i);
  const nightsMatch = duration.match(/(\d+)\s*Night/i);
  return {
    days: daysMatch ? Number(daysMatch[1]) : 4,
    nights: nightsMatch ? Number(nightsMatch[1]) : 0
  };
};

export default function PackageCard({ pkg }) {
  const { formatPrice, formatUsd, currency } = useCurrency();
  const { language } = useLanguage();
  const { stateDisplayNames, allCities } = useCatalog();
  const { days, nights } = parseDuration(pkg.duration);
  const customUrl = buildCustomTripUrl({
    state: stateDisplayNames[pkg.state] || pkg.state,
    cities: (pkg.cities || []).join(', '),
    days,
    nights,
    accommodation: pkg.hotelInfo?.startsWith('No hotel') ? 'No hotel required' : 'Standard Stay'
  });

  const slides = useMemo(
    () => resolvePackageCitySlides(pkg, allCities),
    [pkg, allCities]
  );
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    setSlideIndex(0);
  }, [pkg.slug, slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const activeIndex = slides.length ? slideIndex % slides.length : 0;
  const activeSlide = slides[activeIndex] || null;

  const hasTiers = Array.isArray(pkg.tiers) && pkg.tiers.length > 0;
  const compactVehicle = hasTiers
    ? 'Std: Dzire / Etios · Sup: Ertiga · Lux: Crysta / Hycross'
    : pkg.vehicle;
  const compactStay = hasTiers
    ? '3★ / 4★ / 5★ options (open details)'
    : pkg.hotelInfo;
  const compactPriceNote = hasTiers
    ? 'Standard · Superior · Luxury packages — click View Details'
    : pkg.priceBasis;
  const waivedBataINR = Math.max(1, Number(pkg.days || days || 1)) * 300;

  return (
    <article className="card pkg-catalog-card">
      {slides.length > 0 && (
        <Link
          to={`/packages/${pkg.slug}`}
          className="pkg-catalog-media"
          aria-label={`View ${pkg.title}${activeSlide?.city ? ` — ${activeSlide.city}` : ''}`}
          data-active-city={activeSlide?.city || ''}
          data-slide-count={slides.length}
        >
          {slides.map((slide, idx) => (
            <img
              key={`${pkg.slug}-${slide.city}-${idx}`}
              src={slide.src}
              alt={slide.alt}
              className={`pkg-slide-img ${idx === activeIndex ? 'is-active' : ''}`}
              data-city={slide.city}
              decoding="async"
            />
          ))}
          <span className="pkg-catalog-category">{pkg.category}</span>
          <span className="pkg-catalog-duration">{(pkg.duration || '').split(' / ')[0]}</span>
          {activeSlide && (
            <div className="package-slide-meta pkg-catalog-slide-meta">
              <span className="circuit-place-tag">
                {activeSlide.city}
                {slides.length > 1 ? ` · ${activeIndex + 1}/${slides.length}` : ''}
              </span>
              {slides.length > 1 && (
                <span className="circuit-dots" aria-hidden="true">
                  {slides.map((slide, dotIdx) => (
                    <i
                      key={`${slide.city}-${dotIdx}`}
                      className={dotIdx === activeIndex ? 'is-active' : ''}
                    />
                  ))}
                </span>
              )}
            </div>
          )}
        </Link>
      )}
      <div className="card-body">
        {!slides.length && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="badge">{pkg.category}</span>
            <span className="muted" style={{ fontSize: '0.8rem' }}>{pkg.duration}</span>
          </div>
        )}
        <h3><Link to={`/packages/${pkg.slug}`} className="package-title-link">{pkg.title}</Link></h3>
        <p className="muted">Cities: {(pkg.cities || []).join(' • ')}</p>
        <p style={{ fontSize: '0.86rem', margin: '0.5rem 0' }}>
          <strong>Vehicle:</strong> {compactVehicle}<br />
          <strong>Stay:</strong> {compactStay}
        </p>
        <div style={{ margin: 'auto 0 0.85rem', padding: '0.6rem', background: 'var(--theme-secondary)', borderRadius: 8 }}>
          <PriceWithUsd amount={pkg.priceINR} className="price-dual-pkgcard" />
          <div style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>{compactPriceNote}</div>
          <div className="pkg-waived-line">
            Chauffeur Allowance: <del>{formatPrice(waivedBataINR)}</del> <strong>Free ({formatPrice(0)})</strong>{' '}
            <span className="pkg-waived-usd">(<del>{formatUsd(waivedBataINR)}</del>)</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link to={`/packages/${pkg.slug}`} className="btn btn-primary">View Details</Link>
          <Link to={customUrl} className="btn btn-outline">Customize</Link>
          <a
            href={buildWhatsAppUrl({ page: `/packages/${pkg.slug}`, item: pkg.title, currency, language })}
            target="_blank"
            rel="noreferrer"
            className="btn btn-whatsapp"
          >
            Quote
          </a>
        </div>
      </div>
    </article>
  );
}
