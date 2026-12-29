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
  const defaultPackINR = Number(vehicle.rental12h80kmINR) || 0;
  const baseHours = Number(vehicle.basePackageHours) || 12;
  const baseKm = Number(vehicle.basePackageKm) || 80;
  const hasCustomBase = Boolean(vehicle.basePackageHours && vehicle.basePackageKm);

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
          <span>Driver Included</span>
        </div>
        <div className="fleet-rental-rules">
          <div className="fleet-rule-head">
            <span><strong>{baseHours} Hrs / {baseKm} km</strong> Package</span>
            <strong>{formatPrice(defaultPackINR)}</strong>
          </div>
          <div className="fleet-rule-extras">
            <span>Extra hr: <strong>+{formatPrice(vehicle.extraHourINR)}/hr</strong></span>
            <span>Extra km: <strong>+{formatPrice(vehicle.ratePerKmINR)}/km</strong></span>
          </div>
          <small className="fleet-rule-sub">
            {hasCustomBase
              ? `Chauffeur included · +${formatPrice(vehicle.extraHourINR)}/hr & +${formatPrice(vehicle.ratePerKmINR)}/km as usage increases`
              : 'Chauffeur included · 6h/60km, 8h/80km & 10h/100km slots available'}
          </small>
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
          <span><UserCheck size={11} /> Driver Incl.</span>
        </div>

        <div className="fleet-rental-rules is-catalog">
          <div className="fleet-rule-head">
            <span><Clock size={12} /> Base Package ({baseHours}h/{baseKm}km)</span>
            <strong>{formatPrice(defaultPackINR)}</strong>
          </div>
          <div className="fleet-rule-extras">
            <span>Extra hr: <strong>+{formatPrice(vehicle.extraHourINR)}/hr</strong></span>
            <span><Gauge size={11} /> Extra km: <strong>+{formatPrice(vehicle.ratePerKmINR)}/km</strong></span>
          </div>
          <small className="fleet-rule-sub">
            {hasCustomBase
              ? <>Private chauffeur included · Add hours (+{formatPrice(vehicle.extraHourINR)}/hr) or km (+{formatPrice(vehicle.ratePerKmINR)}/km)</>
              : <>Private chauffeur included · <strong>6h / 8h / 10h / 12h+</strong> options</>}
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
