import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Check, Clock, Gauge, UserCheck, Users, Wind } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';

export default function FleetCard({ vehicle, image, variant = 'catalog', isSelected = false, onSelectVehicle }) {
  const { formatPrice } = useCurrency();
  const { t } = useLanguage();
  const vehicleSlug = vehicle.slug || vehicle.id;
  const cardImage = image || vehicle.heroImage || vehicle.gallery?.[0]?.src || '';
  const rentHref = `/fleet?vehicle=${encodeURIComponent(vehicleSlug)}#car-rental-builder`;
  const defaultPackINR = (Number(vehicle.rental12h80kmINR) || 0) + (Number(vehicle.chauffeurFee12hINR) || 0);

  if (variant === 'home') {
    return (
      <article className={`fleet-card ${isSelected ? 'is-selected-car' : ''}`} id={vehicleSlug}>
        <div className="fleet-photo">
          {cardImage && <img src={cardImage} alt={`${vehicle.name} representative vehicle`} loading="lazy" />}
          <span className="availability">{t('fleetSection.available')}</span>
          <span className="representative-tag">{t('fleetSection.representativeImage')}</span>
        </div>
        <h3>{vehicle.name}</h3>
        <p>{vehicle.idealFor}</p>
        <div className="fleet-specs">
          <span>{vehicle.passengers}</span>
          <span>{vehicle.luggage}</span>
          <span>Chauffeur Optional</span>
        </div>
        <div className="fleet-rental-rules">
          <div className="fleet-rule-head">
            <span><strong>12 Hrs / 80 km</strong> Base</span>
            <strong>{formatPrice(defaultPackINR)}</strong>
          </div>
          <div className="fleet-rule-extras">
            <span>Extra hr (&gt;12h): <strong>+{formatPrice(vehicle.extraHourINR)}/hr</strong></span>
            <span>Extra km (&gt;80km): <strong>+{formatPrice(vehicle.ratePerKmINR)}/km</strong></span>
          </div>
          <small className="fleet-rule-sub">Car-only from {formatPrice(vehicle.rental12h80kmINR)} if chauffeur unchecked</small>
        </div>
        {onSelectVehicle ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onSelectVehicle(vehicle)}
          >
            {isSelected ? <><Check size={15} /> Selected for Rental</> : <>{t('fleetSection.bookCar')} <ArrowRight size={15} /></>}
          </button>
        ) : (
          <Link to={rentHref} className="btn btn-primary">
            {t('fleetSection.bookCar')} <ArrowRight size={15} />
          </Link>
        )}
      </article>
    );
  }

  return (
    <article className={`card fleet-catalog-card ${isSelected ? 'is-selected-car' : ''}`} id={vehicleSlug}>
      {cardImage && (
        <div className="fleet-catalog-media">
          <img src={cardImage} alt={`${vehicle.name} representative vehicle`} loading="lazy" />
          <span className="fleet-catalog-badge">{vehicle.category}</span>
          <span className="availability">{t('fleetSection.available')}</span>
          <span className="representative-tag">{t('fleetSection.representativeImage')}</span>
        </div>
      )}
      <div className="card-body fleet-catalog-body">
        <h3>{vehicle.name}</h3>
        <p className="muted" style={{ fontSize: '0.78rem', margin: '0.2rem 0 0.55rem' }}>
          {vehicle.idealFor}
        </p>
        <div className="fleet-specs" style={{ marginBottom: '0.65rem' }}>
          <span><Users size={11} /> {vehicle.passengers}</span>
          <span><Briefcase size={11} /> {vehicle.luggage}</span>
          <span><Wind size={11} /> {vehicle.ac}</span>
          <span><UserCheck size={11} /> Chauffeur</span>
        </div>

        <div className="fleet-rental-rules is-catalog">
          <div className="fleet-rule-head">
            <span><Clock size={12} /> 12h / 80 km</span>
            <strong>{formatPrice(defaultPackINR)}</strong>
          </div>
          <div className="fleet-rule-extras">
            <span>&gt;12h: <strong>+{formatPrice(vehicle.extraHourINR)}/hr</strong></span>
            <span><Gauge size={11} /> &gt;80km: <strong>+{formatPrice(vehicle.ratePerKmINR)}/km</strong></span>
          </div>
          <small className="fleet-rule-sub">
            Car-only (no driver): <strong>{formatPrice(vehicle.rental12h80kmINR)}</strong>
          </small>
        </div>

        {onSelectVehicle ? (
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 'auto' }}
            onClick={() => onSelectVehicle(vehicle)}
          >
            {isSelected ? <><Check size={15} /> Selected in Builder</> : <>{t('fleetSection.bookThisVehicle')} <ArrowRight size={15} /></>}
          </button>
        ) : (
          <Link to={rentHref} className="btn btn-primary" style={{ width: '100%', marginTop: 'auto' }}>
            {t('fleetSection.bookThisVehicle')} <ArrowRight size={15} />
          </Link>
        )}
      </div>
    </article>
  );
}
