import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Check, Clock, UserCheck, Users, Wind } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import PriceWithUsd from '../common/PriceWithUsd';

export default function FleetCard({ vehicle, image, variant = 'catalog', isSelected = false, onSelectVehicle, liveQuote }) {
  const { formatPrice, formatUsd } = useCurrency();
  const { t } = useLanguage();
  const vehicleSlug = vehicle.slug || vehicle.id;
  const cardImage = image || vehicle.heroImage || vehicle.gallery?.[0]?.src || '';
  const rentHref = `/fleet?vehicle=${encodeURIComponent(vehicleSlug)}#car-rental-builder`;
  const defaultPackINR = Number(vehicle.rental12h80kmINR) || 0;
  const baseHours = Number(vehicle.basePackageHours) || 12;
  const baseKm = Number(vehicle.basePackageKm) || 80;
  const isLive = Boolean(isSelected && liveQuote?.totalINR != null);
  const displayHours = isLive ? liveQuote.hours : baseHours;
  const displayKm = isLive ? liveQuote.kilometers : baseKm;
  const displayPriceINR = isLive ? liveQuote.totalINR : defaultPackINR;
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
            <span><strong>{displayHours} Hrs / {displayKm} km</strong> Package</span>
            <PriceWithUsd amount={displayPriceINR} className="price-dual-right" />
          </div>
          <div className="fleet-rule-waivers">
            <span>Chauffeur: <del>{formatPrice(499)}</del> ({formatUsd(499)}) <strong>Free</strong></span>
            <span>Conv. Fee: <del>{formatPrice(299)}</del> ({formatUsd(299)}) <strong>Free</strong></span>
          </div>
          <small className="fleet-rule-sub">
            {hasCustomBase
              ? 'Chauffeur included · Custom duration & distance scaling'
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
            <span><Clock size={12} /> Package ({displayHours}h/{displayKm}km)</span>
            <PriceWithUsd amount={displayPriceINR} className="price-dual-right" />
          </div>
          <div className="fleet-rule-waivers">
            <span>Chauffeur: <del>{formatPrice(499)}</del> ({formatUsd(499)}) <strong>Free</strong></span>
            <span>Conv. Fee: <del>{formatPrice(299)}</del> ({formatUsd(299)}) <strong>Free</strong></span>
          </div>
          <small className="fleet-rule-sub">
            {hasCustomBase
              ? 'Private chauffeur included · Flexible hours & distance'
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
