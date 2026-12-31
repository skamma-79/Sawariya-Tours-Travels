import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, CarFront, CheckCircle2, Clock, UserCheck, Users, Wind } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../common/AsyncState';
import PriceWithUsd from '../common/PriceWithUsd';

export default function FleetShowcase({ selectedVehicleId, onSelectVehicleId, onBookVehicle, liveSummary }) {
  const { vehicles, vehiclesLoading, vehiclesError, reloadVehicles } = useCatalog();
  const { formatPrice, formatUsd, currency } = useCurrency();
  const { language, t } = useLanguage();
  const [internalId, setInternalId] = useState('');
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);

  const activeId = selectedVehicleId || internalId;

  useEffect(() => {
    setActiveAngleIdx(0);
  }, [activeId]);

  if (vehiclesLoading || vehiclesError || !vehicles.length) {
    return (
      <div>
        <div style={{ marginBottom: '1.25rem' }}>
          <span className="section-kicker">FLEXIBLE CAR RENTAL · DRIVER INCLUDED</span>
          <h1>{t('pages.fleetTitle')}</h1>
          <p className="muted">{t('pages.fleetSubtitle')}</p>
        </div>
        {vehiclesLoading ? (
          <LoadingSkeletonGrid count={2} columns={2} />
        ) : vehiclesError ? (
          <ApiErrorState message={vehiclesError} onRetry={reloadVehicles} />
        ) : (
          <EmptyCatalogState
            title="No fleet vehicles available right now"
            description="Please check back shortly or contact our Delhi, UP & Rajasthan desk directly."
          />
        )}
      </div>
    );
  }

  const activeVehicle = vehicles.find((v) => (v.slug || v.id) === activeId) || vehicles[0];
  const activeSlug = activeVehicle.slug || activeVehicle.id;
  const fallbackImage = activeVehicle.heroImage || activeVehicle.gallery?.[0]?.src || '';
  const gallery = activeVehicle.gallery?.length
    ? activeVehicle.gallery
    : fallbackImage
      ? [{ label: 'Exterior', src: fallbackImage }]
      : [];
  const activeAngle = gallery[activeAngleIdx] || gallery[0] || { label: 'Exterior', src: fallbackImage };
  const withDriver12hINR = Number(activeVehicle.rental12h80kmINR) || 0;
  const showcaseBaseHours = Number(activeVehicle.basePackageHours) || 12;
  const showcaseBaseKm = Number(activeVehicle.basePackageKm) || 80;
  const isLiveMatched = Boolean(liveSummary?.vehicleId === activeSlug && liveSummary?.totalINR != null);
  const displayHours = isLiveMatched ? liveSummary.hours : showcaseBaseHours;
  const displayKm = isLiveMatched ? liveSummary.kilometers : showcaseBaseKm;
  const displayPriceINR = isLiveMatched ? liveSummary.totalINR : withDriver12hINR;
  const hasCustomBase = Boolean(activeVehicle.basePackageHours && activeVehicle.basePackageKm);

  const selectCar = (carId) => {
    setInternalId(carId);
    setActiveAngleIdx(0);
    onSelectVehicleId?.(carId);
  };

  const whatsappUrl = buildWhatsAppUrl({
    page: '/fleet',
    item: `${activeVehicle.name} Flexible Car Rental (${displayHours}h / ${displayKm}km · Driver Included)`,
    currency,
    language
  });

  return (
    <div className="fleet-showcase">
      <div className="fleet-visual-col">
        <div className="fleet-switcher-tabs" role="tablist" aria-label="Select vehicle model">
          {vehicles.map((car, idx) => {
            const carSlug = car.slug || car.id;
            return (
              <button
                key={carSlug}
                type="button"
                role="tab"
                aria-selected={activeSlug === carSlug}
                className={`fleet-switch-tab ${activeSlug === carSlug ? 'is-active' : ''}`}
                onClick={() => selectCar(carSlug)}
              >
                <span className="fleet-tab-num">{String(idx + 1).padStart(2, '0')}</span>
                <span className="fleet-tab-text">
                  <strong>{car.name.replace('Maruti Suzuki ', '').replace('Toyota ', '')}</strong>
                  <small>{car.category} · {car.passengers}</small>
                </span>
              </button>
            );
          })}
        </div>

        <div className="fleet-stage-frame">
          {activeAngle.src && (
            <img
              src={activeAngle.src}
              alt={`${activeVehicle.name} — ${activeAngle.label}`}
              width={960}
              height={540}
              fetchpriority="high"
              decoding="async"
              onError={(e) => {
                if (fallbackImage && e.currentTarget.getAttribute('src') !== fallbackImage) {
                  e.currentTarget.src = fallbackImage;
                }
              }}
            />
          )}
          <div className="fleet-stage-overlay">
            <div className="fleet-stage-badges">
              <span className="fleet-stage-pill">{activeAngle.label}</span>
              <span className="fleet-stage-avail">
                <CheckCircle2 size={12} /> {t('fleetSection.available')}
              </span>
              <span className="fleet-stage-rep">{activeVehicle.category} · {t('fleetSection.representativeImage')}</span>
            </div>
            <div className="fleet-stage-title">{activeVehicle.name}</div>
            <p>{activeVehicle.cabinNote}</p>
            <div className="fleet-stage-specs">
              <span><Users size={12} /> {activeVehicle.passengers}</span>
              <span><Briefcase size={12} /> {activeVehicle.luggage}</span>
              <span><Wind size={12} /> Dual {activeVehicle.ac}</span>
              <span><UserCheck size={12} /> Driver Included</span>
            </div>
          </div>
        </div>

        {gallery.length > 0 && (
          <div className="fleet-thumbs-row" aria-label={`${activeVehicle.name} angles gallery`}>
            {gallery.map((angle, idx) => (
              <button
                key={`${activeSlug}-${angle.label}`}
                type="button"
                className={`fleet-thumb-card ${activeAngleIdx === idx ? 'is-active' : ''}`}
                onClick={() => setActiveAngleIdx(idx)}
              >
                <img
                  src={angle.src}
                  alt={`${activeVehicle.name} ${angle.label}`}
                  width={160}
                  height={90}
                  loading="lazy"
                  fetchpriority="low"
                  decoding="async"
                  onError={(e) => {
                    if (fallbackImage && e.currentTarget.getAttribute('src') !== fallbackImage) {
                      e.currentTarget.src = fallbackImage;
                    }
                  }}
                />
                <div className="fleet-thumb-caption">
                  <span>{String(idx + 1).padStart(2, '0')} · Angle</span>
                  <strong>{angle.label}</strong>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="fleet-copy-col">
        <span className="section-kicker">FLEXIBLE CAR RENTAL · NO FIXED TOUR REQUIRED</span>
        <h1>{t('pages.fleetTitle')}</h1>
        <p className="fleet-lead">
          Select any model on the left to inspect its <strong>exterior, dashboard &amp; cabin angles</strong> — your chosen vehicle syncs automatically with the <strong>Rent a Car Your Way (6h / 8h / 10h / 12h+ Packages · Chauffeur Included)</strong> builder right below.
        </p>

        <div className="fleet-detail-box">
          <div className="fleet-detail-row">
            <strong>
              <Clock size={15} /> {displayHours}h / {displayKm} km Package ({formatPrice(displayPriceINR)} · {formatUsd(displayPriceINR)})
            </strong>
            <span>
              {hasCustomBase
                ? `Starts at ${formatPrice(withDriver12hINR)} (${formatUsd(withDriver12hINR)}) for ${showcaseBaseHours} hrs / ${showcaseBaseKm} km — customize hours and distance directly in the builder below.`
                : 'Choose 6h (60 km), 8h (80 km), 10h (100 km), or 12h+ (80 km) directly in the builder below.'}
            </span>
          </div>
          <div className="fleet-detail-row">
            <strong><UserCheck size={15} /> Private Chauffeur &amp; Convenience Fee Waived</strong>
            <span>
              Private chauffeur (<del>{formatPrice(499)}</del> {formatUsd(499)} Included) &amp; convenience fee (<del>{formatPrice(299)}</del> {formatUsd(299)} Free) — no hidden surcharge added.
            </span>
          </div>
          <div className="fleet-detail-row">
            <strong><CarFront size={15} /> {t('fleetSection.idealForLabel')}</strong>
            <span>{activeVehicle.idealFor} — {activeVehicle.bestFor}</span>
          </div>
        </div>

        <div className="fleet-tariff-highlight is-rental-three">
          <div>
            <small>{displayHours}h / {displayKm}km Package (Driver Incl.)</small>
            <PriceWithUsd amount={displayPriceINR} />
          </div>
          <div>
            <small>Private Chauffeur</small>
            <strong><del className="price-strike-light">{formatPrice(499)}</del> Included</strong>
            <small className="price-dual-usd-sub"><del>{formatUsd(499)}</del> · {formatUsd(0)}</small>
          </div>
          <div>
            <small>Convenience Fee</small>
            <strong><del className="price-strike-light">{formatPrice(299)}</del> Free</strong>
            <small className="price-dual-usd-sub"><del>{formatUsd(299)}</del> · {formatUsd(0)}</small>
          </div>
        </div>

        <div className="quick-links">
          {onBookVehicle ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onBookVehicle(activeVehicle)}
            >
              Configure {activeVehicle.name.replace('Maruti Suzuki ', '').replace('Toyota ', '')} Rental <ArrowRight size={15} />
            </button>
          ) : (
            <Link
              to={`/fleet?vehicle=${encodeURIComponent(activeSlug)}#car-rental-builder`}
              className="btn btn-primary"
            >
              {t('fleetSection.bookThisVehicle')} <ArrowRight size={15} />
            </Link>
          )}
          <a className="btn btn-outline" href={whatsappUrl} target="_blank" rel="noreferrer">
            {t('flagship.enquireWhatsapp')}
          </a>
        </div>
      </div>
    </div>
  );
}
