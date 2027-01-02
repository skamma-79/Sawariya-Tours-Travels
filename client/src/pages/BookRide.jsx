import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowRight, CarFront, CheckCircle2, MapPin, Navigation } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import PageBreadcrumb from '../components/common/PageBreadcrumb';
import { buildBreadcrumbListSchema, resolveAbsoluteUrl, TRAVEL_AGENCY_ID, updatePageMeta } from '../utils/seo';
import PriceWithUsd from '../components/common/PriceWithUsd';
import BookRideForm from '../components/fleet/BookRideForm';
import CorporateTravelShowcase from '../components/fleet/CorporateTravelShowcase';
import OutstationRouteFilter, { mergeOutstationRoutes, useRouteCustomization } from '../components/fleet/OutstationRouteFilter';
import RouteTripBuilder from '../components/fleet/RouteTripBuilder';

const matchRouteFromParams = (routes, routeSlugParam, pickupParam, destParam) => {
  if (!routes.length) return { matched: null, hasExactMatch: false };
  if (routeSlugParam) {
    const bySlug = routes.find((item) => item.slug === routeSlugParam || item.fixedRouteSlug === routeSlugParam);
    if (bySlug) return { matched: bySlug, hasExactMatch: true };
  }
  const p = (pickupParam || '').trim().toLowerCase();
  const d = (destParam || '').trim().toLowerCase();
  if (!p && !d) return { matched: routes[0], hasExactMatch: false };

  const exact = routes.find((item) => {
    const rPick = (item.from || item.route.split('→')[0] || '').trim().toLowerCase();
    const rDest = (item.to || item.route.split('→')[1] || '').trim().toLowerCase();
    const pickOk = !p || rPick.includes(p) || p.includes(rPick);
    const destOk = !d || rDest.includes(d) || d.includes(rDest);
    return pickOk && destOk;
  });
  return exact ? { matched: exact, hasExactMatch: true } : { matched: routes[0], hasExactMatch: false };
};

export default function BookRide() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { routes, routesLoading, routesError, reloadRoutes, oneWayFares } = useCatalog();
  const { formatPrice } = useCurrency();
  const { language, t } = useLanguage();
  const builderRef = useRef(null);
  const lastAppliedQueryRef = useRef('');

  const paramRouteSlug = searchParams.get('route') || '';
  const paramFixedRoute = searchParams.get('fixedRoute') || '';
  const paramVehicle = searchParams.get('vehicle') || '';
  const paramPickup = searchParams.get('pickup') || '';
  const paramDestination = searchParams.get('destination') || '';

  const [mode, setMode] = useState(() => (searchParams.get('mode') === 'city' ? 'city' : 'routes'));
  const [tripType, setTripType] = useState(() =>
    !paramFixedRoute && searchParams.get('tripType') === 'Round trip' ? 'Round trip' : 'One-way'
  );
  const [pickupFilter, setPickupFilter] = useState('');
  const [selectedRouteSlug, setSelectedRouteSlug] = useState('');
  const [selectedFixedSlug, setSelectedFixedSlug] = useState(paramFixedRoute);
  const [selectedVehicleSlug, setSelectedVehicleSlug] = useState(paramVehicle);
  const [unmatchedOverrides, setUnmatchedOverrides] = useState({ pickup: '', destination: '' });
  const hashScrolledRef = useRef('');

  const unifiedRoutes = mergeOutstationRoutes(routes, oneWayFares);

  const {
    orderedRoutes,
    filteredRoutes,
    pickupCityToken
  } = useRouteCustomization(unifiedRoutes, pickupFilter);

  const searchKey = searchParams.toString();

  useEffect(() => {
    const sampleRoutes = (routes || []).slice(0, 10).map((item) => {
      const fareValue = item.oneWayFareINR ?? item.fareINR;
      return {
        '@type': 'Offer',
        name: item.route,
        ...(Number.isFinite(Number(fareValue)) && Number(fareValue) > 0
          ? { priceCurrency: 'INR', price: Number(fareValue) }
          : {})
      };
    });

    updatePageMeta({
      title: language === 'en'
        ? 'Jaipur Taxi Service & Outstation Cab Fares | Sawariya'
        : `${mode === 'routes' ? t('routesSection.title') : t('pages.bookRideTitle')} | Sawariya Travels`,
      description: language === 'en'
        ? 'Book reliable Jaipur taxi service & one-way cabs: Delhi to Agra ₹3,399, Delhi to Jaipur ₹3,499, Jaipur to Udaipur ₹5,399. Fixed AC chauffeur tariffs.'
        : 'Book private outstation cabs and fixed one-way drops across Delhi, Rajasthan and Uttar Pradesh.',
      canonicalPath: '/book-a-ride',
      robots: 'index, follow',
      image: '/images/fleet/toyota-etios-dashboard.webp',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema([
            { name: 'Home', path: '/' },
            { name: 'Routes & Book a Ride', path: '/book-a-ride' }
          ]),
          {
            '@type': 'Service',
            name: 'Intercity & Outstation Private Cab Service India',
            serviceType: 'TaxiService',
            url: resolveAbsoluteUrl('/book-a-ride'),
            provider: { '@id': TRAVEL_AGENCY_ID },
            areaServed: ['Delhi / NCR', 'Uttar Pradesh', 'Rajasthan', 'Haryana', 'India'],
            hasOfferCatalog: {
              '@type': 'OfferCatalog',
              name: 'Popular Outstation & One-Way Routes',
              itemListElement: sampleRoutes
            }
          }
        ].filter(Boolean)
      }
    });
  }, [routes, language, mode, t]);

  useEffect(() => {
    if (paramFixedRoute && !oneWayFares.length) {
      return;
    }
    if (!paramFixedRoute && !orderedRoutes.length && (paramRouteSlug || paramPickup || paramDestination)) {
      return;
    }
    if (lastAppliedQueryRef.current === searchKey) return;
    lastAppliedQueryRef.current = searchKey;

    const paramMode = searchParams.get('mode');
    const paramTripType = searchParams.get('tripType');
    if (paramFixedRoute) {
      setMode('routes');
      setTripType('One-way');
      setSelectedFixedSlug(paramFixedRoute);
      if (paramVehicle) setSelectedVehicleSlug(paramVehicle);
      setUnmatchedOverrides({ pickup: '', destination: '' });
      return;
    }

    setSelectedFixedSlug('');
    if (paramVehicle) setSelectedVehicleSlug(paramVehicle);
    if (paramTripType === 'Round trip' || paramTripType === 'One-way') {
      setTripType(paramTripType);
    }
    if (paramMode === 'city') {
      setMode('city');
      setUnmatchedOverrides({ pickup: '', destination: '' });
    } else if (orderedRoutes.length && (paramRouteSlug || paramPickup || paramDestination)) {
      setMode('routes');
      const { matched, hasExactMatch } = matchRouteFromParams(orderedRoutes, paramRouteSlug, paramPickup, paramDestination);
      if (matched?.slug) setSelectedRouteSlug(matched.slug);
      setUnmatchedOverrides(
        !hasExactMatch && (paramPickup || paramDestination)
          ? { pickup: paramPickup, destination: paramDestination }
          : { pickup: '', destination: '' }
      );
    }
  }, [searchKey, searchParams, orderedRoutes, oneWayFares, paramRouteSlug, paramFixedRoute, paramVehicle, paramPickup, paramDestination]);

  useEffect(() => {
    if (!filteredRoutes.length) return;
    if (!selectedRouteSlug || !filteredRoutes.some((r) => r.slug === selectedRouteSlug)) {
      setSelectedRouteSlug(filteredRoutes[0].slug);
    }
  }, [filteredRoutes, selectedRouteSlug]);

  const selectedRoute = filteredRoutes.find((r) => r.slug === selectedRouteSlug) || filteredRoutes[0] || orderedRoutes[0] || null;
  const selectedFixedRoute = (oneWayFares || []).find((r) => r.slug === selectedFixedSlug) || null;
  const routeBuilderRoute = selectedFixedRoute
    ? {
        slug: !selectedRoute?.isFixedOnly ? selectedRoute?.slug : undefined,
        route: selectedFixedRoute.route,
        from: selectedFixedRoute.from,
        to: selectedFixedRoute.to,
        distanceKm: selectedFixedRoute.distanceKm,
        duration: selectedRoute?.duration || selectedFixedRoute.durationLabel,
        durationLabel: selectedFixedRoute.durationLabel || selectedRoute?.durationLabel || selectedRoute?.duration,
        estimatedDuration: selectedFixedRoute.durationLabel || selectedRoute?.estimatedDuration || selectedRoute?.durationLabel
      }
    : selectedRoute;

  useEffect(() => {
    if (!selectedFixedRoute?.slug) return;
    if (typeof window !== 'undefined' && window.location.hash === '#route-trip-builder' && hashScrolledRef.current !== searchKey) {
      hashScrolledRef.current = searchKey;
      window.setTimeout(() => {
        builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }, [selectedFixedRoute, searchKey]);

  const handleSelectRoute = (routeSlug, scrollDown = true) => {
    setSelectedFixedSlug('');
    setSelectedRouteSlug(routeSlug);
    setUnmatchedOverrides({ pickup: '', destination: '' });
    setMode('routes');

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('route', routeSlug);
    nextParams.delete('fixedRoute');
    nextParams.delete('vehicle');
    nextParams.delete('pickup');
    nextParams.delete('destination');
    nextParams.delete('tripCategory');
    nextParams.delete('state');
    nextParams.delete('mode');
    lastAppliedQueryRef.current = nextParams.toString();
    setSearchParams(nextParams, { replace: true });

    if (scrollDown) {
      window.setTimeout(() => {
        builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const handleSelectFixedRoute = (fixedSlug, vehicleSlug = '', scrollDown = true) => {
    setSelectedFixedSlug(fixedSlug);
    if (vehicleSlug) setSelectedVehicleSlug(vehicleSlug);
    setTripType('One-way');
    setUnmatchedOverrides({ pickup: '', destination: '' });
    setMode('routes');

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('fixedRoute', fixedSlug);
    if (vehicleSlug) {
      nextParams.set('vehicle', vehicleSlug);
    } else {
      nextParams.delete('vehicle');
    }
    nextParams.delete('route');
    nextParams.delete('pickup');
    nextParams.delete('destination');
    nextParams.delete('tripCategory');
    nextParams.delete('state');
    nextParams.delete('mode');
    lastAppliedQueryRef.current = nextParams.toString();
    setSearchParams(nextParams, { replace: true });

    if (scrollDown) {
      window.setTimeout(() => {
        builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const handleTripTypeChange = (nextType) => {
    setTripType(nextType);
    if (nextType === 'Round trip' && selectedFixedSlug) {
      setSelectedFixedSlug('');
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('fixedRoute');
      nextParams.delete('vehicle');
      lastAppliedQueryRef.current = nextParams.toString();
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleVehicleChange = (nextVehicleSlug) => {
    setSelectedVehicleSlug(nextVehicleSlug);
    if (selectedFixedSlug) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set('vehicle', nextVehicleSlug);
      lastAppliedQueryRef.current = nextParams.toString();
      setSearchParams(nextParams, { replace: true });
    }
  };

  return (
    <>
      <section className="section book-ride-intro-section">
        <div className="container">
          <PageBreadcrumb items={[{ name: 'Home', path: '/' }, { name: 'Routes & Book a Ride', path: '/book-a-ride' }]} />
          <div className="book-ride-mode-head" style={{ marginBottom: 0 }}>
            <div>
              <span className="section-kicker">{t('routesSection.kicker')}</span>
              <h1>
                {language === 'en'
                  ? (mode === 'routes'
                    ? 'Jaipur Taxi Service & Outstation One-Way Cab Booking'
                    : 'Book a Private City or Intercity Chauffeur Cab')
                  : (mode === 'routes' ? t('routesSection.title') : t('pages.bookRideTitle'))}
              </h1>
              <p className="muted">
                {mode === 'routes'
                  ? 'Book transparent one-way drops or round-trip highway cabs from Jaipur, Delhi / NCR, IGI Airport, Agra, and Haryana. Lock in fixed all-inclusive sedan fares — Delhi to Agra at ₹3,399, Delhi to Jaipur at ₹3,499, Jaipur to Ajmer ₹2,299, Jaipur to Udaipur ₹5,399, or Jaipur to Jaisalmer ₹7,499 — with toll, state tax, fuel, and private chauffeur included.'
                  : 'Select your pickup state, destination city, and preferred private AC car for direct point-to-point city or highway transfers.'}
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
        </div>
      </section>

      <CorporateTravelShowcase />

      <section className="section book-ride-routes-body">
        <div className="container">
          {mode === 'routes' ? (
          routesLoading && routes.length === 0 ? (
            <LoadingSkeletonGrid count={6} columns={3} compact />
          ) : routesError && routes.length === 0 ? (
            <ApiErrorState message={routesError} onRetry={reloadRoutes} />
          ) : routes.length === 0 ? (
            <EmptyCatalogState title="No outstation routes available right now" />
          ) : (
            <>
              <div className="section-header" style={{ marginBottom: '1rem' }}>
                <div>
                  <span className="section-kicker">— &nbsp; TRANSPARENT HIGHWAY TARIFFS · CHAUFFEUR INCLUDED</span>
                  <h2>Intercity Routes &amp; Point-to-Point Cab Fares</h2>
                  <p className="muted">
                    Select any corridor below to inspect one-way drop pricing or round-trip estimates across Swift Dzire, Etios, Ertiga, and Innova Crysta vehicles.
                  </p>
                </div>
              </div>

              <OutstationRouteFilter
                tripType={tripType}
                onTripTypeChange={handleTripTypeChange}
                routes={unifiedRoutes}
                selectedPickup={pickupFilter}
                onPickupChange={setPickupFilter}
                matchCount={filteredRoutes.length}
              />

              {filteredRoutes.length ? (
                <div className="route-grid" style={{ marginTop: '1rem' }}>
                  {filteredRoutes.map((route) => {
                    const activeFixedSpec = tripType === 'One-way' ? route.fixedFareSpec : null;
                    const isSelected = activeFixedSpec?.slug
                      ? (selectedFixedSlug === activeFixedSpec.slug || (!selectedFixedSlug && route.slug === selectedRoute?.slug))
                      : (!selectedFixedSlug && route.slug === selectedRoute?.slug);
                    const displayFareINR = tripType === 'Round trip'
                      ? (route.roundTripFareINR ?? route.fareINR)
                      : (activeFixedSpec ? activeFixedSpec.sedanINR : (route.oneWayFareINR ?? route.fareINR));

                    const onCardClick = (scrollDown) => {
                      if (activeFixedSpec?.slug) {
                        setSelectedRouteSlug(route.slug);
                        handleSelectFixedRoute(activeFixedSpec.slug, selectedVehicleSlug || 'swift-dzire', scrollDown);
                      } else {
                        handleSelectRoute(route.slug, scrollDown);
                      }
                    };

                    return (
                      <article
                        className={`route-card route-selector-card ${isSelected ? 'is-selected-route' : ''}`}
                        key={route.slug || route.route}
                        onClick={() => onCardClick(false)}
                      >
                        <div className="route-card-top">
                          <span className="route-card-icon"><MapPin size={17} /></span>
                          <span className={`route-card-type ${isSelected ? 'is-selected-badge' : ''}`}>
                            {isSelected ? (
                              <><CheckCircle2 size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} /> Selected Route</>
                            ) : activeFixedSpec ? (
                              'ALL-INCLUSIVE ONE-WAY'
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
                            <small>{tripType === 'Round trip' ? t('routesSection.roundTripFareFrom') : (activeFixedSpec ? 'Fixed one-way sedan fare' : t('routesSection.oneWayFareFrom'))}</small>
                            <PriceWithUsd amount={displayFareINR} />
                          </div>
                          <button
                            type="button"
                            className={`route-card-quote ${isSelected ? 'is-selected-btn' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onCardClick(true);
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
              ) : (
                <div className="route-grid" style={{ marginTop: '1rem' }}>
                  <article className="route-card route-selector-card is-selected-route">
                    <div className="route-card-top">
                      <span className="route-card-icon"><MapPin size={17} /></span>
                      <span className="route-card-type is-selected-badge">
                        <CheckCircle2 size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} /> Custom Route Ready
                      </span>
                    </div>
                    <h3>{pickupCityToken || 'Your Pickup'} → Your Destination</h3>
                    <div className="route-card-meta">
                      <span><CarFront size={14} /> Custom intercity route</span>
                      <span>{tripType}</span>
                    </div>
                    <div className="route-card-bottom">
                      <div>
                        <small>Status</small>
                        <strong>Customize in Builder Below</strong>
                      </div>
                      <button
                        type="button"
                        className="route-card-quote is-selected-btn"
                        onClick={() => builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      >
                        Customize Below <ArrowDown size={14} />
                      </button>
                    </div>
                  </article>
                </div>
              )}

              <div ref={builderRef} id="route-trip-builder" style={{ marginTop: '2.25rem', scrollMarginTop: '108px' }}>
                <RouteTripBuilder
                  selectedRoute={routeBuilderRoute}
                  selectedFixedRoute={selectedFixedRoute}
                  preferredVehicleSlug={selectedVehicleSlug}
                  onVehicleChange={handleVehicleChange}
                  tripType={tripType}
                  onTripTypeChange={handleTripTypeChange}
                  customPickupOverride={filteredRoutes.length === 0 ? pickupCityToken : (unmatchedOverrides.pickup || undefined)}
                  customDestinationOverride={filteredRoutes.length === 0 ? undefined : (unmatchedOverrides.destination || undefined)}
                  sourcePage="/book-a-ride"
                />
              </div>
            </>
          )
        ) : (
          <BookRideForm sourcePage="/book-a-ride" />
        )}

          <aside className="city-stay-box" style={{ marginTop: '2.5rem' }}>
            <div>
              <span className="section-kicker">— &nbsp; FLEET OPTIONS &amp; DESTINATION PLANNING</span>
              <h2>Compare Local Chauffeur Rentals &amp; State Travel Guides</h2>
              <p className="muted">
                Need an intra-city hourly package (6h/60km to 12h+) instead of a highway transfer, or planning a multi-day circuit with hotels? Explore our fleet specs, state destination guides, and booking terms.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <Link to="/fleet" className="btn btn-primary">Compare Chauffeur Fleet</Link>
              <Link to="/explore" className="btn btn-outline">Explore Destinations</Link>
              <Link to="/packages" className="btn btn-outline">Browse Tour Packages</Link>
              <Link to="/custom-trip" className="btn btn-outline">Custom Trip Builder</Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
