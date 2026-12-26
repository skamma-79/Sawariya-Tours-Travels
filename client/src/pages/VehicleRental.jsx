import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { INITIAL_FLEET } from '../data/catalog';
import { useLanguage } from '../context/LanguageContext';
import FleetCard from '../components/fleet/FleetCard';
import FleetShowcase from '../components/fleet/FleetShowcase';
import BookRideForm from '../components/fleet/BookRideForm';

export default function VehicleRental() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const bookingSectionRef = useRef(null);

  const handleBookVehicle = (vehicle) => {
    navigate(`/fleet?vehicle=${encodeURIComponent(vehicle.id)}`, { replace: true });
    bookingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="section">
      <div className="container">
        <div className="fleet-page-hero-wrap">
          <FleetShowcase onBookVehicle={handleBookVehicle} />
        </div>

        <div className="section-header" style={{ marginTop: '2.5rem', marginBottom: '1.2rem' }}>
          <div>
            <span className="section-kicker">— &nbsp; {t('fleetSection.kicker')}</span>
            <h2>{t('fleetSection.title')}</h2>
          </div>
        </div>

        <div className="grid-2" style={{ gap: '1.1rem' }}>
          {INITIAL_FLEET.map((vehicle) => (
            <FleetCard key={vehicle.id} vehicle={vehicle} />
          ))}
        </div>

        <div ref={bookingSectionRef} style={{ marginTop: '2.5rem', scrollMarginTop: '90px' }}>
          <BookRideForm sourcePage="/fleet" showHeading />
        </div>
      </div>
    </section>
  );
}
