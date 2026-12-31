import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import CarRentalBuilder from '../components/fleet/CarRentalBuilder';
import FleetCard from '../components/fleet/FleetCard';
import FleetShowcase from '../components/fleet/FleetShowcase';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import PageBreadcrumb from '../components/common/PageBreadcrumb';
import { buildBreadcrumbListSchema, resolveAbsoluteUrl, updatePageMeta } from '../utils/seo';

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
  const { language, t } = useLanguage();
  const { vehicles, vehiclesLoading, vehiclesError, reloadVehicles } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [rentalLiveSummary, setRentalLiveSummary] = useState(null);
  const builderSectionRef = useRef(null);
  const lastAppliedQueryRef = useRef('');

  const handleRentalSummaryChange = useCallback((summary) => {
    setRentalLiveSummary(summary);
  }, []);

  useEffect(() => {
    const siteUrl = resolveAbsoluteUrl('/');
    const offerItems = vehicles.map((car) => {
      const baseHours = Number(car.basePackageHours) || 12;
      const baseKm = Number(car.basePackageKm) || 80;
      const baseFare = Number(car.rental12h80kmINR) || 0;
      const carSlug = car.slug || car.id;
      return {
        '@type': 'Offer',
        name: `${car.name} (${baseHours}h / ${baseKm} km · Driver Included)`,
        availability: 'https://schema.org/InStock',
        url: `${siteUrl}fleet?vehicle=${encodeURIComponent(carSlug)}`,
        ...(baseFare > 0
          ? {
              priceCurrency: 'INR',
              price: baseFare,
              priceSpecification: {
                '@type': 'UnitPriceSpecification',
                price: baseFare,
                priceCurrency: 'INR',
                unitText: `${baseHours} hrs / ${baseKm} km`
              }
            }
          : {}),
        itemOffered: {
          '@type': 'Product',
          name: car.name,
          category: car.category || 'Private Chauffeur Vehicle',
          description: `${car.name} private AC rental (${car.passengers || '4 Pax'}, ${car.luggage || '2 Bags'}, driver included). ${car.idealFor || ''}`.trim(),
          ...(car.heroImage ? { image: resolveAbsoluteUrl(car.heroImage) } : {})
        }
      };
    });

    updatePageMeta({
      title: language === 'en'
        ? 'Private Car Rental with Driver India | Sawariya Travels'
        : `${t('pages.fleetTitle')} | Sawariya Travels`,
      description: language === 'en'
        ? 'Rent private AC chauffeur cars in India for 6h/60km to 12h+ packages. Compare Swift Dzire, Etios, Ertiga & Innova Crysta with driver fee included.'
        : t('pages.fleetSubtitle'),
      canonicalPath: '/fleet',
      robots: 'index, follow',
      image: vehicles[0]?.heroImage || '/images/fleet/toyota-etios-dashboard.webp',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema([
            { name: 'Home', path: '/' },
            { name: 'Vehicle Rental & Fleet', path: '/fleet' }
          ]),
          {
            '@type': 'Service',
            name: 'Private Chauffeur-Driven Car Rental in India',
            serviceType: 'AutoRental',
            url: resolveAbsoluteUrl('/fleet'),
            areaServed: ['Delhi', 'Uttar Pradesh', 'Rajasthan', 'India'],
            hasOfferCatalog: {
              '@type': 'OfferCatalog',
              name: 'Private AC Chauffeur Fleet',
              itemListElement: offerItems
            }
          }
        ].filter(Boolean)
      }
    });
  }, [vehicles, language, t]);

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
        <PageBreadcrumb items={[{ name: 'Home', path: '/' }, { name: 'Vehicle Rental & Fleet', path: '/fleet' }]} />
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
            <span className="section-kicker">— &nbsp; 6H / 8H / 10H / 12H+ PACKAGES · PRIVATE CHAUFFEUR INCLUDED</span>
            <h2>{t('fleetSection.title')}</h2>
            <p className="muted">{t('pages.fleetSubtitle')}</p>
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

        <aside className="city-stay-box" style={{ marginTop: '2.5rem' }}>
          <div>
            <span className="section-kicker">— &nbsp; PRIVATE CHAUFFEUR RENTAL GUIDE</span>
            <h2>Vehicle Categories, Included Chauffeur &amp; Usage Policy</h2>
            <p className="muted">
              Every local rental slot (6h/60km, 8h/80km, 10h/100km, or 12h/80km) includes an experienced private AC chauffeur with zero separate driver surcharge. Sedans (Swift Dzire from 6h/60km, Toyota Etios) carry up to 4 guests and 2–3 bags, Maruti Ertiga MPVs seat up to 6 guests, and Toyota Innova Crysta seats up to 7 guests with 4 bags. Highway extensions, FASTag tolls, border permits, and parking outside city limits apply at actuals under our{' '}
              <Link to="/policies/booking" style={{ textDecoration: 'underline' }}>Booking Policy</Link>.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to="/book-a-ride" className="btn btn-primary">Outstation &amp; One-Way Cabs</Link>
            <Link to="/packages" className="btn btn-outline">Browse Tour Packages</Link>
            <Link to="/custom-trip" className="btn btn-outline">Build Custom Itinerary</Link>
            <Link to="/explore" className="btn btn-outline">Explore Destinations</Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
