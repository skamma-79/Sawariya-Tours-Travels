import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { INITIAL_FLEET } from '../data/catalog';
import { useLanguage } from '../context/LanguageContext';
import CarRentalBuilder from '../components/fleet/CarRentalBuilder';
import FleetCard from '../components/fleet/FleetCard';
import FleetShowcase from '../components/fleet/FleetShowcase';

const resolveFleetId = (param) => {
  if (!param) return null;
  const normalized = param.trim().toLowerCase();
  const match = INITIAL_FLEET.find(
    (car) => car.id.toLowerCase() === normalized || car.name.toLowerCase() === normalized
  );
  return match ? match.id : null;
};

export default function VehicleRental() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [selectedVehicleId, setSelectedVehicleId] = useState(
    () => resolveFleetId(searchParams.get('vehicle')) || INITIAL_FLEET[0].id
  );
  const builderSectionRef = useRef(null);

  useEffect(() => {
    const paramVehicle = resolveFleetId(searchParams.get('vehicle'));
    if (paramVehicle) {
      setSelectedVehicleId(paramVehicle);
    }
  }, [searchParams]);

  const handleBookVehicle = (vehicle) => {
    setSelectedVehicleId(vehicle.id);
    builderSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="section">
      <div className="container">
        <div className="fleet-page-hero-wrap">
          <FleetShowcase
            selectedVehicleId={selectedVehicleId}
            onSelectVehicleId={setSelectedVehicleId}
            onBookVehicle={handleBookVehicle}
          />
        </div>

        <div ref={builderSectionRef} style={{ marginTop: '2.25rem', scrollMarginTop: '90px' }}>
          <CarRentalBuilder
            sourcePage="/fleet"
            selectedVehicleId={selectedVehicleId}
            onSelectVehicleId={setSelectedVehicleId}
          />
        </div>

        <div className="section-header" style={{ marginTop: '2.75rem', marginBottom: '1.2rem' }}>
          <div>
            <span className="section-kicker">— &nbsp; 12 HRS / 80 KM · CHAUFFEUR OPTIONAL</span>
            <h2>{t('fleetSection.title')}</h2>
          </div>
        </div>

        <div className="fleet-compare-grid">
          {INITIAL_FLEET.map((vehicle) => (
            <FleetCard
              key={vehicle.id}
              vehicle={vehicle}
              isSelected={selectedVehicleId === vehicle.id}
              onSelectVehicle={handleBookVehicle}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
