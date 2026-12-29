import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, CarFront, CheckCircle2, Clock, Gauge, UserCheck, Users, Wind } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../common/AsyncState';

export default function FleetShowcase({ selectedVehicleId, onSelectVehicleId, onBookVehicle }) {
  const { vehicles, vehiclesLoading, vehiclesError, reloadVehicles } = useCatalog();
  const { formatPrice, currency } = useCurrency();
  const { language, t } = useLanguage();
  const [internalId, setInternalId] = useState('');
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);

  const activeId = selectedVehicleId || internalId;

  useEffect(() => {
    setActiveAngleIdx(0);
  }, [activeId]);

  if (vehiclesLoading) {
    return <LoadingSkeletonGrid count={2} columns={2} />;
  }

  if (vehiclesError) {
    return <ApiErrorState message={vehiclesError} onRetry={reloadVehicles} />;
  }

  if (!vehicles.length) {
    return (
      <EmptyCatalogState
        title="No fleet vehicles available right now"
        description="Please check back shortly or contact our Jaipur desk directly."
      />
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
  const hasCustomBase = Boolean(activeVehicle.basePackageHours && activeVehicle.basePackageKm);

  const selectCar = (carId) => {
    setInternalId(carId);
    setActiveAngleIdx(0);
    onSelectVehicleId?.(carId);
  };

  const whatsappUrl = buildWhatsAppUrl({
    page: '/fleet',
    item: `${activeVehicle.name} Flexible Car Rental (12h / 80km)`,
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
            <h3>{activeVehicle.name}</h3>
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
                  loading="lazy"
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
          Select any model on the left to inspect its <strong>exterior, dashboard &amp; cabin angles</strong> — your chosen vehicle syncs automatically with the <strong>Rent a Car Your Way (12 Hrs / 80 km)</strong> builder right below.
        </p>

        <div className="fleet-detail-box">
          <div className="fleet-detail-row">
            <strong>
              <Clock size={15} /> {hasCustomBase
                ? `${showcaseBaseHours}h / ${showcaseBaseKm} km Base Package (${formatPrice(withDriver12hINR)})`
                : 'Flexible 6h / 8h / 10h / 12h+ Packages'}
            </strong>
            <span>
              {hasCustomBase
                ? `Starts at ${formatPrice(withDriver12hINR)} for ${showcaseBaseHours} hrs / ${showcaseBaseKm} km. Extra hours add +${formatPrice(activeVehicle.extraHourINR)}/hr and extra km add +${formatPrice(activeVehicle.ratePerKmINR)}/km.`
                : `Choose 6h (60 km), 8h (80 km), 10h (100 km), or 12h+ (80 km) below. Extra hours add ${formatPrice(activeVehicle.extraHourINR)}/hr and extra km add ${formatPrice(activeVehicle.ratePerKmINR)}/km.`}
            </span>
          </div>
          <div className="fleet-detail-row">
            <strong><UserCheck size={15} /> Private Chauffeur Included in Package</strong>
            <span>
              Verified private chauffeur is included in the {formatPrice(withDriver12hINR)} package price — no separate driver fee added.
            </span>
          </div>
          <div className="fleet-detail-row">
            <strong><CarFront size={15} /> {t('fleetSection.idealForLabel')}</strong>
            <span>{activeVehicle.idealFor} — {activeVehicle.bestFor}</span>
          </div>
        </div>

        <div className="fleet-tariff-highlight is-rental-three">
          <div>
            <small>Base ({showcaseBaseHours}h/{showcaseBaseKm}km · Driver Incl.)</small>
            <strong>{formatPrice(withDriver12hINR)}</strong>
          </div>
          <div>
            <small>Extra Hour Rate</small>
            <strong>+{formatPrice(activeVehicle.extraHourINR)} <span>/ hr</span></strong>
          </div>
          <div>
            <small><Gauge size={11} /> Extra Distance Rate</small>
            <strong>+{formatPrice(activeVehicle.ratePerKmINR)} <span>/ km</span></strong>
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
