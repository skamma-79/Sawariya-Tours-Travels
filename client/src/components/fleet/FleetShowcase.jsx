import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, CarFront, CheckCircle2, Clock, Gauge, UserCheck, Users, Wind } from 'lucide-react';
import { FLEET_GALLERIES, FLEET_IMAGES, INITIAL_FLEET } from '../../data/catalog';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

export default function FleetShowcase({ selectedVehicleId, onSelectVehicleId, onBookVehicle }) {
  const { formatPrice, currency } = useCurrency();
  const { language, t } = useLanguage();
  const [internalId, setInternalId] = useState(INITIAL_FLEET[0].id);
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);

  const activeId = selectedVehicleId || internalId;
  const activeVehicle = INITIAL_FLEET.find((v) => v.id === activeId) || INITIAL_FLEET[0];
  const fallbackImage = FLEET_IMAGES[activeVehicle.id];
  const gallery = FLEET_GALLERIES[activeVehicle.id] || [{ label: 'Exterior', src: fallbackImage }];
  const activeAngle = gallery[activeAngleIdx] || gallery[0];
  const withDriver12hINR = activeVehicle.rental12h80kmINR + activeVehicle.chauffeurFee12hINR;

  useEffect(() => {
    setActiveAngleIdx(0);
  }, [activeId]);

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
          {INITIAL_FLEET.map((car, idx) => (
            <button
              key={car.id}
              type="button"
              role="tab"
              aria-selected={activeVehicle.id === car.id}
              className={`fleet-switch-tab ${activeVehicle.id === car.id ? 'is-active' : ''}`}
              onClick={() => selectCar(car.id)}
            >
              <span className="fleet-tab-num">{String(idx + 1).padStart(2, '0')}</span>
              <span className="fleet-tab-text">
                <strong>{car.name.replace('Maruti Suzuki ', '').replace('Toyota ', '')}</strong>
                <small>{car.category} · {car.passengers}</small>
              </span>
            </button>
          ))}
        </div>

        <div className="fleet-stage-frame">
          <img
            src={activeAngle.src}
            alt={`${activeVehicle.name} — ${activeAngle.label}`}
            onError={(e) => {
              if (e.currentTarget.src !== window.location.origin + fallbackImage && e.currentTarget.getAttribute('src') !== fallbackImage) {
                e.currentTarget.src = fallbackImage;
              }
            }}
          />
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
              <span><UserCheck size={12} /> Chauffeur Optional</span>
            </div>
          </div>
        </div>

        <div className="fleet-thumbs-row" aria-label={`${activeVehicle.name} angles gallery`}>
          {gallery.map((angle, idx) => (
            <button
              key={`${activeVehicle.id}-${angle.label}`}
              type="button"
              className={`fleet-thumb-card ${activeAngleIdx === idx ? 'is-active' : ''}`}
              onClick={() => setActiveAngleIdx(idx)}
            >
              <img
                src={angle.src}
                alt={`${activeVehicle.name} ${angle.label}`}
                loading="lazy"
                onError={(e) => {
                  if (e.currentTarget.getAttribute('src') !== fallbackImage) {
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
      </div>

      <div className="fleet-copy-col">
        <span className="section-kicker">FLEXIBLE CAR RENTAL · NO FIXED TOUR REQUIRED</span>
        <h1>{t('pages.fleetTitle')}</h1>
        <p className="fleet-lead">
          Select any model on the left to inspect its <strong>exterior, dashboard &amp; cabin angles</strong> — your chosen vehicle syncs automatically with the <strong>Rent a Car Your Way (12 Hrs / 80 km)</strong> builder right below.
        </p>

        <div className="fleet-detail-box">
          <div className="fleet-detail-row">
            <strong><Clock size={15} /> Flexible 12 Hrs / 80 km Usage Rules</strong>
            <span>
              Base hire covers 12 hours and 80 km. Driving 14–15+ hrs adds {formatPrice(activeVehicle.extraHourINR)}/hr beyond 12 hrs; driving past 80 km adds {formatPrice(activeVehicle.ratePerKmINR)}/km.
            </span>
          </div>
          <div className="fleet-detail-row">
            <strong><UserCheck size={15} /> With Chauffeur (Default) or Car-Only</strong>
            <span>
              Chauffeur support (+{formatPrice(activeVehicle.chauffeurFee12hINR)}) is checked by default below — uncheck it if you only want the car ({formatPrice(activeVehicle.rental12h80kmINR)} base).
            </span>
          </div>
          <div className="fleet-detail-row">
            <strong><CarFront size={15} /> {t('fleetSection.idealForLabel')}</strong>
            <span>{activeVehicle.idealFor} — {activeVehicle.bestFor}</span>
          </div>
        </div>

        <div className="fleet-tariff-highlight is-rental-three">
          <div>
            <small>12 Hrs / 80 km (Driver Incl.)</small>
            <strong>{formatPrice(withDriver12hINR)}</strong>
          </div>
          <div>
            <small>Extra After 12 Hrs</small>
            <strong>+{formatPrice(activeVehicle.extraHourINR)} <span>/ hr</span></strong>
          </div>
          <div>
            <small><Gauge size={11} /> Extra After 80 km</small>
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
              to={`/fleet?vehicle=${encodeURIComponent(activeVehicle.id)}#car-rental-builder`}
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
