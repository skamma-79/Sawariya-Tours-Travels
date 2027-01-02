import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CarFront,
  Check,
  Clock,
  Compass,
  Luggage,
  Mail,
  Navigation,
  Phone,
  Plane,
  Route,
  ShieldCheck,
  TrainFront,
  Building2,
  Home as HomeIcon,
  Users
} from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { useDebouncedEstimate } from '../../hooks/useDebouncedEstimate';
import { submitInquiry } from '../../services/api';
import {
  collectValidationErrors,
  validateEmailField,
  validateNameField,
  validatePhoneField,
  validateRequiredText,
  validateReturnAfterPickup
} from '../../utils/inquiryValidation';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../common/AsyncState';
import PickupCityDropdown from '../common/PickupCityDropdown';
import PriceWithUsd from '../common/PriceWithUsd';
import './RouteTripBuilder.css';

const PICKUP_POINT_TYPES = [
  {
    id: 'Hotel',
    label: 'Hotel',
    Icon: Building2,
    placeholder: 'e.g. Taj Palace, Chanakyapuri — Lobby pickup at 07:30 AM'
  },
  {
    id: 'Airport',
    label: 'Airport',
    Icon: Plane,
    placeholder: 'e.g. IGI Terminal 3 (DEL), International Arrivals — Flight AI-102'
  },
  {
    id: 'Railway Station',
    label: 'Railway Station',
    Icon: TrainFront,
    placeholder: 'e.g. New Delhi Railway Station (NDLS), Ajmeri Gate — Train 12015'
  },
  {
    id: 'Custom Address',
    label: 'Custom Address',
    Icon: HomeIcon,
    placeholder: 'e.g. House / Office street address, sector & nearby landmark'
  }
];

const COUNTRY_DIAL_CODES = [
  { code: '+91', label: 'India (+91)', placeholder: '9876543210' },
  { code: '+1', label: 'USA / Canada (+1)', placeholder: '212 555 0198' },
  { code: '+44', label: 'United Kingdom (+44)', placeholder: '7700 900123' },
  { code: '+61', label: 'Australia (+61)', placeholder: '412 345 678' },
  { code: '+971', label: 'UAE (+971)', placeholder: '50 123 4567' },
  { code: '+49', label: 'Germany (+49)', placeholder: '151 23456789' },
  { code: '+33', label: 'France (+33)', placeholder: '6 12 34 56 78' },
  { code: '+65', label: 'Singapore (+65)', placeholder: '9123 4567' },
  { code: '+81', label: 'Japan (+81)', placeholder: '90 1234 5678' },
  { code: '+', label: 'Other Country (+...)', placeholder: 'Full number with country code' }
];

function parseNumericCapacity(label, fallback = 4) {
  const matches = String(label || '').match(/\d+/g);
  if (!matches || !matches.length) return fallback;
  return Number(matches[matches.length - 1]) || fallback;
}

function addDaysToIso(dateStr, daysToAdd = 1) {
  if (!dateStr) return '';
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return '';
  dt.setDate(dt.getDate() + daysToAdd);
  return dt.toISOString().slice(0, 10);
}

function computeRoundTripDays(pickupDate, returnDate, fallbackDays = 2) {
  if (!pickupDate || !returnDate) return fallbackDays;
  const start = new Date(`${pickupDate}T00:00:00`);
  const end = new Date(`${returnDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return fallbackDays;
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return fallbackDays;
  return Math.max(2, Math.min(30, diffDays + 1));
}

function formatFullPhoneForPayload(countryCode, rawPhone) {
  const clean = String(rawPhone || '').trim();
  if (!clean) return '';
  if (clean.startsWith('+')) return clean;
  if (countryCode === '+') return `+${clean.replace(/^\+/, '')}`;
  return `${countryCode} ${clean}`;
}

export default function RouteTripBuilder({
  selectedRoute = null,
  selectedFixedRoute = null,
  preferredVehicleSlug = '',
  onVehicleChange,
  tripType: controlledTripType,
  onTripTypeChange,
  customPickupOverride,
  customDestinationOverride,
  sourcePage = '/book-a-ride'
}) {
  const { t } = useLanguage();
  const { formatPrice, formatUsd, currency } = useCurrency();
  const {
    vehicles,
    vehiclesLoading,
    vehiclesError,
    reloadVehicles,
    rideStates,
    pricingConfig
  } = useCatalog();

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const selectableVehicles = useMemo(() => vehicles.slice(0, 4), [vehicles]);
  const lastPreferredVehicleRef = useRef(preferredVehicleSlug);

  const [vehicleSlug, setVehicleSlug] = useState(
    preferredVehicleSlug || selectableVehicles[0]?.slug || 'swift-dzire'
  );
  const [internalTripType, setInternalTripType] = useState('One-way');
  const [pickupCity, setPickupCity] = useState('Delhi (NCR) — Delhi');
  const [destination, setDestination] = useState('Jaipur, Rajasthan');
  const [pickupType, setPickupType] = useState('Hotel');
  const [pickupDetails, setPickupDetails] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('08:00');
  const [returnDate, setReturnDate] = useState('');
  const [returnTime, setReturnTime] = useState('18:00');
  const [includeOptionalStop, setIncludeOptionalStop] = useState(false);

  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [luggageCount, setLuggageCount] = useState(2);

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [status, setStatus] = useState({ type: '', message: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const isOneWayOnlyFixed = Boolean(
    selectedRoute?.isFixedOneWayOnly && selectedFixedRoute?.slug
  );
  const activeTripType = isOneWayOnlyFixed
    ? 'One-way'
    : (controlledTripType ?? internalTripType);

  const handleTripTypeSelect = (nextType) => {
    if (isOneWayOnlyFixed && nextType !== 'One-way') return;
    setInternalTripType(nextType);
    if (typeof onTripTypeChange === 'function') {
      onTripTypeChange(nextType);
    }
    if (nextType === 'Round trip' && pickupDate && !returnDate) {
      setReturnDate(addDaysToIso(pickupDate, 1));
    }
  };

  useEffect(() => {
    if (!selectableVehicles.length) return;
    if (preferredVehicleSlug && preferredVehicleSlug !== lastPreferredVehicleRef.current) {
      if (selectableVehicles.some((v) => v.slug === preferredVehicleSlug)) {
        lastPreferredVehicleRef.current = preferredVehicleSlug;
        setVehicleSlug(preferredVehicleSlug);
        return;
      }
    }
    setVehicleSlug((current) => {
      if (selectableVehicles.some((v) => v.slug === current)) return current;
      const fallback =
        preferredVehicleSlug && selectableVehicles.some((v) => v.slug === preferredVehicleSlug)
          ? preferredVehicleSlug
          : selectableVehicles[0].slug;
      return fallback;
    });
  }, [preferredVehicleSlug, selectableVehicles]);

  useEffect(() => {
    if (selectedRoute) {
      const routeParts = String(selectedRoute.route || '').split('→').map((s) => s.trim());
      const nextFrom = String(selectedRoute.from || routeParts[0] || '').trim();
      const nextTo = String(selectedRoute.to || routeParts[1] || '').trim();

      if (nextFrom) {
        if (nextFrom.toLowerCase().includes('delhi')) {
          setPickupCity('Delhi (NCR) — Delhi');
        } else {
          setPickupCity(nextFrom);
        }
      }
      if (nextTo) {
        setDestination(nextTo);
      }
      setIncludeOptionalStop(false);
    } else {
      if (customPickupOverride) {
        setPickupCity(customPickupOverride);
      }
      if (customDestinationOverride) {
        setDestination(customDestinationOverride);
      }
    }
  }, [
    selectedRoute?.slug,
    selectedRoute?.id,
    selectedRoute?.route,
    selectedRoute?.from,
    selectedRoute?.to,
    customPickupOverride,
    customDestinationOverride
  ]);

  const handlePickupDateChange = (nextDate) => {
    setPickupDate(nextDate);
    if (activeTripType === 'Round trip') {
      if (!returnDate || (nextDate && returnDate < nextDate)) {
        setReturnDate(addDaysToIso(nextDate, 1));
      }
    }
    setFieldErrors((prev) => ({ ...prev, pickupDate: '', returnDate: '' }));
  };

  const selectedVehicle =
    selectableVehicles.find((car) => car.slug === vehicleSlug) || selectableVehicles[0];

  const isRoundTrip = activeTripType === 'Round trip' && !isOneWayOnlyFixed;
  const tripDays = isRoundTrip
    ? computeRoundTripDays(pickupDate, returnDate, Number(pricingConfig?.roundTripIncludedDays ?? 2))
    : 1;

  const optionalStop =
    selectedRoute?.optionalStop ||
    (Array.isArray(selectedRoute?.optionalStops) ? selectedRoute.optionalStops[0] : null);

  const canUseFixedOneWay =
    !isRoundTrip &&
    Boolean(selectedFixedRoute?.slug) &&
    !(includeOptionalStop && optionalStop);

  const defaultOneWayKm = selectedRoute?.distanceKm || 280;
  const estimatePayload = selectedVehicle
    ? canUseFixedOneWay
      ? {
          mode: 'fixed_one_way',
          fixedRouteSlug: selectedFixedRoute.slug,
          vehicleSlug: selectedVehicle.slug,
          currency
        }
      : {
          mode: 'route',
          routeSlug: selectedRoute?.slug || undefined,
          distanceKm: selectedRoute?.slug ? undefined : defaultOneWayKm,
          vehicleSlug: selectedVehicle.slug,
          tripType: activeTripType,
          tripDays,
          includeOptionalStop: Boolean(optionalStop && includeOptionalStop),
          currency
        }
    : null;

  const {
    estimate,
    loading: estimateLoading,
    error: estimateError,
    reload: reloadEstimate
  } = useDebouncedEstimate(estimatePayload, { enabled: Boolean(selectedVehicle) });

  const oneWayMultiplier = Number(pricingConfig?.roundTripMultiplier ?? 1.8);
  const dailyBata = Number(pricingConfig?.driverAllowancePerDayINR ?? 300);
  const stopoverCostLocal = Math.round(
    (includeOptionalStop && optionalStop ? Number(optionalStop.extraKm || 0) : 0) *
      Number(selectedVehicle?.ratePerKmINR || 12)
  );
  const localOneWayBase =
    canUseFixedOneWay && selectedFixedRoute
      ? (() => {
          const slug = String(selectedVehicle?.slug || '').toLowerCase();
          if (slug.includes('crysta') || slug.includes('hycross')) return Number(selectedFixedRoute.crystaINR || 0);
          if (slug.includes('ertiga')) return Number(selectedFixedRoute.suvINR || 0);
          return Number(selectedFixedRoute.sedanINR || 0);
        })()
      : Math.round(defaultOneWayKm * Number(selectedVehicle?.ratePerKmINR || 12) + dailyBata);
  const localIncludedDays = isRoundTrip ? Number(pricingConfig?.roundTripIncludedDays ?? 2) : 1;
  const localWaivedBata = canUseFixedOneWay
    ? dailyBata
    : isRoundTrip
      ? Math.round(dailyBata * oneWayMultiplier) + Math.max(0, tripDays - localIncludedDays) * dailyBata
      : dailyBata;
  const localRouteBase = canUseFixedOneWay
    ? localOneWayBase
    : isRoundTrip
      ? Math.round(localOneWayBase * oneWayMultiplier) + Math.max(0, tripDays - localIncludedDays) * dailyBata
      : localOneWayBase;

  const estimateMatchesSelection = Boolean(
    estimate &&
      selectedVehicle &&
      estimate?.breakdown?.vehicleSlug === selectedVehicle.slug &&
      (canUseFixedOneWay
        ? estimate?.mode === 'fixed_one_way'
        : estimate?.mode === 'route' &&
          estimate?.breakdown?.tripType === activeTripType &&
          Number(estimate?.breakdown?.normalizedDays || 1) === tripDays &&
          Boolean(estimate?.breakdown?.stopoverKm > 0) === Boolean(optionalStop && includeOptionalStop))
  );

  const activeEstimate = estimateMatchesSelection ? estimate : null;
  const waivedAllowanceINR = Number(
    activeEstimate?.breakdown?.waivedChauffeurAllowanceINR ?? localWaivedBata
  );
  const baseFareINR = Number(activeEstimate?.baseINR ?? localRouteBase);
  const stopoverCostINR = Number(activeEstimate?.breakdown?.stopoverCostINR ?? activeEstimate?.extrasINR ?? stopoverCostLocal);
  const gstINR = Number(activeEstimate?.gstINR ?? 0);
  const gstRatePercent = Number(activeEstimate?.gstRatePercent ?? pricingConfig?.gstRatePercent ?? 0);
  const estimatedTotalINR = Number(
    activeEstimate?.estimatedTotalINR ?? (baseFareINR + stopoverCostINR + gstINR)
  );
  const totalBillableKm = Number(
    activeEstimate?.breakdown?.totalBillableKm ??
      (selectedRoute
        ? (isRoundTrip ? selectedRoute.distanceKm * 2 : selectedRoute.distanceKm) +
          (includeOptionalStop && optionalStop ? optionalStop.extraKm || 0 : 0)
        : (isRoundTrip ? defaultOneWayKm * 2 : defaultOneWayKm))
  );

  const selectedDialOption =
    COUNTRY_DIAL_CODES.find((opt) => opt.code === countryCode) || COUNTRY_DIAL_CODES[0];
  const activePickupMeta =
    PICKUP_POINT_TYPES.find((item) => item.id === pickupType) || PICKUP_POINT_TYPES[0];

  const totalTravellers = Number(adults || 0) + Number(children || 0);
  const maxCarPax = parseNumericCapacity(selectedVehicle?.passengers, 4);
  const maxCarBags = parseNumericCapacity(selectedVehicle?.luggage, 2);
  const capacityExceeded = totalTravellers > maxCarPax || Number(luggageCount || 0) > maxCarBags;

  const customTripHref = useMemo(() => {
    const params = new URLSearchParams();
    if (pickupCity) params.set('pickup', pickupCity);
    if (destination) params.set('destination', destination);
    return `/custom-trip${params.toString() ? `?${params.toString()}` : ''}`;
  }, [pickupCity, destination]);

  const computeCardRouteStartingFare = (car) => {
    if (canUseFixedOneWay && selectedFixedRoute) {
      const slug = String(car.slug || '').toLowerCase();
      if (slug.includes('crysta') || slug.includes('hycross')) {
        return Number(selectedFixedRoute.crystaINR || 0);
      }
      if (slug.includes('ertiga')) {
        return Number(selectedFixedRoute.suvINR || 0);
      }
      return Number(selectedFixedRoute.sedanINR || 0);
    }
    const km = selectedRoute?.distanceKm || defaultOneWayKm;
    const oneWay = km * Number(car.ratePerKmINR || 12) + dailyBata;
    return isRoundTrip ? Math.round(oneWay * oneWayMultiplier) : oneWay;
  };

  if (vehiclesLoading && !selectableVehicles.length) {
    return (
      <div className="rental-builder-card">
        <LoadingSkeletonGrid count={2} variant="row" />
      </div>
    );
  }

  if (vehiclesError && !selectableVehicles.length) {
    return (
      <div className="rental-builder-card">
        <ApiErrorState
          title="Could not load vehicle tariff rates"
          message={vehiclesError}
          onRetry={reloadVehicles}
        />
      </div>
    );
  }

  if (!selectedVehicle) {
    return (
      <div className="rental-builder-card">
        <EmptyCatalogState
          title="Fleet tariff unavailable"
          message="No active vehicles are available right now."
        />
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validation = collectValidationErrors([
      ['pickupCity', validateRequiredText(pickupCity, 'Pickup city', { min: 2 })],
      ['destination', validateRequiredText(destination, 'Destination city', { min: 2 })],
      ['pickupDetails', validateRequiredText(pickupDetails, `${pickupType} pickup detail`, { min: 3 })],
      ['pickupDate', validateRequiredText(pickupDate, 'Pickup date', { min: 8 })],
      ...(isRoundTrip
        ? [['returnDate', validateReturnAfterPickup(pickupDate, returnDate)]]
        : []),
      ['adults', Number(adults) >= 1 ? '' : 'At least 1 adult passenger is required.'],
      ['customerName', validateNameField(customerName)],
      ['email', validateEmailField(email, { required: true })],
      ['phone', validatePhoneField(phone, { allowInternational: true, countryCode })]
    ]);

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setStatus({ type: 'error', message: validation.summary });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    setStatus({ type: '', message: '' });

    const formattedPhone = formatFullPhoneForPayload(countryCode, phone);
    const pickupSummary = `${pickupCity} (${pickupType}: ${pickupDetails.trim()})`;
    const scheduleNote = isRoundTrip
      ? `Pickup ${pickupDate} at ${pickupTime || '08:00'} | Return ${returnDate} at ${returnTime || '18:00'} (${tripDays} days)`
      : `One-way pickup ${pickupDate} at ${pickupTime || '08:00'}`;

    try {
      await submitInquiry({
        name: customerName.trim(),
        phone: formattedPhone,
        countryCode,
        email: email.trim(),
        serviceCategory: 'Route Booking',
        pickup: pickupSummary,
        pickupType,
        pickupDetails: pickupDetails.trim(),
        destination: destination.trim(),
        pickupDate,
        pickupTime,
        returnDate: isRoundTrip ? returnDate : '',
        returnTime: isRoundTrip ? returnTime : '',
        adults: Number(adults),
        children: Number(children),
        luggageCount: Number(luggageCount),
        passengers: totalTravellers,
        tripType: activeTripType,
        vehicle: selectedVehicle.name,
        routeSlug: selectedRoute?.slug || '',
        fixedRouteSlug: canUseFixedOneWay ? selectedFixedRoute?.slug || '' : '',
        selectedRoute: selectedRoute?.route || '',
        customRoute: !selectedRoute ? `${pickupCity} -> ${destination}` : '',
        distanceKm: Number(selectedRoute?.distanceKm || defaultOneWayKm),
        totalEstimatedKm: totalBillableKm,
        tripDays,
        days: tripDays,
        includeOptionalStop: Boolean(optionalStop && includeOptionalStop),
        enRouteStopover: optionalStop && includeOptionalStop ? optionalStop.label : '',
        sourcePage,
        preferredCurrency: currency,
        estimatedAmountINR: estimatedTotalINR,
        message: [
          `Route: ${pickupCity} -> ${destination}`,
          scheduleNote,
          `Pickup Point: ${pickupType} - ${pickupDetails.trim()}`,
          `Travellers: ${adults} Adults, ${children} Children | Luggage: ${luggageCount} Bags`,
          optionalStop && includeOptionalStop
            ? `Optional Sightseeing Stop: ${optionalStop.label}`
            : 'No extra stopover requested',
          notes ? `Guest Note: ${notes}` : ''
        ]
          .filter(Boolean)
          .join(' | ')
      });

      setStatus({
        type: 'success',
        message: `Route request received for ${customerName.trim()}! Confirmation copy sent to ${email.trim()}, and our dispatch team will contact ${formattedPhone} shortly.`
      });
      setCustomerName('');
      setEmail('');
      setPhone('');
      setPickupDetails('');
      setNotes('');
    } catch (err) {
      setStatus({
        type: 'error',
        message: err?.response?.data?.message || 'Unable to submit route request right now. Please try again.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rental-builder-card">
      <div className="rental-builder-grid">
        <form className="rental-controls route-builder-shell" onSubmit={handleSubmit} noValidate>
          {selectedRoute && (
            <div className="selected-route-banner" role="region" aria-label="Selected Outstation Route">
              <div className="selected-route-banner-left">
                <span className="selected-route-chip">
                  <Route size={13} /> SELECTED ROUTE
                </span>
                <strong>{selectedRoute.route}</strong>
              </div>
              <div className="selected-route-metrics">
                <span>
                  <Navigation size={13} /> {selectedRoute.distanceKm} km one-way
                </span>
                <span>
                  <Clock size={13} /> {selectedRoute.estimatedDuration || selectedRoute.durationLabel}
                </span>
              </div>
            </div>
          )}

          {/* 1. Trip Mode (Simple One-Way vs Round Trip with Return Date & Time) */}
          <div className="field">
            <span className="label">1. Select Journey Type</span>
            <div className="trip-pill-row">
              {['One-way', 'Round trip'].map((mode) => {
                const disabled = isOneWayOnlyFixed && mode === 'Round trip';
                return (
                  <button
                    key={mode}
                    type="button"
                    disabled={disabled}
                    aria-pressed={activeTripType === mode}
                    className={`rental-preset-btn route-mode-btn ${activeTripType === mode ? 'is-active' : ''}`}
                    style={disabled ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                    onClick={() => handleTripTypeSelect(mode)}
                  >
                    {mode === 'One-way' ? 'One-Way Direct Drop' : 'Round Trip (With Return)'}
                  </button>
                );
              })}
            </div>
            <small className="rental-rate-note">
              {isOneWayOnlyFixed
                ? 'This route uses fixed all-inclusive one-way drop pricing.'
                : isRoundTrip
                  ? `Round-trip duration auto-calculated: ${tripDays} days based on your pickup & return dates.`
                  : 'Single-direction highway transfer — fast booking with zero multi-day hotel complexity.'}
            </small>
          </div>

          {/* 2. Vehicle Selection with Car Photos, Passenger Capacity & Luggage Capacity */}
          <div className="field">
            <span className="label">2. Choose Private Vehicle (Photos, Seats & Luggage)</span>
            <div className="route-vehicle-grid" role="radiogroup" aria-label="Choose Private Vehicle">
              {selectableVehicles.map((car) => {
                const active = car.slug === selectedVehicle.slug;
                const carFare = computeCardRouteStartingFare(car);
                const carImg = car.heroImage || car.gallery?.[0]?.src || '';
                const paxLabel = car.passengers || '4 Pax';
                const bagLabel = car.luggage || '2 Bags';

                return (
                  <button
                    key={car.slug}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`route-car-card ${active ? 'is-active' : ''}`}
                    style={{ touchAction: 'manipulation' }}
                    onClick={() => {
                      lastPreferredVehicleRef.current = car.slug;
                      setVehicleSlug(car.slug);
                      onVehicleChange?.(car.slug);
                    }}
                  >
                    {carImg ? (
                      <div className="route-car-thumb">
                        <img src={carImg} alt={`${car.name} (${car.category}) outstation cab`} width={160} height={96} loading="lazy" decoding="async" />
                        <span className="route-car-cat-badge">{car.category}</span>
                      </div>
                    ) : (
                      <div className="route-car-thumb route-car-thumb-fallback">
                        <CarFront size={24} />
                      </div>
                    )}
                    <div className="route-car-card-body">
                      <div className="route-car-card-head">
                        <strong>{car.shortName || car.name}</strong>
                        {active && (
                          <span className="route-car-selected-dot" aria-hidden="true">
                            <Check size={12} />
                          </span>
                        )}
                      </div>
                      <div className="route-car-specs-row">
                        <span>
                          <Users size={12} /> {paxLabel}
                        </span>
                        <span>
                          <Luggage size={12} /> {bagLabel}
                        </span>
                      </div>
                      <div className="route-car-fare-row">
                        <strong>{formatPrice(carFare)}</strong>
                        <small>
                          {formatUsd(carFare)} · ₹{car.ratePerKmINR}/km
                        </small>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Route Cities & Structured Pickup Type */}
          <div className="rental-form-row">
            <div className="field">
              <span className="label">3. Pickup City (From) — Delhi (NCR), Rajasthan, UP & Haryana</span>
              <PickupCityDropdown
                id="route-pickup-city"
                value={pickupCity}
                onChange={(val) => {
                  setPickupCity(val);
                  setFieldErrors((prev) => ({ ...prev, pickupCity: '' }));
                }}
                states={rideStates}
                placeholder="Select pickup state or city"
                ariaLabel="Pickup city"
              />
              {fieldErrors.pickupCity && (
                <small className="field-error-text" role="alert">{fieldErrors.pickupCity}</small>
              )}
            </div>

            <div className="field">
              <label htmlFor="route-dest-city" className="label">
                Destination City (To)
              </label>
              <input
                id="route-dest-city"
                type="text"
                className={`input ${fieldErrors.destination ? 'input-invalid' : ''}`}
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, destination: '' }));
                }}
                placeholder="e.g. Jaipur, Agra, Udaipur"
                required
              />
              {fieldErrors.destination && (
                <small className="field-error-text" role="alert">{fieldErrors.destination}</small>
              )}
            </div>
          </div>

          {/* Pickup Point Type & Address */}
          <div className="field route-pickup-panel">
            <span className="label">
              4. Exact Pickup Point Type & Location *
            </span>
            <div className="pickup-type-pills" role="group" aria-label="Pickup Point Type">
              {PICKUP_POINT_TYPES.map((pt) => {
                const PtIcon = pt.Icon;
                const active = pickupType === pt.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    aria-pressed={active}
                    className={`pickup-type-pill ${active ? 'is-active' : ''}`}
                    onClick={() => setPickupType(pt.id)}
                  >
                    <PtIcon size={14} />
                    <span>{pt.label}</span>
                  </button>
                );
              })}
            </div>
            <input
              id="route-pickup-details"
              type="text"
              className={`input ${fieldErrors.pickupDetails ? 'input-invalid' : ''}`}
              value={pickupDetails}
              onChange={(e) => {
                setPickupDetails(e.target.value);
                setFieldErrors((prev) => ({ ...prev, pickupDetails: '' }));
              }}
              placeholder={activePickupMeta.placeholder}
              required
            />
            {fieldErrors.pickupDetails ? (
              <small className="field-error-text" role="alert">{fieldErrors.pickupDetails}</small>
            ) : (
              <small className="rental-rate-note">
                Share hotel name, airport terminal/flight no., railway station gate, or street address for punctual chauffeur staging.
              </small>
            )}
          </div>

          {/* 5. Travel Schedule: Pickup Date/Time + Return Date/Time on Round Trip */}
          <div className="route-schedule-card">
            <div className="rental-form-row">
              <div className="field">
                <label htmlFor="route-pickup-date" className="label">
                  Pickup Date *
                </label>
                <input
                  id="route-pickup-date"
                  type="date"
                  min={todayIso}
                  className={`input ${fieldErrors.pickupDate ? 'input-invalid' : ''}`}
                  value={pickupDate}
                  onChange={(e) => handlePickupDateChange(e.target.value)}
                  required
                />
                {fieldErrors.pickupDate && (
                  <small className="field-error-text" role="alert">{fieldErrors.pickupDate}</small>
                )}
              </div>

              <div className="field">
                <label htmlFor="route-pickup-time" className="label">
                  Pickup Time
                </label>
                <input
                  id="route-pickup-time"
                  type="time"
                  className="input"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                />
              </div>
            </div>

            {isRoundTrip && (
              <div className="rental-form-row route-return-row">
                <div className="field">
                  <label htmlFor="route-return-date" className="label">
                    Return Date *
                  </label>
                  <input
                    id="route-return-date"
                    type="date"
                    min={pickupDate || todayIso}
                    className={`input ${fieldErrors.returnDate ? 'input-invalid' : ''}`}
                    value={returnDate}
                    onChange={(e) => {
                      setReturnDate(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, returnDate: '' }));
                    }}
                    required
                  />
                  {fieldErrors.returnDate && (
                    <small className="field-error-text" role="alert">{fieldErrors.returnDate}</small>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="route-return-time" className="label">
                    Return Pickup Time
                  </label>
                  <input
                    id="route-return-time"
                    type="time"
                    className="input"
                    value={returnTime}
                    onChange={(e) => setReturnTime(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          {/* 6. Route-Specific Optional Sightseeing Stopover */}
          {optionalStop && (
            <label className={`chauffeur-check-card ${includeOptionalStop ? 'is-checked' : ''}`}>
              <input
                id="route-optional-stop"
                type="checkbox"
                checked={includeOptionalStop}
                onChange={(e) => setIncludeOptionalStop(e.target.checked)}
              />
              <div className="chauffeur-check-copy">
                <div className="chauffeur-check-title">
                  <strong>Optional En-Route Stop: {optionalStop.label}</strong>
                  <span className="chauffeur-status-pill">
                    {includeOptionalStop ? 'Added to Quote' : `+${optionalStop.extraKm} km`}
                  </span>
                </div>
                <p>
                  {optionalStop.note ||
                    `Adds ~${optionalStop.extraKm} km detour (${optionalStop.extraHours}) for a relaxed sightseeing break on the highway.`}
                </p>
              </div>
            </label>
          )}

          {/* 7. Passenger & Luggage Counts */}
          <div className="field route-passenger-box">
            <span className="label">Passenger & Luggage Details</span>
            <div className="passenger-stepper-row">
              <label className="passenger-count-field" htmlFor="route-adults">
                <span>Adults *</span>
                <input
                  id="route-adults"
                  type="number"
                  min={1}
                  max={35}
                  className={`input ${fieldErrors.adults ? 'input-invalid' : ''}`}
                  value={adults}
                  onChange={(e) => {
                    const nextVal = Math.max(1, Math.min(35, Number(e.target.value) || 1));
                    setAdults(nextVal);
                    setFieldErrors((prev) => ({ ...prev, adults: '' }));
                  }}
                  required
                />
              </label>

              <label className="passenger-count-field" htmlFor="route-children">
                <span>Children</span>
                <input
                  id="route-children"
                  type="number"
                  min={0}
                  max={20}
                  className="input"
                  value={children}
                  onChange={(e) => {
                    const nextVal = Math.max(0, Math.min(20, Number(e.target.value) || 0));
                    setChildren(nextVal);
                  }}
                />
              </label>

              <label className="passenger-count-field" htmlFor="route-luggage">
                <span>Luggage Bags</span>
                <input
                  id="route-luggage"
                  type="number"
                  min={0}
                  max={30}
                  className="input"
                  value={luggageCount}
                  onChange={(e) => {
                    const nextVal = Math.max(0, Math.min(30, Number(e.target.value) || 0));
                    setLuggageCount(nextVal);
                  }}
                />
              </label>
            </div>
            {fieldErrors.adults && (
              <small className="field-error-text" role="alert">{fieldErrors.adults}</small>
            )}
            {capacityExceeded && (
              <div className="route-capacity-alert" role="status">
                <AlertTriangle size={15} />
                <span>
                  Your party ({totalTravellers} guests, {luggageCount} bags) exceeds {selectedVehicle.shortName || selectedVehicle.name} capacity ({selectedVehicle.passengers}, {selectedVehicle.luggage}).{' '}
                  {String(selectedVehicle.slug || '').includes('crysta')
                    ? 'Ask us for a roof luggage carrier note or Tempo Traveller / Force Urbania upgrade.'
                    : String(selectedVehicle.slug || '').includes('ertiga')
                      ? 'Consider selecting Innova Crysta above for larger seating and boot space.'
                      : 'Consider selecting Ertiga or Innova Crysta above for comfortable boot space.'}
                </span>
              </div>
            )}
          </div>

          {/* 8. Guest Contact Info with Email + International Phone Support */}
          <div className="rental-form-row">
            <div className="field">
              <label htmlFor="route-name" className="label">
                Full Name *
              </label>
              <input
                id="route-name"
                type="text"
                className={`input ${fieldErrors.customerName ? 'input-invalid' : ''}`}
                placeholder="Guest or corporate traveller name"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, customerName: '' }));
                }}
                required
              />
              {fieldErrors.customerName && (
                <small className="field-error-text" role="alert">{fieldErrors.customerName}</small>
              )}
            </div>

            <div className="field">
              <label htmlFor="route-email" className="label">
                Email ID (Booking & Invoice Copy) *
              </label>
              <div className="route-input-icon-wrap">
                <Mail size={15} className="route-input-lead-icon" aria-hidden="true" />
                <input
                  id="route-email"
                  type="email"
                  className={`input route-input-with-icon ${fieldErrors.email ? 'input-invalid' : ''}`}
                  placeholder="traveller@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  required
                />
              </div>
              {fieldErrors.email && (
                <small className="field-error-text" role="alert">{fieldErrors.email}</small>
              )}
            </div>
          </div>

          <div className="rental-form-row">
            <div className="field">
              <label htmlFor="route-phone" className="label">
                WhatsApp / International Mobile Number *
              </label>
              <div className="phone-intl-row">
                <select
                  id="route-country-code"
                  aria-label="Country Dial Code"
                  className="select phone-country-select"
                  value={countryCode}
                  onChange={(e) => {
                    setCountryCode(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                >
                  {COUNTRY_DIAL_CODES.map((opt) => (
                    <option key={opt.label} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="route-input-icon-wrap" style={{ flex: 1, minWidth: 0 }}>
                  <Phone size={15} className="route-input-lead-icon" aria-hidden="true" />
                  <input
                    id="route-phone"
                    type="tel"
                    inputMode="tel"
                    className={`input route-input-with-icon ${fieldErrors.phone ? 'input-invalid' : ''}`}
                    placeholder={selectedDialOption.placeholder}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, phone: '' }));
                    }}
                    required
                  />
                </div>
              </div>
              {fieldErrors.phone ? (
                <small className="field-error-text" role="alert">{fieldErrors.phone}</small>
              ) : (
                <small className="rental-rate-note">
                  Indian (+91 10 digits) and international travellers (+1, +44, +61, +971, +49, etc.) supported.
                </small>
              )}
            </div>

            <div className="field">
              <label htmlFor="route-notes" className="label">
                Special Notes / Child Seat / Flight Note (Optional)
              </label>
              <input
                id="route-notes"
                type="text"
                className="input"
                placeholder="e.g. English-speaking chauffeur preferred, child seat needed"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          {/* Hotel & Multi-Day Cross-Link Banner to Custom Trip Planner */}
          <div className="route-custom-trip-handoff">
            <div>
              <strong>Need multi-day itineraries &amp; 3★ / 4★ / 5★ hotels?</strong>
              <p>
                Highway route transfers stay streamlined here. For multi-city hotel packages &amp; custom sightseeing days, switch to our Custom Trip Planner.
              </p>
            </div>
            <Link to={customTripHref} className="btn btn-outline btn-sm">
              <Compass size={14} /> Open Custom Trip Planner
            </Link>
          </div>

          {status.message && (
            <div className={`form-banner ${status.type === 'success' ? 'ok' : 'err'}`} role="status">
              {status.message}
            </div>
          )}

          <button type="submit" className="btn btn-primary route-submit-btn" disabled={submitting}>
            {submitting ? 'Submitting Route Request...' : `Confirm ${activeTripType} Route Request`}
          </button>
        </form>

        {/* 9 & 10. Real-Time Booking Overview + Detailed Fare Breakdown */}
        <aside className="rental-quote-summary route-quote-aside" aria-label="Live Route Summary & Fare Breakdown">
          <div className="rental-quote-top">
            <span className="rental-quote-kicker">
              <ShieldCheck size={14} /> REAL-TIME ROUTE SUMMARY &amp; FARE
            </span>
            <h3>{selectedRoute ? selectedRoute.route : `${pickupCity} → ${destination}`}</h3>
            <p>
              {selectedVehicle.name} ({selectedVehicle.passengers} · {selectedVehicle.luggage}) · {activeTripType}
              {isRoundTrip ? ` · ${tripDays} Days` : ''}
            </p>
          </div>

          {/* Live Selection Checklist (Point 10) */}
          <div className="route-live-overview">
            <div className="route-overview-row">
              <span>Journey</span>
              <strong>
                {activeTripType} {isRoundTrip ? `(${tripDays} days)` : '(Direct Drop)'} · ~{totalBillableKm} km
              </strong>
            </div>
            <div className="route-overview-row">
              <span>Pickup Point</span>
              <strong>
                {pickupType}{pickupDetails ? ` — ${pickupDetails}` : ` (${pickupCity})`}
              </strong>
            </div>
            <div className="route-overview-row">
              <span>Schedule</span>
              <strong>
                {pickupDate ? `${pickupDate} · ${pickupTime}` : 'Select pickup date'}
                {isRoundTrip && returnDate ? ` ⇄ ${returnDate} · ${returnTime}` : ''}
              </strong>
            </div>
            <div className="route-overview-row">
              <span>Party &amp; Bags</span>
              <strong>
                {adults} Adults{children > 0 ? `, ${children} Children` : ''} · {luggageCount} Bags
              </strong>
            </div>
            {optionalStop && (
              <div className="route-overview-row">
                <span>Sightseeing Stop</span>
                <strong>
                  {includeOptionalStop ? `${optionalStop.label} (+${optionalStop.extraKm} km)` : 'Direct without stop'}
                </strong>
              </div>
            )}
          </div>

          {/* Itemized Price Breakdown (Point 9 + Waived Chauffeur Allowance preserved) */}
          <dl className="rental-breakdown-list">
            <div>
              <dt>
                Base Fare ({activeTripType})
                <small>
                  {canUseFixedOneWay
                    ? `${selectedFixedRoute.distanceLabel} all-inclusive drop corridor`
                    : `${totalBillableKm} km corridor · ₹${selectedVehicle.ratePerKmINR}/km`}
                </small>
              </dt>
              <dd>
                <PriceWithUsd amount={baseFareINR} variant="stack" className="price-dual-dark price-dual-right" />
              </dd>
            </div>

            <div>
              <dt>
                Chauffeur
                <small>Private chauffeur included — ₹0 extra charge</small>
              </dt>
              <dd>
                <div className="rental-waived-stack">
                  <span className="rental-waived-fee">
                    <del>{formatPrice(waivedAllowanceINR)}</del>
                    <span>Free (₹0)</span>
                  </span>
                  <small className="price-dual-usd-dark">
                    <del>{formatUsd(waivedAllowanceINR)}</del> {formatUsd(0)}
                  </small>
                </div>
              </dd>
            </div>

            {optionalStop && (
              <div>
                <dt>
                  Sightseeing Stopover Charge
                  <small>{includeOptionalStop ? `${optionalStop.label} (+${optionalStop.extraKm} km)` : 'Optional break not added'}</small>
                </dt>
                <dd>
                  <PriceWithUsd amount={stopoverCostINR} variant="stack" className="price-dual-dark price-dual-right" />
                </dd>
              </div>
            )}

            <div>
              <dt>
                Highway Tolls / FASTag
                <small>{canUseFixedOneWay ? 'Covered in fixed drop fare' : 'FASTag receipts billed at actuals'}</small>
              </dt>
              <dd className="route-fee-badge">
                {canUseFixedOneWay ? 'Included' : 'At actuals'}
              </dd>
            </div>

            <div>
              <dt>
                Parking Fees
                <small>Airport / station / monument parking</small>
              </dt>
              <dd className="route-fee-badge">At actuals</dd>
            </div>

            <div>
              <dt>
                State Border Taxes
                <small>{canUseFixedOneWay ? 'Interstate border taxes included' : 'Interstate tax at actuals (if crossed)'}</small>
              </dt>
              <dd className="route-fee-badge">
                {canUseFixedOneWay ? 'Included' : 'Included / Actuals'}
              </dd>
            </div>

            <div>
              <dt>
                Additional Charges &amp; Taxes
                <small>
                  {gstINR > 0
                    ? `GST (${gstRatePercent}%) included · Detours ₹${selectedVehicle.ratePerKmINR}/km`
                    : `Extra detours billed at ₹${selectedVehicle.ratePerKmINR}/km if requested`}
                </small>
              </dt>
              <dd>
                {gstINR > 0 ? (
                  <PriceWithUsd amount={gstINR} variant="stack" className="price-dual-dark price-dual-right" />
                ) : (
                  <span className="route-fee-badge">₹0 base extras</span>
                )}
              </dd>
            </div>
          </dl>

          <div className="rental-quote-total">
            <span>
              {estimateLoading
                ? 'Refreshing server quote...'
                : canUseFixedOneWay
                  ? 'Fixed All-Inclusive Drop Total'
                  : isRoundTrip
                    ? `Estimated ${tripDays}-Day Round Trip Total`
                    : 'Estimated One-Way Total'}
            </span>
            <PriceWithUsd
              amount={estimatedTotalINR}
              variant="stack"
              className="price-dual-dark-total"
            />
            {estimateError && (
              <p className="rental-error-note">
                {estimateError}{' '}
                <button
                  type="button"
                  onClick={reloadEstimate}
                  className="inline-retry-btn"
                >
                  {t('common.retryQuote', 'Retry quote')}
                </button>
              </p>
            )}
            <p>
              {estimate?.note ||
                (canUseFixedOneWay
                  ? 'Includes cab fare, fuel, driver allowance, FASTag tolls & border taxes. Parking & detours extra.'
                  : 'Transparent private cab tariff with chauffeur highway allowance included.')}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
