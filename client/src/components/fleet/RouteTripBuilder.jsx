import { useEffect, useState } from 'react';
import { CalendarDays, CarFront, Check, Compass, MapPin, Navigation, Route, ShieldCheck } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { useDebouncedEstimate } from '../../hooks/useDebouncedEstimate';
import { submitInquiry } from '../../services/api';
import {
  collectValidationErrors,
  validateNameField,
  validatePhoneField,
  validateRequiredText
} from '../../utils/inquiryValidation';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../common/AsyncState';
import PickupCityDropdown, { PICKUP_STATE_CITIES } from '../common/PickupCityDropdown';
import PriceWithUsd from '../common/PriceWithUsd';
import { ACCOMMODATION_STAY_OPTIONS, getAccommodationLabel } from '../../utils/customTrip';

const DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 10];

export default function RouteTripBuilder({
  selectedRoute,
  selectedFixedRoute = null,
  preferredVehicleSlug = '',
  tripType = 'One-way',
  onTripTypeChange,
  customPickupOverride,
  customDestinationOverride,
  sourcePage = '/book-a-ride'
}) {
  const { vehicles, vehiclesLoading, vehiclesError, reloadVehicles, pricingConfig } = useCatalog();
  const { formatPrice, formatUsd, currency } = useCurrency();
  const { t } = useLanguage();

  const [defaultPickup = 'Delhi', defaultDestination = 'Jaipur'] = (selectedRoute?.route || '')
    .split('→')
    .map((part) => part.trim());

  const [vehicleId, setVehicleId] = useState('');
  const [pickupCity, setPickupCity] = useState(customPickupOverride || defaultPickup);
  const [destinationCity, setDestinationCity] = useState(customDestinationOverride || defaultDestination);
  const [includeOptionalStop, setIncludeOptionalStop] = useState(false);
  const [tripDays, setTripDays] = useState(() => (tripType === 'Round trip' ? 2 : 1));
  const [accommodation, setAccommodation] = useState('No hotel required');
  const [hotelNote, setHotelNote] = useState('');
  const [customStops, setCustomStops] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (selectedFixedRoute?.slug) return;
    const [nextPickup = '', nextDestination = ''] = (selectedRoute?.route || '')
      .split('→')
      .map((part) => part.trim());
    if (nextPickup) setPickupCity(nextPickup);
    if (nextDestination) setDestinationCity(nextDestination);
    setIncludeOptionalStop(false);
    setStatus('');
  }, [selectedRoute, selectedFixedRoute]);

  useEffect(() => {
    if (!selectedFixedRoute?.slug) return;
    setPickupCity(selectedFixedRoute.from || '');
    setDestinationCity(selectedFixedRoute.to || '');
    setIncludeOptionalStop(false);
    setTripDays(1);
    setAccommodation('No hotel required');
    setStatus('');
  }, [selectedFixedRoute]);

  useEffect(() => {
    if (customPickupOverride && !selectedFixedRoute?.slug) setPickupCity(customPickupOverride);
    if (customDestinationOverride && !selectedFixedRoute?.slug) setDestinationCity(customDestinationOverride);
  }, [customPickupOverride, customDestinationOverride, selectedFixedRoute]);

  useEffect(() => {
    if (!preferredVehicleSlug || !vehicles.length) return;
    const match = vehicles.find((v) => (v.slug || v.id) === preferredVehicleSlug);
    if (match) setVehicleId(match.slug || match.id);
  }, [preferredVehicleSlug, vehicles]);

  useEffect(() => {
    setTripDays((prev) => {
      if (tripType === 'Round trip' && prev < 2) return 2;
      if (tripType === 'One-way') return 1;
      return prev;
    });
  }, [tripType]);

  useEffect(() => {
    if (vehicles.length && (!vehicleId || !vehicles.some((v) => (v.slug || v.id) === vehicleId))) {
      setVehicleId(vehicles[0].slug || vehicles[0].id);
    }
  }, [vehicles, vehicleId]);

  const activeCar = vehicles.find((car) => (car.slug || car.id) === vehicleId) || vehicles[0] || null;
  const isFixedOneWay = Boolean(selectedFixedRoute?.slug);
  const isRoundTrip = !isFixedOneWay && tripType === 'Round trip';
  const baseDistanceKm = isFixedOneWay
    ? (selectedFixedRoute.distanceKm || 150)
    : (selectedRoute?.distanceKm || 250);
  const includedDays = isRoundTrip ? 2 : 1;
  const normalizedDays = isFixedOneWay ? 1 : Math.max(includedDays, Number(tripDays) || includedDays);

  const getFixedFareForCar = (fixedRoute, car) => {
    if (!fixedRoute || !car) return 0;
    const slug = String(car.slug || car.id || car.name || '').toLowerCase();
    if (slug.includes('crysta') || slug.includes('innova')) return Number(fixedRoute.crystaINR || 0);
    if (slug.includes('ertiga') || slug.includes('suv')) return Number(fixedRoute.suvINR || 0);
    return Number(fixedRoute.sedanINR || 0);
  };

  const {
    estimate,
    loading: estimateLoading,
    error: estimateError,
    reload: reloadEstimate
  } = useDebouncedEstimate(
    isFixedOneWay
      ? {
          mode: 'fixed_one_way',
          fixedRouteSlug: selectedFixedRoute.slug,
          vehicle: activeCar?.slug || activeCar?.name || preferredVehicleSlug || 'swift-dzire'
        }
      : {
          mode: 'route',
          routeSlug: selectedRoute?.slug,
          distanceKm: baseDistanceKm,
          vehicle: activeCar?.slug || activeCar?.name,
          tripType,
          tripDays: normalizedDays,
          includeOptionalStop
        },
    { enabled: Boolean(activeCar && (isFixedOneWay ? selectedFixedRoute?.slug : (selectedRoute?.slug || baseDistanceKm))) }
  );

  if (vehiclesLoading) {
    return <LoadingSkeletonGrid count={2} columns={2} compact />;
  }

  if (vehiclesError) {
    return <ApiErrorState message={vehiclesError} onRetry={reloadVehicles} />;
  }

  if (!vehicles.length || !activeCar) {
    return <EmptyCatalogState title="No fleet vehicles available right now" />;
  }

  const extraStopKm = isFixedOneWay
    ? 0
    : (estimate?.breakdown?.stopoverKm ?? (includeOptionalStop && selectedRoute?.optionalStop ? selectedRoute.optionalStop.extraKm : 0));
  const totalBillableKm = isFixedOneWay
    ? baseDistanceKm
    : (estimate?.breakdown?.totalBillableKm ?? ((isRoundTrip ? baseDistanceKm * 2 : baseDistanceKm) + extraStopKm));
  const driverBataPerDayINR = estimate?.breakdown?.driverAllowancePerDayINR ?? pricingConfig?.driverAllowancePerDayINR ?? 300;
  const availableDays = isRoundTrip ? DAY_OPTIONS.filter((d) => d >= 2) : DAY_OPTIONS;
  const activeRouteLabel = isFixedOneWay
    ? (selectedFixedRoute.route || `${pickupCity} → ${destinationCity}`)
    : `${pickupCity || defaultPickup} → ${destinationCity || defaultDestination}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = collectValidationErrors([
      ['pickupCity', validateRequiredText(pickupCity, 'Pickup City')],
      ['destinationCity', validateRequiredText(destinationCity, 'Destination City')],
      ['name', validateNameField(name)],
      ['phone', validatePhoneField(phone)]
    ]);
    if (!check.valid) {
      setFieldErrors(check.errors);
      setStatus(check.summary);
      return;
    }
    setFieldErrors({});
    try {
      await submitInquiry({
        ...(isFixedOneWay ? { fixedRouteSlug: selectedFixedRoute.slug } : { routeSlug: selectedRoute?.slug }),
        selectedRoute: isFixedOneWay ? selectedFixedRoute.route : (selectedRoute?.route || activeRouteLabel),
        customRoute: activeRouteLabel,
        tripType: isFixedOneWay ? 'One-way' : tripType,
        distanceKm: baseDistanceKm,
        totalEstimatedKm: totalBillableKm,
        tripDays: isFixedOneWay ? 1 : normalizedDays,
        accommodation: isFixedOneWay ? 'No hotel required' : accommodation,
        includeOptionalStop: isFixedOneWay ? false : includeOptionalStop,
        enRouteStopover: isFixedOneWay
          ? 'Direct All-Inclusive One-Way Drop'
          : (includeOptionalStop && selectedRoute?.optionalStop ? selectedRoute.optionalStop.label : 'Direct Highway Transfer'),
        customStops,
        vehicle: activeCar.name,
        preferredCurrency: currency,
        pickup: hotelNote.trim() ? `${pickupCity} — ${hotelNote.trim()}` : pickupCity,
        destination: destinationCity,
        pickupDate,
        pickupTime,
        name,
        phone,
        serviceCategory: isFixedOneWay ? 'All-Inclusive One-Way Cab' : 'Outstation Route Booking',
        sourcePage
      });
      setStatus(
        isFixedOneWay
          ? `Fixed all-inclusive one-way cab inquiry sent for ${activeRouteLabel} (${activeCar.name}). Our dispatch desk will confirm your cab shortly.`
          : `Custom route inquiry sent for ${activeRouteLabel} (${tripType}, ${activeCar.name}). Our Jaipur dispatch desk will confirm your quotation shortly.`
      );
    } catch {
      setStatus('Backend offline right now — please call 7374817474 / 8561997438 or WhatsApp us.');
    }
  };

  return (
    <div className="rental-builder-shell route-builder-shell" id="route-trip-builder">
      <div className="selected-route-banner">
        <div className="selected-route-banner-left">
          <span className="selected-route-chip"><Check size={13} /> {isFixedOneWay ? 'FIXED ALL-INCLUSIVE ONE-WAY DROP' : 'SELECTED ROUTE'}</span>
          <strong>{activeRouteLabel}</strong>
        </div>
        <div className="selected-route-metrics">
          <span>
            <Navigation size={13} />{' '}
            {isFixedOneWay
              ? `${selectedFixedRoute.distanceLabel || `~${baseDistanceKm} km`} (One-Way Drop)`
              : `${totalBillableKm} km (${isRoundTrip ? 'Round Trip' : 'One-Way'})`}
          </span>
          <span>
            <Route size={13} />{' '}
            {isFixedOneWay ? 'All-Inclusive Fixed Drop' : `Est. Drive ${selectedRoute?.duration || '~5 hrs'}`}
          </span>
          <span>
            <ShieldCheck size={13} />{' '}
            {isFixedOneWay ? 'Toll, Tax, Driver & Fuel Incl.' : 'Chauffeur Included'}
          </span>
        </div>
      </div>

      <div className="rental-builder-head">
        <div>
          <span className="section-kicker">
            <Compass size={13} />{' '}
            {isFixedOneWay
              ? 'ALL-INCLUSIVE FIXED ONE-WAY DROP · NO HIDDEN CHARGES'
              : 'INTERCITY ROUTE CUSTOMIZER · HIGHWAY PRICING'}
          </span>
          <h2>{isFixedOneWay ? `Book Fixed One-Way: ${activeRouteLabel}` : `Customize Your ${activeRouteLabel} Trip`}</h2>
          <p className="muted">
            {isFixedOneWay
              ? (selectedFixedRoute.allInclusiveNote || 'Fixed point-to-point AC cab drop covering cab fare, fuel charges, driver allowance, all toll taxes & state border taxes. Parking & detours extra.')
              : `Billing follows your chosen route highway distance (${formatPrice(activeCar.ratePerKmINR)}/km · ${formatUsd(activeCar.ratePerKmINR)}/km + chauffeur highway bata), round-trip return discount, and any optional en-route sightseeing halts.`}
          </p>
        </div>

        <div className="segmented-control" aria-label="Choose selected route trip type">
          <button
            type="button"
            aria-pressed={!isRoundTrip}
            className={!isRoundTrip ? 'selected' : ''}
            onClick={() => onTripTypeChange?.('One-way')}
          >
            {t('routesSection.oneWay', 'One-way')}
          </button>
          <button
            type="button"
            aria-pressed={isRoundTrip}
            className={isRoundTrip ? 'selected' : ''}
            onClick={() => onTripTypeChange?.('Round trip')}
          >
            {t('routesSection.roundTrip', 'Round trip')}
          </button>
        </div>
      </div>

      <form className="rental-builder-grid" noValidate onSubmit={handleSubmit}>
        <div className="rental-config-panel">
          <div className="rental-step-block">
            <span className="label">1. Select Vehicle for {activeRouteLabel}</span>
            <div className="rental-car-pills" role="radiogroup" aria-label="Select route vehicle">
              {vehicles.map((car) => {
                const carSlug = car.slug || car.id;
                const isSelected = carSlug === (activeCar.slug || activeCar.id);
                const fixedTierINR = isFixedOneWay ? getFixedFareForCar(selectedFixedRoute, car) : 0;
                return (
                  <button
                    key={carSlug}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`rental-car-pill ${isSelected ? 'is-active' : ''}`}
                    onClick={() => setVehicleId(carSlug)}
                  >
                    <strong>
                      {isSelected && <Check size={13} style={{ marginRight: 4, verticalAlign: '-2px' }} />}
                      {car.name.replace('Maruti Suzuki ', '').replace('Toyota ', '')}
                    </strong>
                    <span>
                      {isFixedOneWay
                        ? `${formatPrice(fixedTierINR)} · All-Inclusive`
                        : isSelected && estimate
                          ? `${formatPrice(estimate.estimatedTotalINR)} · ${isRoundTrip ? 'Return' : 'One-Way'}`
                          : `${formatPrice(car.ratePerKmINR)}/km · ${isRoundTrip ? 'Return' : 'One-Way'}`}
                    </span>
                    <small className="pill-usd-sub">
                      {isFixedOneWay
                        ? `${formatUsd(fixedTierINR)}`
                        : isSelected && estimate
                          ? `${formatUsd(estimate.estimatedTotalINR)}`
                          : `${formatUsd(car.ratePerKmINR)}/km`}
                    </small>
                    <small>
                      {isFixedOneWay
                        ? `Toll, tax & driver incl. · ${car.passengers}`
                        : `${formatPrice(car.ratePerKmINR)}/km · ${car.passengers}`}
                    </small>
                  </button>
                );
              })}
            </div>
          </div>

          {!isFixedOneWay && selectedRoute?.optionalStop && (
            <div className="rental-chauffeur-toggle">
              <label className={`chauffeur-check-card ${includeOptionalStop ? 'is-checked' : ''}`}>
                <input
                  type="checkbox"
                  checked={includeOptionalStop}
                  onChange={(e) => setIncludeOptionalStop(e.target.checked)}
                />
                <div className="chauffeur-check-copy">
                  <div className="chauffeur-check-title">
                    <strong>Add Sightseeing Stopover: {selectedRoute.optionalStop.label}</strong>
                    <span className="chauffeur-status-pill">
                      {includeOptionalStop
                        ? `Added · +${selectedRoute.optionalStop.extraKm} km`
                        : `Optional · +${selectedRoute.optionalStop.extraKm} km`}
                    </span>
                  </div>
                  <p>
                    {includeOptionalStop
                      ? 'En-route sightseeing detour added cleanly to your highway route itinerary and mileage quote.'
                      : 'Travel point-to-point directly, or check this box to include this curated heritage sightseeing halt en route.'}
                  </p>
                </div>
              </label>
            </div>
          )}

          {isFixedOneWay ? (
            <div className="route-days-box oneway-builder-terms-box" style={{ background: '#fbf7ee', borderColor: 'rgba(200, 164, 93, 0.5)' }}>
              <div className="rental-meter-head">
                <label className="label"><ShieldCheck size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />All-Inclusive Fixed One-Way Cabs &amp; Terms ({selectedFixedRoute.route})</label>
                <strong>No Hidden Charges</strong>
              </div>
              <div className="oneway-cab-tiers" style={{ marginBottom: '0.65rem' }}>
                {[
                  { key: 'sedan', vehicleSlug: 'swift-dzire', label: 'Sedan (Dzire / Etios)', priceINR: selectedFixedRoute.sedanINR },
                  { key: 'suv', vehicleSlug: 'maruti-ertiga', label: 'SUV (Maruti Ertiga)', priceINR: selectedFixedRoute.suvINR },
                  { key: 'crysta', vehicleSlug: 'innova-crysta', label: 'Innova Crysta', priceINR: selectedFixedRoute.crystaINR }
                ].map((tier) => {
                  const isActiveTier =
                    tier.vehicleSlug === (activeCar?.slug || activeCar?.id) ||
                    (tier.key === 'sedan' && ['swift-dzire', 'toyota-etios'].includes(activeCar?.slug || activeCar?.id));
                  return (
                    <button
                      key={tier.key}
                      type="button"
                      className={`oneway-tier-btn ${isActiveTier ? 'is-active' : ''}`}
                      onClick={() => setVehicleId(tier.vehicleSlug)}
                    >
                      <span className="oneway-tier-name">{tier.label}</span>
                      <PriceWithUsd amount={tier.priceINR} className="price-dual-right" />
                    </button>
                  );
                })}
              </div>
              <ul className="oneway-terms-list" style={{ gridTemplateColumns: '1fr', gap: '0.35rem' }}>
                <li>
                  <span><strong>Included:</strong> Cab fare, fuel charges, driver allowance, all toll taxes, and state border taxes.</span>
                </li>
                <li>
                  <span><strong>Excluded:</strong> Airport/railway station parking charges and any extra detour or sightseeing stops.</span>
                </li>
                <li>
                  <span><strong>Pickup &amp; Drop:</strong> {selectedFixedRoute.pickupScope || 'Single pickup from city limits to single drop within destination city limits.'}</span>
                </li>
                <li>
                  <span><strong>Note:</strong> Rates may vary during peak seasons, long weekends, or major festivals.</span>
                </li>
              </ul>
            </div>
          ) : (
            <div className="route-days-box">
            <div className="rental-meter-head">
              <label className="label"><CalendarDays size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />2. Journey Duration (For Sightseeing / Overnight Halts)</label>
              <strong>{normalizedDays} {normalizedDays === 1 ? 'Day (Highway Drop)' : 'Days Itinerary'}</strong>
            </div>
            <div className="rental-preset-row">
              {availableDays.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`rental-preset-btn ${normalizedDays === d ? 'is-active' : ''}`}
                  onClick={() => setTripDays(d)}
                >
                  {d === 1 ? '1 Day' : `${d}D / ${d - 1}N`}
                </button>
              ))}
            </div>
            <div className="form-group" style={{ marginTop: '0.65rem', marginBottom: '0.35rem' }}>
              <label className="label" htmlFor="route-stay-select">Hotel / Accommodation Stay (Optional)</label>
              <select
                id="route-stay-select"
                className="select"
                value={accommodation}
                onChange={(e) => setAccommodation(e.target.value)}
              >
                {ACCOMMODATION_STAY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <small className="rental-rate-note">
              Includes highway chauffeur allowance ({formatPrice(driverBataPerDayINR)} / {formatUsd(driverBataPerDayINR)} per day extra beyond {includedDays} {includedDays === 1 ? 'day' : 'days'}).
            </small>
          </div>
          )}

          <div className="grid-2" style={{ marginTop: '0.9rem' }}>
            <div className="form-group">
              <label className="label" htmlFor="route-pickup-city">Pickup City (From) *</label>
              <PickupCityDropdown
                id="route-pickup-city"
                required
                groups={PICKUP_STATE_CITIES}
                displayMode="city"
                allowStateSelection={false}
                inputClassName={fieldErrors.pickupCity ? 'is-invalid' : ''}
                placeholder="Select State → Pickup City (e.g. Rajasthan → Jaipur, Jaisalmer...)"
                value={pickupCity}
                onChange={(nextVal) => {
                  setPickupCity(nextVal);
                  if (fieldErrors.pickupCity) setFieldErrors((prev) => ({ ...prev, pickupCity: '' }));
                }}
                ariaLabel="Pickup City"
              />
              {fieldErrors.pickupCity && <span className="field-error-msg">{fieldErrors.pickupCity}</span>}
            </div>
            <div className="form-group">
              <label className="label" htmlFor="route-destination-city">Destination City *</label>
              <input
                id="route-destination-city"
                required
                className={`input ${fieldErrors.destinationCity ? 'is-invalid' : ''}`}
                value={destinationCity}
                onChange={(e) => {
                  setDestinationCity(e.target.value);
                  if (fieldErrors.destinationCity) setFieldErrors((prev) => ({ ...prev, destinationCity: '' }));
                }}
              />
              {fieldErrors.destinationCity && <span className="field-error-msg">{fieldErrors.destinationCity}</span>}
            </div>
          </div>

          <div className="grid-3" style={{ gap: '0.75rem' }}>
            <div className="form-group">
              <label className="label" htmlFor="route-hotel-pickup">Pickup Hotel / Airport / Area</label>
              <input
                id="route-hotel-pickup"
                className="input"
                placeholder={`Landmark or hotel in ${pickupCity || 'city'}`}
                value={hotelNote}
                onChange={(e) => setHotelNote(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="route-date">Pickup Date</label>
              <input
                id="route-date"
                type="date"
                className="input"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="route-time">Pickup Time</label>
              <input
                id="route-time"
                type="time"
                className="input"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="label" htmlFor="route-custom-stops">Extra Stops / Sightseeing Notes (Optional)</label>
            <input
              id="route-custom-stops"
              className="input"
              placeholder="e.g., Sunrise monument halt, lunch stop, or specific hotel drop"
              value={customStops}
              onChange={(e) => setCustomStops(e.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="label" htmlFor="route-guest-name">Your Name *</label>
              <input
                id="route-guest-name"
                required
                className={`input ${fieldErrors.name ? 'is-invalid' : ''}`}
                placeholder="Full name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                }}
              />
              {fieldErrors.name && <span className="field-error-msg">{fieldErrors.name}</span>}
            </div>
            <div className="form-group">
              <label className="label" htmlFor="route-guest-phone">Phone / WhatsApp (10 digits) *</label>
              <input
                id="route-guest-phone"
                type="tel"
                inputMode="numeric"
                required
                className={`input ${fieldErrors.phone ? 'is-invalid' : ''}`}
                placeholder="10-digit mobile (e.g. 9876543210)"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
                }}
              />
              {fieldErrors.phone && <span className="field-error-msg">{fieldErrors.phone}</span>}
            </div>
          </div>
          {Object.values(fieldErrors).some(Boolean) && status && (
            <div className="form-validation-banner" role="alert">{status}</div>
          )}
        </div>

        <aside className="rental-quote-summary">
          <div className="rental-quote-top">
            <span className="rental-quote-kicker"><MapPin size={14} /> {isFixedOneWay ? 'FIXED ONE-WAY BILLING SUMMARY' : 'ROUTE BILLING SUMMARY'}</span>
            <h3>{activeRouteLabel}</h3>
            <p>
              <CarFront size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              {activeCar.name} · {activeCar.passengers} · {isFixedOneWay ? 'Fixed One-Way Drop' : tripType}
              {!isFixedOneWay && accommodation !== 'No hotel required' ? ` · ${getAccommodationLabel(accommodation)}` : ''}
            </p>
          </div>

          {estimateError ? (
            <ApiErrorState message={estimateError} onRetry={reloadEstimate} />
          ) : (
            <>
              <dl className="rental-breakdown-list">
                {isFixedOneWay ? (
                  <>
                    <div>
                      <dt>
                        Fixed All-Inclusive Drop ({activeCar.name})
                        <small>{selectedFixedRoute.distanceLabel || `~${baseDistanceKm} km`} · AC Cab</small>
                      </dt>
                      <dd>{estimateLoading || !estimate ? 'Calculating…' : <PriceWithUsd amount={estimate.baseINR} className="price-dual-dark price-dual-right" />}</dd>
                    </div>
                    <div>
                      <dt>
                        Fuel, Toll Tax, Driver &amp; State Taxes
                        <small>All-inclusive point-to-point drop</small>
                      </dt>
                      <dd>
                        <div className="rental-waived-stack">
                          <span>Included ({formatPrice(0)})</span>
                          <small className="price-dual-usd-dark">{formatUsd(0)}</small>
                        </div>
                      </dd>
                    </div>
                    <div>
                      <dt>Convenience Fee</dt>
                      <dd>
                        <div className="rental-waived-stack">
                          <span className="rental-waived-fee">
                            <del>{formatPrice(299)}</del>
                            <span>Free ({formatPrice(0)})</span>
                          </span>
                          <small className="price-dual-usd-dark"><del>{formatUsd(299)}</del> · {formatUsd(0)}</small>
                        </div>
                      </dd>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <dt>
                        Route Highway Distance Fare
                        <small>
                          {isRoundTrip
                            ? `${baseDistanceKm} km return package (${formatPrice(activeCar.ratePerKmINR)}/km)`
                            : `${baseDistanceKm} km × ${formatPrice(activeCar.ratePerKmINR)}/km`}
                        </small>
                      </dt>
                      <dd>{estimateLoading || !estimate ? 'Calculating…' : <PriceWithUsd amount={estimate.baseINR} className="price-dual-dark price-dual-right" />}</dd>
                    </div>
                    <div>
                      <dt>
                        Chauffeur Highway Allowance
                        <small>{normalizedDays} {normalizedDays === 1 ? 'day' : 'days'} highway bata</small>
                      </dt>
                      <dd>{estimateLoading || !estimate ? 'Calculating…' : <PriceWithUsd amount={estimate.driverAllowanceINR} className="price-dual-dark price-dual-right" />}</dd>
                    </div>
                    <div>
                      <dt>
                        En-Route Sightseeing Add-on
                        <small>{extraStopKm > 0 && selectedRoute?.optionalStop ? `${selectedRoute.optionalStop.label} (+${extraStopKm} km)` : 'Direct highway transfer'}</small>
                      </dt>
                      <dd>{estimateLoading || !estimate ? 'Calculating…' : <PriceWithUsd amount={estimate.extrasINR} className="price-dual-dark price-dual-right" />}</dd>
                    </div>
                    <div>
                      <dt>Convenience Fee</dt>
                      <dd>
                        <div className="rental-waived-stack">
                          <span className="rental-waived-fee">
                            <del>{formatPrice(299)}</del>
                            <span>Free ({formatPrice(0)})</span>
                          </span>
                          <small className="price-dual-usd-dark"><del>{formatUsd(299)}</del> · {formatUsd(0)}</small>
                        </div>
                      </dd>
                    </div>
                  </>
                )}
                {estimate && estimate.gstINR > 0 && (
                  <div>
                    <dt>
                      GST ({estimate.gstRatePercent}%)
                    </dt>
                    <dd><PriceWithUsd amount={estimate.gstINR} className="price-dual-dark price-dual-right" /></dd>
                  </div>
                )}
              </dl>

              <div className="rental-quote-total">
                <span>
                  {isFixedOneWay
                    ? `All-Inclusive One-Way Fare (${selectedFixedRoute.distanceLabel || `~${baseDistanceKm} km`})`
                    : `Estimated ${tripType} Route Fare (${normalizedDays}D · ~${totalBillableKm} km)`}
                </span>
                {estimateLoading || !estimate ? (
                  <strong>Calculating…</strong>
                ) : (
                  <PriceWithUsd amount={estimate.estimatedTotalINR} className="price-dual-dark-total" />
                )}
                <small>
                  {isFixedOneWay
                    ? `${selectedFixedRoute.pickupScope || 'Single pickup from city limits to single drop within destination city limits.'} Airport/railway station parking & extra detours excluded; peak season/festival surges may vary.`
                    : 'Intercity route billing by distance & highway days. State border permits, FASTag tolls & parking billed transparently at actuals.'}
                </small>
              </div>
            </>
          )}

          <button type="submit" className="btn btn-accent" style={{ width: '100%' }}>
            Confirm {activeRouteLabel} Route
          </button>
          {status && <p className="rental-submit-msg">{status}</p>}
        </aside>
      </form>
    </div>
  );
}
