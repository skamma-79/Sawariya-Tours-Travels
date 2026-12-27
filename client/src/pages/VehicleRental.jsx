import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import CarRentalBuilder from '../components/fleet/CarRentalBuilder';
import FleetCard from '../components/fleet/FleetCard';
import FleetShowcase from '../components/fleet/FleetShowcase';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../components/common/AsyncState';

const resolveFleetId = (param, vehicles) => {
  if (!param || !vehicles.length) return null;
  const normalized = param.trim().toLowerCase();
  const match = vehicles.find(
    (car) =>
      (car.slug || car.id || '').toLowerCase() === normalized ||
      car.name.toLowerCase() === normalized
  );
  return match ? (match.slug || match.id) : null;
};

export default function VehicleRental() {
  const { t } = useLanguage();
  const { vehicles, vehiclesLoading, vehiclesError, reloadVehicles } = useCatalog();
  const [searchParams] = useSearchParams();
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const builderSectionRef = useRef(null);

  useEffect(() => {
    if (!vehicles.length) return;
    const paramVehicle = resolveFleetId(searchParams.get('vehicle'), vehicles);
    if (paramVehicle) {
      setSelectedVehicleId(paramVehicle);
    } else if (!selectedVehicleId || !vehicles.some((v) => (v.slug || v.id) === selectedVehicleId)) {
      setSelectedVehicleId(vehicles[0].slug || vehicles[0].id);
    }
  }, [searchParams, vehicles, selectedVehicleId]);

  const handleBookVehicle = (vehicle) => {
    setSelectedVehicleId(vehicle.slug || vehicle.id);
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

        {vehiclesLoading ? (
          <LoadingSkeletonGrid count={4} columns={4} compact />
        ) : vehiclesError ? (
          <ApiErrorState message={vehiclesError} onRetry={reloadVehicles} />
        ) : vehicles.length ? (
          <div className="fleet-compare-grid">
            {vehicles.map((vehicle) => {
              const vehicleSlug = vehicle.slug || vehicle.id;
              return (
                <FleetCard
                  key={vehicleSlug}
                  vehicle={vehicle}
                  isSelected={selectedVehicleId === vehicleSlug}
                  onSelectVehicle={handleBookVehicle}
                />
              );
            })}
          </div>
        ) : (
          <EmptyCatalogState title="No fleet vehicles published yet" />
        )}
      </div>
    </section>
  );
}
