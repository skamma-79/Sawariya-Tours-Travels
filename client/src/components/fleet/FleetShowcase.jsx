import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, CarFront, CheckCircle2, ShieldCheck, Users, Wind } from 'lucide-react';
import { FLEET_IMAGES, INITIAL_FLEET } from '../../data/catalog';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

export default function FleetShowcase({ onBookVehicle }) {
  const { formatPrice, currency } = useCurrency();
  const { language, t } = useLanguage();
  const [activeId, setActiveId] = useState(INITIAL_FLEET[3]?.id || INITIAL_FLEET[0].id);

  const activeVehicle = INITIAL_FLEET.find((v) => v.id === activeId) || INITIAL_FLEET[0];
  const activeImage = FLEET_IMAGES[activeVehicle.id];
  const whatsappUrl = buildWhatsAppUrl({
    page: '/fleet',
    item: `${activeVehicle.name} Private Chauffeur Rental`,
    currency,
    language
  });

  return (
    <div className="fleet-showcase">
      <div className="fleet-visual-col">
        <div className="fleet-switcher-tabs" role="tablist" aria-label="Select vehicle class">
          {INITIAL_FLEET.map((car, idx) => (
            <button
              key={car.id}
              type="button"
              role="tab"
              aria-selected={activeVehicle.id === car.id}
              className={`fleet-switch-tab ${activeVehicle.id === car.id ? 'is-active' : ''}`}
              onClick={() => setActiveId(car.id)}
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
          <img src={activeImage} alt={`${activeVehicle.name} private chauffeur vehicle`} />
          <div className="fleet-stage-overlay">
            <div className="fleet-stage-badges">
              <span className="fleet-stage-pill">{activeVehicle.category}</span>
              <span className="fleet-stage-avail">
                <CheckCircle2 size={12} /> {t('fleetSection.available')}
              </span>
              <span className="fleet-stage-rep">{t('fleetSection.representativeImage')}</span>
            </div>
            <h3>{activeVehicle.name}</h3>
            <p>{activeVehicle.cabinNote}</p>
            <div className="fleet-stage-specs">
              <span><Users size={12} /> {activeVehicle.passengers}</span>
              <span><Briefcase size={12} /> {activeVehicle.luggage}</span>
              <span><Wind size={12} /> Dual {activeVehicle.ac}</span>
            </div>
          </div>
        </div>

        <div className="fleet-thumbs-row" aria-label="All available vehicles">
          {INITIAL_FLEET.map((car) => (
            <button
              key={car.id}
              type="button"
              className={`fleet-thumb-card ${activeVehicle.id === car.id ? 'is-active' : ''}`}
              onClick={() => setActiveId(car.id)}
            >
              <img src={FLEET_IMAGES[car.id]} alt={car.name} loading="lazy" />
              <div className="fleet-thumb-caption">
                <span>{car.category}</span>
                <strong>{car.name.replace('Maruti Suzuki ', '').replace('Toyota ', '')}</strong>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="fleet-copy-col">
        <span className="section-kicker">{t('fleetSection.kicker')}</span>
        <h1>{t('pages.fleetTitle')}</h1>
        <p className="fleet-lead">{t('pages.fleetSubtitle')}</p>

        <div className="fleet-detail-box">
          <div className="fleet-detail-row">
            <strong><CarFront size={15} /> {t('fleetSection.idealForLabel')}</strong>
            <span>{activeVehicle.idealFor} — {activeVehicle.bestFor}</span>
          </div>
          <div className="fleet-detail-row">
            <strong><ShieldCheck size={15} /> Chauffeur &amp; Comfort Standards</strong>
            <span>Verified highway driver, hotel doorstep pickup, clean AC interior, and transparent 250 km/day billing.</span>
          </div>
        </div>

        <div className="fleet-tariff-highlight">
          <div>
            <small>{t('fleetSection.indicativeTariff')}</small>
            <strong>{formatPrice(activeVehicle.ratePerKmINR)} <span>{t('units.perKm')}</span></strong>
          </div>
          <div>
            <small>{t('units.minDay')}</small>
            <strong>{formatPrice(activeVehicle.perDayMinINR)} <span>{t('units.perDay')}</span></strong>
          </div>
        </div>

        <div className="quick-links">
          {onBookVehicle ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onBookVehicle(activeVehicle)}
            >
              {t('fleetSection.bookThisVehicle')} <ArrowRight size={15} />
            </button>
          ) : (
            <Link
              to={`/book-a-ride?vehicle=${encodeURIComponent(activeVehicle.id)}`}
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
