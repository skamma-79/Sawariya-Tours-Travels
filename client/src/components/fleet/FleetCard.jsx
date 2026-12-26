import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Users, Wind } from 'lucide-react';
import { FLEET_IMAGES } from '../../data/catalog';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';

export default function FleetCard({ vehicle, image, variant = 'catalog' }) {
  const { formatPrice } = useCurrency();
  const { t } = useLanguage();
  const cardImage = image || FLEET_IMAGES[vehicle.id];
  const bookHref = `/book-a-ride?vehicle=${encodeURIComponent(vehicle.id)}`;

  if (variant === 'home') {
    return (
      <article className="fleet-card reveal" id={vehicle.id}>
        <div className="fleet-photo">
          <img src={cardImage} alt={`${vehicle.name} representative vehicle`} loading="lazy" />
          <span className="availability">{t('fleetSection.available')}</span>
          <span className="representative-tag">{t('fleetSection.representativeImage')}</span>
        </div>
        <h3>{vehicle.name}</h3>
        <p>{vehicle.idealFor}</p>
        <div className="fleet-specs">
          <span>{vehicle.passengers}</span>
          <span>{vehicle.luggage}</span>
          <span>{vehicle.ac}</span>
        </div>
        <div className="fleet-prices">
          <span>{formatPrice(vehicle.ratePerKmINR)}<small> {t('units.perKm')}</small></span>
          <span>{formatPrice(vehicle.perDayMinINR)}<small> {t('units.perDay')}</small></span>
        </div>
        <Link to={bookHref} className="btn btn-primary">
          {t('fleetSection.bookCar')} <ArrowRight size={15} />
        </Link>
      </article>
    );
  }

  return (
    <article className="card fleet-catalog-card" id={vehicle.id}>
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
        <p className="muted" style={{ fontSize: '0.84rem', margin: '0.25rem 0 0.65rem' }}>
          {vehicle.cabinNote || vehicle.idealFor}
        </p>
        <div className="fleet-specs" style={{ marginBottom: '0.75rem' }}>
          <span><Users size={12} /> {vehicle.passengers}</span>
          <span><Briefcase size={12} /> {vehicle.luggage}</span>
          <span><Wind size={12} /> {vehicle.ac}</span>
        </div>
        <p style={{ fontSize: '0.82rem', margin: '0 0 0.75rem' }}>
          <strong>{t('fleetSection.idealForLabel')}:</strong> {vehicle.idealFor}
        </p>
        <div className="fleet-prices" style={{ marginTop: 'auto' }}>
          <span>{formatPrice(vehicle.ratePerKmINR)}<small> {t('units.perKm')}</small></span>
          <span>{formatPrice(vehicle.perDayMinINR)}<small> {t('units.perDay')} ({t('units.minDay')})</small></span>
        </div>
        <Link to={bookHref} className="btn btn-primary" style={{ width: '100%' }}>
          {t('fleetSection.bookThisVehicle')} <ArrowRight size={15} />
        </Link>
      </div>
    </article>
  );
}
