import { useCallback, useEffect, useRef, useState } from 'react';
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
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [rentalLiveSummary, setRentalLiveSummary] = useState(null);
  const builderSectionRef = useRef(null);
  const lastAppliedQueryRef = useRef('');

  const handleRentalSummaryChange = useCallback((summary) => {
    setRentalLiveSummary(summary);
  }, []);

  const searchKey = searchParams.toString();

  useEffect(() => {
    if (!vehicles.length) return;
    const paramVehicle = resolveFleetId(searchParams.get('vehicle'), vehicles);
    if (lastAppliedQueryRef.current !== searchKey) {
      lastAppliedQueryRef.current = searchKey;
      if (paramVehicle) {
        setSelectedVehicleId(paramVehicle);
        return;
      }
    }
    setSelectedVehicleId((prev) =>
      prev && vehicles.some((v) => (v.slug || v.id) === prev)
        ? prev
        : (vehicles[0].slug || vehicles[0].id)
    );
  }, [searchKey, searchParams, vehicles]);

  const handleSelectVehicleId = (nextId) => {
    setSelectedVehicleId(nextId);
    const nextParams = new URLSearchParams(searchParams);
    if (nextId) nextParams.set('vehicle', nextId);
    else nextParams.delete('vehicle');
    lastAppliedQueryRef.current = nextParams.toString();
    setSearchParams(nextParams, { replace: true });
  };

  const handleBookVehicle = (vehicle) => {
    handleSelectVehicleId(vehicle.slug || vehicle.id);
    builderSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="section">
      <div className="container">
        <div className="fleet-page-hero-wrap">
          <FleetShowcase
            selectedVehicleId={selectedVehicleId}
            onSelectVehicleId={handleSelectVehicleId}
            onBookVehicle={handleBookVehicle}
            liveSummary={rentalLiveSummary}
          />
        </div>

        <div ref={builderSectionRef} style={{ marginTop: '2.25rem', scrollMarginTop: '90px' }}>
          <CarRentalBuilder
            sourcePage="/fleet"
            selectedVehicleId={selectedVehicleId}
            onSelectVehicleId={handleSelectVehicleId}
            onSummaryChange={handleRentalSummaryChange}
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
                  liveQuote={rentalLiveSummary?.vehicleId === vehicleSlug ? rentalLiveSummary : null}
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
