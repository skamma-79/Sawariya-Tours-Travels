import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CarFront, Check, Clock, Gauge, ShieldCheck, UserCheck } from 'lucide-react';
import { findDestinationCity, findDestinationState } from '../../utils/customTrip';
import { useCatalog } from '../../context/CatalogContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useDebouncedEstimate } from '../../hooks/useDebouncedEstimate';
import { submitInquiry } from '../../services/api';
import {
  collectValidationErrors,
  validateNameField,
  validatePhoneField,
  validateRequiredText
} from '../../utils/inquiryValidation';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../common/AsyncState';

const HOUR_PRESETS = [6, 8, 10, 12, 14, 15, 18, 24];
const KM_PRESETS = [60, 80, 100, 120];

const RENTAL_SHORT_TIERS = [
  { maxExclusiveHours: 8, baseHours: 6, baseKm: 60, isShortTier: true },
  { maxExclusiveHours: 10, baseHours: 8, baseKm: 80, isShortTier: true },
  { maxExclusiveHours: 12, baseHours: 10, baseKm: 100, isShortTier: true }
];

function resolveLocalRentalPackageSpec(hours) {
  const safeHours = Math.max(6, Math.round(Number(hours) || 12));
  for (const tier of RENTAL_SHORT_TIERS) {
    if (safeHours < tier.maxExclusiveHours) {
      return { baseHours: tier.baseHours, baseKm: tier.baseKm, isShortTier: tier.isShortTier };
    }
  }
  return { baseHours: 12, baseKm: 80, isShortTier: false };
}

const resolveVehicleId = (param, vehicles) => {
  if (!param || !vehicles.length) return null;
  const normalized = param.trim().toLowerCase();
  const match = vehicles.find(
    (car) =>
      (car.slug || car.id || '').toLowerCase() === normalized ||
      car.name.toLowerCase() === normalized
  );
  return match ? (match.slug || match.id) : null;
};

export default function CarRentalBuilder({
  sourcePage = '/fleet',
  selectedVehicleId,
  onSelectVehicleId
}) {
  const [searchParams] = useSearchParams();
  const {
    vehicles,
    vehiclesLoading,
    vehiclesError,
    reloadVehicles,
    rideStates,
    allCities
  } = useCatalog();
  const { formatPrice, currency } = useCurrency();

  const initialCityMatch = useMemo(
    () => findDestinationCity(allCities, searchParams.get('city') || searchParams.get('pickup')),
    [allCities, searchParams]
  );
  const initialStateMatch = useMemo(
    () => findDestinationState(rideStates, searchParams.get('state')),
    [rideStates, searchParams]
  );

  const [selectedState, setSelectedState] = useState('delhi');

  const [vehicleId, setVehicleId] = useState(() => selectedVehicleId || '');

  const [hours, setHours] = useState(6);
  const [kilometers, setKilometers] = useState(60);
  const lastSyncedVehicleRef = useRef('');
  const [pickupCity, setPickupCity] = useState(() => searchParams.get('city') || searchParams.get('pickup') || 'New Delhi');
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (selectedVehicleId && selectedVehicleId !== vehicleId) {
      setVehicleId(selectedVehicleId);
    }
  }, [selectedVehicleId, vehicleId]);

  useEffect(() => {
    if (!vehicles.length) return;
    const paramVehicle = resolveVehicleId(searchParams.get('vehicle'), vehicles);
    if (paramVehicle) {
      setVehicleId(paramVehicle);
    } else if (!vehicleId || !vehicles.some((v) => (v.slug || v.id) === vehicleId)) {
      setVehicleId(vehicles[0].slug || vehicles[0].id);
    }
  }, [searchParams, vehicles, vehicleId]);

  useEffect(() => {
    const paramState = initialStateMatch;
    const paramCity = initialCityMatch;

    if (paramState) {
      setSelectedState(paramState.slug);
      if (paramState.cities?.[0]) setPickupCity(paramState.cities[0].name);
    } else if (paramCity) {
      setSelectedState(paramCity.stateSlug);
      setPickupCity(paramCity.name);
    } else if (rideStates.length && !rideStates.some((st) => st.slug === selectedState)) {
      const preferredState = rideStates.find((st) => st.slug === 'delhi') || rideStates[0];
      setSelectedState(preferredState.slug);
      if (preferredState.cities?.[0]) setPickupCity(preferredState.cities[0].name);
    }
  }, [searchParams, initialStateMatch, initialCityMatch, rideStates, selectedState]);

  const selectedVehicleObj = !vehiclesLoading && !vehiclesError && vehicles.length
    ? (vehicles.find((car) => (car.slug || car.id) === vehicleId) || vehicles[0])
    : null;

  useEffect(() => {
    if (!selectedVehicleObj) return;
    const slug = selectedVehicleObj.slug || selectedVehicleObj.id;
    if (lastSyncedVehicleRef.current !== slug) {
      lastSyncedVehicleRef.current = slug;
      const nextHrs = Number(selectedVehicleObj.basePackageHours) || 12;
      const nextKm = Number(selectedVehicleObj.basePackageKm) || 80;
      setHours(nextHrs);
      setKilometers(nextKm);
    }
  }, [selectedVehicleObj]);

  const fixedBaseHours = Number(selectedVehicleObj?.basePackageHours) || 0;
  const fixedBaseKm = Number(selectedVehicleObj?.basePackageKm) || 0;
  const hasFixedBasePack = fixedBaseHours > 0 && fixedBaseKm > 0;

  const normalizedHours = Math.max(fixedBaseHours || 6, Math.min(24, Number(hours) || (fixedBaseHours || 12)));
  const packageSpec = useMemo(() => {
    if (hasFixedBasePack) {
      return {
        baseHours: fixedBaseHours,
        baseKm: fixedBaseKm,
        isShortTier: false,
        isFixedVehicleBase: true
      };
    }
    return resolveLocalRentalPackageSpec(normalizedHours);
  }, [hasFixedBasePack, fixedBaseHours, fixedBaseKm, normalizedHours]);

  const normalizedKm = Math.max(packageSpec.baseKm, Number(kilometers) || packageSpec.baseKm);
  const extraHours = Math.max(0, normalizedHours - packageSpec.baseHours);
  const extraKm = Math.max(0, normalizedKm - packageSpec.baseKm);

  const {
    estimate,
    loading: estimateLoading,
    error: estimateError,
    reload: reloadEstimate
  } = useDebouncedEstimate(
    {
      mode: 'rental_12h',
      vehicle: selectedVehicleObj?.slug || selectedVehicleObj?.name,
      withChauffeur: true,
      hours: normalizedHours,
      kilometers: normalizedKm
    },
    { enabled: Boolean(selectedVehicleObj) }
  );

  if (vehiclesLoading) {
    return <LoadingSkeletonGrid count={2} columns={2} compact />;
  }

  if (vehiclesError) {
    return <ApiErrorState message={vehiclesError} onRetry={reloadVehicles} />;
  }

  if (!vehicles.length || !selectedVehicleObj) {
    return <EmptyCatalogState title="No rental vehicles available right now" />;
  }

  const activeCar = selectedVehicleObj;
  const activeStateObj = rideStates.find((st) => st.slug === selectedState);
  const stateCities = activeStateObj ? (activeStateObj.cities || []) : allCities;

  const handleStateChange = (stateSlug) => {
    setSelectedState(stateSlug);
    const nextState = rideStates.find((st) => st.slug === stateSlug);
    if (nextState?.cities?.length) {
      const stillValid = nextState.cities.some((c) => c.name === pickupCity);
      if (!stillValid) setPickupCity(nextState.cities[0].name);
    }
  };

  const handleVehiclePick = (nextId) => {
    setVehicleId(nextId);
    onSelectVehicleId?.(nextId);
  };

  const handleHoursChange = (nextRawHours) => {
    const minHrs = fixedBaseHours || 6;
    const nextHours = Math.max(minHrs, Math.min(24, Number(nextRawHours) || (fixedBaseHours || 12)));
    setHours(nextHours);
    if (!hasFixedBasePack) {
      const prevSpec = resolveLocalRentalPackageSpec(normalizedHours);
      const nextSpec = resolveLocalRentalPackageSpec(nextHours);
      if (nextSpec.baseHours !== prevSpec.baseHours || kilometers < nextSpec.baseKm) {
        setKilometers(nextSpec.baseKm);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = collectValidationErrors([
      ['pickupCity', validateRequiredText(pickupCity, 'Pickup City')],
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
        vehicle: activeCar.name,
        withChauffeur: true,
        rentalMode: `Flexible Car Rental (${packageSpec.baseHours}h / ${packageSpec.baseKm}km Base · Driver Included)`,
        basePackage: `${packageSpec.baseHours} Hours / ${packageSpec.baseKm} km`,
        plannedHours: normalizedHours,
        plannedKilometers: normalizedKm,
        extraHours,
        extraKm,
        preferredCurrency: currency,
        state: activeStateObj?.name || 'India',
        pickup: pickupAddress.trim() ? `${pickupCity} — ${pickupAddress.trim()}` : pickupCity,
        pickupDate,
        pickupTime,
        name,
        phone,
        serviceCategory: 'Flexible Car Rental',
        sourcePage
      });
      setStatus(
        `Car rental request submitted for ${activeCar.name} (${normalizedHours} hrs / ${normalizedKm} km, Private Chauffeur Included). Our reservations desk will confirm availability shortly.`
      );
    } catch {
      setStatus('Backend offline right now — please call 7374817474 / 8561997438 or WhatsApp us.');
    }
  };

  return (
    <div className="rental-builder-shell" id="car-rental-builder">
      <div className="rental-builder-head">
        <div>
          <span className="section-kicker"><CarFront size={13} /> FLEXIBLE CAR RENTAL · DRIVER INCLUDED</span>
          <h2>Rent a Car Your Way (6h / 8h / 10h / 12h+ Packages)</h2>
          <p className="muted">
            Flexible chauffeur-driven car hire — pick 6h/60km, 8h/80km, 10h/100km, or 12h/80km and extend hours or distance transparently with no separate driver surcharge.
          </p>
        </div>
        <div className="rental-limit-badges">
          <span><Clock size={14} /> Selected Slot: {packageSpec.baseHours} Hours</span>
          <span><Gauge size={14} /> Limit Included: {packageSpec.baseKm} km</span>
          <span><UserCheck size={14} /> Chauffeur: Included in Package</span>
        </div>
      </div>

      <form className="rental-builder-grid" noValidate onSubmit={handleSubmit}>
        <div className="rental-config-panel">
          <div className="rental-step-block">
            <span className="label">1. Select Your Rental Car</span>
            <div className="rental-car-pills" role="radiogroup" aria-label="Select rental car">
              {vehicles.map((car) => {
                const carSlug = car.slug || car.id;
                const isSelected = carSlug === (activeCar.slug || activeCar.id);
                const carBaseH = Number(car.basePackageHours) || (isSelected ? packageSpec.baseHours : 12);
                const carBaseKm = Number(car.basePackageKm) || (isSelected ? packageSpec.baseKm : 80);
                return (
                  <button
                    key={carSlug}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`rental-car-pill ${isSelected ? 'is-active' : ''}`}
                    onClick={() => handleVehiclePick(carSlug)}
                  >
                    <strong>
                      {isSelected && <Check size={13} style={{ marginRight: 4, verticalAlign: '-2px' }} />}
                      {car.name.replace('Maruti Suzuki ', '').replace('Toyota ', '')}
                    </strong>
                    <span>{formatPrice(car.rental12h80kmINR)} · {carBaseH}h/{carBaseKm}km</span>
                    <small>Private Driver Included</small>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rental-chauffeur-toggle">
            <div className="chauffeur-check-card is-checked">
              <div className="chauffeur-check-copy">
                <div className="chauffeur-check-title">
                  <strong><UserCheck size={15} style={{ marginRight: 6, verticalAlign: '-2px' }} />Private Chauffeur Included in Package</strong>
                  <span className="chauffeur-status-pill">
                    Included · ₹0 Extra Fee
                  </span>
                </div>
                <p>
                  A verified, uniformed private driver is already included in every car rental package at no separate chauffeur charge.
                </p>
              </div>
            </div>
          </div>

          <div className="rental-sliders-grid">
            <div className="rental-meter-box">
              <div className="rental-meter-head">
                <label className="label" htmlFor="rental-hours-input">Duration Needed (Hours)</label>
                <strong>{normalizedHours} hrs</strong>
              </div>
              <input
                id="rental-hours-input"
                type="range"
                min={6}
                max={24}
                step={1}
                value={normalizedHours}
                onChange={(e) => handleHoursChange(Number(e.target.value))}
              />
              <div className="rental-preset-row">
                {HOUR_PRESETS.map((hr) => (
                  <button
                    key={hr}
                    type="button"
                    className={`rental-preset-btn ${normalizedHours === hr ? 'is-active' : ''}`}
                    onClick={() => handleHoursChange(hr)}
                  >
                    {hr} hrs
                  </button>
                ))}
              </div>
            </div>

            <div className="rental-meter-box">
              <div className="rental-meter-head">
                <label className="label" htmlFor="rental-km-input">Estimated Distance (km)</label>
                <strong>{normalizedKm} km</strong>
              </div>
              <input
                id="rental-km-input"
                type="range"
                min={packageSpec.baseKm}
                max={120}
                step={10}
                value={Math.min(120, normalizedKm)}
                onChange={(e) => setKilometers(Math.max(packageSpec.baseKm, Number(e.target.value)))}
              />
              <div className="rental-preset-row">
                {KM_PRESETS.map((kmVal) => (
                  <button
                    key={kmVal}
                    type="button"
                    disabled={kmVal < packageSpec.baseKm}
                    className={`rental-preset-btn ${normalizedKm === kmVal ? 'is-active' : ''}`}
                    style={kmVal < packageSpec.baseKm ? { opacity: 0.42, cursor: 'not-allowed' } : undefined}
                    onClick={() => setKilometers(Math.max(packageSpec.baseKm, kmVal))}
                  >
                    {kmVal} km
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid-2" style={{ marginTop: '0.85rem' }}>
            <div className="form-group">
              <label className="label" htmlFor="rental-state-select">Pickup State / Region</label>
              <select
                id="rental-state-select"
                className="select"
                value={selectedState}
                onChange={(e) => handleStateChange(e.target.value)}
              >
                {rideStates.map((st) => (
                  <option key={st.slug} value={st.slug}>{st.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="label" htmlFor="rental-city-select">Pickup City</label>
              <select
                id="rental-city-select"
                className="select"
                value={pickupCity}
                onChange={(e) => setPickupCity(e.target.value)}
              >
                {stateCities.map((city) => (
                  <option key={city.slug} value={city.name}>{city.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-3" style={{ gap: '0.75rem' }}>
            <div className="form-group">
              <label className="label" htmlFor="rental-pickup-address">Pickup Point / Hotel (Optional)</label>
              <input
                id="rental-pickup-address"
                className="input"
                placeholder={`Area or hotel in ${pickupCity}`}
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="rental-date">Pickup Date</label>
              <input
                id="rental-date"
                type="date"
                className="input"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="rental-time">Pickup Time</label>
              <input
                id="rental-time"
                type="time"
                className="input"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="label" htmlFor="rental-name">Your Name *</label>
              <input
                id="rental-name"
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
              <label className="label" htmlFor="rental-phone">Phone / WhatsApp (10 digits) *</label>
              <input
                id="rental-phone"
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
            <span className="rental-quote-kicker"><ShieldCheck size={14} /> LIVE RENTAL SUMMARY</span>
            <h3>{activeCar.name}</h3>
            <p>{activeCar.category} · {activeCar.passengers} · {activeCar.luggage}</p>
          </div>

          {estimateError ? (
            <ApiErrorState message={estimateError} onRetry={reloadEstimate} />
          ) : (
            <>
              <dl className="rental-breakdown-list">
                <div>
                  <dt>{packageSpec.baseHours} Hrs / {packageSpec.baseKm} km Base Package (Driver Incl.)</dt>
                  <dd>{estimateLoading || !estimate ? 'Calculating…' : formatPrice(estimate.baseINR)}</dd>
                </div>
                <div>
                  <dt>Private Chauffeur Surcharge</dt>
                  <dd>{estimateLoading || !estimate ? 'Calculating…' : `Included (${formatPrice(0)})`}</dd>
                </div>
                <div>
                  <dt>Usage Fare ({normalizedHours} hrs · {normalizedKm} km)</dt>
                  <dd>{estimateLoading || !estimate ? 'Calculating…' : formatPrice(estimate.subtotalINR)}</dd>
                </div>
                {estimate && estimate.gstINR > 0 && (
                  <div>
                    <dt>GST ({estimate.gstRatePercent}%)</dt>
                    <dd>{formatPrice(estimate.gstINR)}</dd>
                  </div>
                )}
              </dl>

              <div className="rental-quote-total">
                <span>Estimated Total ({normalizedHours}h · {normalizedKm}km)</span>
                <strong>{estimateLoading || !estimate ? 'Calculating…' : formatPrice(estimate.estimatedTotalINR)}</strong>
                <small>
                  {packageSpec.isShortTier
                    ? `${packageSpec.baseHours}h/${packageSpec.baseKm}km slot quotes at the confirmed standard package tariff; tolls/parking billed at actuals.`
                    : 'Indicative estimate with driver included; tolls & state permits billed at actuals if driven outside city limits.'}
                </small>
              </div>
            </>
          )}

          <button type="submit" className="btn btn-accent" style={{ width: '100%' }}>
            Request Chauffeur-Driven Rental
          </button>
          {status && <p className="rental-submit-msg">{status}</p>}
        </aside>
      </form>
    </div>
  );
}
