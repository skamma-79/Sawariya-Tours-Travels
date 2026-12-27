import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowRight, CarFront, CheckCircle2, MapPin, Navigation } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import BookRideForm from '../components/fleet/BookRideForm';
import RouteTripBuilder from '../components/fleet/RouteTripBuilder';

const matchRouteIndexFromParams = (routes, routeSlugParam, pickupParam, destParam) => {
  if (!routes.length) return 0;
  if (routeSlugParam) {
    const slugIdx = routes.findIndex((item) => item.slug === routeSlugParam);
    if (slugIdx >= 0) return slugIdx;
  }
  const p = (pickupParam || '').trim().toLowerCase();
  const d = (destParam || '').trim().toLowerCase();
  if (!p && !d) return 0;

  const exactIdx = routes.findIndex((item) => {
    const [rPick = '', rDest = ''] = item.route.split('→').map((s) => s.trim().toLowerCase());
    const pickOk = !p || rPick.includes(p) || p.includes(rPick);
    const destOk = !d || rDest.includes(d) || d.includes(rDest);
    return pickOk && destOk;
  });
  return exactIdx >= 0 ? exactIdx : 0;
};

export default function BookRide() {
  const [searchParams] = useSearchParams();
  const { routes, routesLoading, routesError, reloadRoutes } = useCatalog();
  const { formatPrice } = useCurrency();
  const { t } = useLanguage();
  const builderRef = useRef(null);

  const paramRouteSlug = searchParams.get('route') || '';
  const paramPickup = searchParams.get('pickup') || '';
  const paramDestination = searchParams.get('destination') || '';

  const [mode, setMode] = useState(() => (searchParams.get('mode') === 'city' ? 'city' : 'routes'));
  const [tripType, setTripType] = useState(() =>
    searchParams.get('tripType') === 'Round trip' ? 'Round trip' : 'One-way'
  );
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    const paramTripType = searchParams.get('tripType');
    if (paramTripType === 'Round trip' || paramTripType === 'One-way') {
      setTripType(paramTripType);
    }
    if (paramMode === 'city') {
      setMode('city');
    } else if (routes.length && (paramRouteSlug || paramPickup || paramDestination)) {
      setMode('routes');
      setSelectedRouteIndex(matchRouteIndexFromParams(routes, paramRouteSlug, paramPickup, paramDestination));
    }
  }, [searchParams, routes, paramRouteSlug, paramPickup, paramDestination]);

  const selectedRoute = routes[selectedRouteIndex] || routes[0] || null;

  const handleSelectRoute = (index, scrollDown = true) => {
    setSelectedRouteIndex(index);
    setMode('routes');
    if (scrollDown) {
      window.setTimeout(() => {
        builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  return (
    <section className="section">
      <div className="container">
        <div className="book-ride-mode-head">
          <div>
            <span className="section-kicker">{t('routesSection.kicker')}</span>
            <h1>{mode === 'routes' ? t('routesSection.title') : t('pages.bookRideTitle')}</h1>
            <p className="muted">
              {mode === 'routes'
                ? 'Choose any popular outstation corridor below to load its distance, drive time, and custom intercity trip builder right underneath.'
                : 'Select your state and city to request a custom point-to-point city transfer.'}
            </p>
          </div>
          <div className="book-ride-mode-switch" role="tablist" aria-label="Choose route or city booking mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'routes'}
              className={mode === 'routes' ? 'is-active' : ''}
              onClick={() => setMode('routes')}
            >
              <Navigation size={15} /> {t('routesSection.title')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'city'}
              className={mode === 'city' ? 'is-active' : ''}
              onClick={() => setMode('city')}
            >
              <MapPin size={15} /> City / State Transfer
            </button>
          </div>
        </div>

        {mode === 'routes' ? (
          routesLoading && routes.length === 0 ? (
            <LoadingSkeletonGrid count={6} columns={3} compact />
          ) : routesError && routes.length === 0 ? (
            <ApiErrorState message={routesError} onRetry={reloadRoutes} />
          ) : routes.length === 0 ? (
            <EmptyCatalogState title="No outstation routes available right now" />
          ) : (
            <>
              <div className="routes-page-toolbar">
                <p className="routes-toolbar-hint">
                  Pick a route card to customize your journey below:
                </p>
                <div className="segmented-control" aria-label="Choose trip type">
                  <button
                    type="button"
                    aria-pressed={tripType === 'One-way'}
                    className={tripType === 'One-way' ? 'selected' : ''}
                    onClick={() => setTripType('One-way')}
                  >
                    {t('routesSection.oneWay')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={tripType === 'Round trip'}
                    className={tripType === 'Round trip' ? 'selected' : ''}
                    onClick={() => setTripType('Round trip')}
                  >
                    {t('routesSection.roundTrip')}
                  </button>
                </div>
              </div>

              <div className="route-grid" style={{ marginTop: '1rem' }}>
                {routes.map((route, index) => {
                  const isSelected = index === selectedRouteIndex;
                  const displayFareINR = tripType === 'Round trip'
                    ? (route.roundTripFareINR ?? route.fareINR)
                    : (route.oneWayFareINR ?? route.fareINR);
                  return (
                    <article
                      className={`route-card route-selector-card ${isSelected ? 'is-selected-route' : ''}`}
                      key={route.slug || route.route}
                      onClick={() => handleSelectRoute(index, false)}
                    >
                      <div className="route-card-top">
                        <span className="route-card-icon"><MapPin size={17} /></span>
                        <span className={`route-card-type ${isSelected ? 'is-selected-badge' : ''}`}>
                          {isSelected ? (
                            <><CheckCircle2 size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} /> Selected Route</>
                          ) : (
                            t('routesSection.badge')
                          )}
                        </span>
                      </div>
                      <h3>{route.route}</h3>
                      <div className="route-card-meta">
                        <span><CarFront size={14} /> {t('units.distanceKm', { km: route.distanceKm })}</span>
                        <span><span className="route-clock" aria-hidden="true">◷</span> {t('units.approxHrs', { hours: route.durationHours })}</span>
                      </div>
                      <div className="route-card-bottom">
                        <div>
                          <small>{tripType === 'Round trip' ? t('routesSection.roundTripFareFrom') : t('routesSection.oneWayFareFrom')}</small>
                          <strong>{formatPrice(displayFareINR)}</strong>
                        </div>
                        <button
                          type="button"
                          className={`route-card-quote ${isSelected ? 'is-selected-btn' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectRoute(index, true);
                          }}
                        >
                          {isSelected ? (
                            <>Customize Below <ArrowDown size={14} /></>
                          ) : (
                            <>Select &amp; Customize <ArrowRight size={14} /></>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div ref={builderRef} style={{ marginTop: '2.25rem', scrollMarginTop: '108px' }}>
                <RouteTripBuilder
                  selectedRoute={selectedRoute}
                  tripType={tripType}
                  onTripTypeChange={setTripType}
                  customPickupOverride={paramPickup && selectedRouteIndex === 0 && !selectedRoute?.route?.toLowerCase().includes(paramPickup.toLowerCase()) ? paramPickup : undefined}
                  customDestinationOverride={paramDestination && selectedRouteIndex === 0 && !selectedRoute?.route?.toLowerCase().includes(paramDestination.toLowerCase()) ? paramDestination : undefined}
                  sourcePage="/book-a-ride"
                />
              </div>
            </>
          )
        ) : (
          <BookRideForm sourcePage="/book-a-ride" />
        )}
      </div>
    </section>
  );
}
