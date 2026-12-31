import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CarFront, MapPin } from 'lucide-react';
import { findDestinationCity, findDestinationState } from '../../utils/customTrip';
import { useCatalog } from '../../context/CatalogContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { useDebouncedEstimate } from '../../hooks/useDebouncedEstimate';
import { ApiErrorState } from '../common/AsyncState';
import PickupCityDropdown, { mergePickupGroupsWithStates } from '../common/PickupCityDropdown';
import PriceWithUsd from '../common/PriceWithUsd';
import { submitInquiry } from '../../services/api';
import {
  collectValidationErrors,
  validateNameField,
  validatePhoneField,
  validateRequiredText
} from '../../utils/inquiryValidation';

const resolveVehicleName = (param, vehicles) => {
  if (!param) return null;
  const normalized = param.trim().toLowerCase();
  const match = vehicles.find(
    (car) =>
      (car.slug || car.id || '').toLowerCase() === normalized ||
      car.name.toLowerCase() === normalized
  );
  return match ? match.name : param;
};

export default function BookRideForm({ sourcePage = '/book-a-ride', showHeading = false }) {
  const [searchParams] = useSearchParams();
  const { vehicles, rideStates, allCities, routes, statesLoading, statesError, reloadStates } = useCatalog();
  const { formatPrice, formatUsd, currency } = useCurrency();
  const { t } = useLanguage();
  const [msg, setMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const initialCityMatch = useMemo(
    () => findDestinationCity(allCities, searchParams.get('city') || searchParams.get('tripCategory') || searchParams.get('destination')),
    [allCities, searchParams]
  );
  const initialStateMatch = useMemo(
    () => findDestinationState(rideStates, searchParams.get('state')),
    [rideStates, searchParams]
  );

  const [selectedState, setSelectedState] = useState('delhi');

  const [form, setForm] = useState(() => ({
    tripCategory: searchParams.get('city') || searchParams.get('tripCategory') || 'New Delhi',
    pickup: searchParams.get('pickup') || 'Delhi',
    destination: searchParams.get('destination') || '',
    pickupDate: '',
    pickupTime: '',
    passengers: 2,
    vehicle: searchParams.get('vehicle') || '',
    name: '',
    phone: ''
  }));

  const visibleStates = useMemo(() => {
    if (selectedState === 'all') return rideStates;
    const active = rideStates.find((st) => st.slug === selectedState);
    return active ? [active] : rideStates;
  }, [rideStates, selectedState]);

  const availableCities = useMemo(
    () => visibleStates.flatMap((st) => st.cities || []),
    [visibleStates]
  );

  const pickupGroups = useMemo(
    () => mergePickupGroupsWithStates(rideStates),
    [rideStates]
  );

  const lastAppliedQueryRef = useRef('');
  const searchKey = searchParams.toString();

  useEffect(() => {
    if (!vehicles.length && !allCities.length) return;
    if (lastAppliedQueryRef.current === searchKey) return;
    lastAppliedQueryRef.current = searchKey;

    const paramState = initialStateMatch;
    const paramCity = initialCityMatch;
    const paramPickup = searchParams.get('pickup');
    const paramDestination = searchParams.get('destination');
    const paramVehicle = resolveVehicleName(searchParams.get('vehicle'), vehicles);

    const nextStateId = paramState?.slug || paramCity?.stateSlug;
    if (nextStateId) {
      setSelectedState(nextStateId);
    }

    setForm((prev) => {
      const nextCity = paramCity?.name || prev.tripCategory || allCities[0]?.name || 'New Delhi';
      const nextVehicle = paramVehicle || prev.vehicle || vehicles[0]?.name || '';
      return {
        ...prev,
        tripCategory: nextCity,
        pickup: paramPickup ?? (prev.pickup || nextCity),
        destination: paramDestination ?? prev.destination,
        vehicle: nextVehicle
      };
    });
  }, [searchKey, initialStateMatch, initialCityMatch, searchParams, vehicles, allCities]);

  const handleStateSelect = (stateSlug) => {
    setSelectedState(stateSlug);
    if (stateSlug === 'all') return;
    const targetState = rideStates.find((st) => st.slug === stateSlug);
    if (!targetState?.cities?.length) return;
    const alreadyInState = targetState.cities.some((city) => city.name === form.tripCategory);
    if (!alreadyInState) {
      setForm((prev) => ({ ...prev, tripCategory: targetState.cities[0].name }));
    }
  };

  const selectedStateObj = rideStates.find((st) => st.slug === selectedState);

  const matchedRoute = useMemo(() => {
    const p = (form.pickup || '').trim().toLowerCase();
    const d = (form.destination || '').trim().toLowerCase();
    if (!p || !d || !routes.length) return null;
    return (
      routes.find((r) => {
        const from = (r.from || '').toLowerCase();
        const to = (r.to || '').toLowerCase();
        return (from.includes(p) || p.includes(from)) && (to.includes(d) || d.includes(to));
      }) || null
    );
  }, [form.pickup, form.destination, routes]);

  const {
    estimate: routeEstimate,
    loading: estimateLoading,
    error: estimateError,
    reload: reloadEstimate
  } = useDebouncedEstimate(
    {
      mode: 'route',
      routeSlug: matchedRoute?.slug,
      vehicle: form.vehicle,
      tripType: 'One-way'
    },
    { enabled: Boolean(matchedRoute?.slug && form.vehicle) }
  );

  const selectedVehicleObj = useMemo(() => {
    const clean = (form.vehicle || '').trim().toLowerCase();
    return vehicles.find((v) => v.name.toLowerCase() === clean) || vehicles[0] || null;
  }, [vehicles, form.vehicle]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = collectValidationErrors([
      ['pickup', validateRequiredText(form.pickup, 'Pickup Location')],
      ['destination', validateRequiredText(form.destination, 'Destination')],
      ['name', validateNameField(form.name)],
      ['phone', validatePhoneField(form.phone)]
    ]);
    if (!check.valid) {
      setFieldErrors(check.errors);
      setMsg(check.summary);
      return;
    }
    setFieldErrors({});
    try {
      await submitInquiry({
        ...form,
        ...(matchedRoute?.slug ? { routeSlug: matchedRoute.slug, selectedRoute: matchedRoute.route, distanceKm: matchedRoute.distanceKm } : {}),
        preferredCurrency: currency,
        state: selectedStateObj?.name || findDestinationCity(allCities, form.tripCategory)?.stateName || 'All States',
        serviceCategory: matchedRoute ? 'Outstation Route Booking' : 'Ride Booking',
        sourcePage
      });
      setMsg('Ride request received! Our team will confirm availability and final fare.');
    } catch {
      setMsg('Backend offline right now. Please call 7374817474 or WhatsApp us.');
    }
  };

  return (
    <div className="book-ride-panel">
      {showHeading && (
        <div className="book-ride-panel-head">
          <div>
            <span className="section-kicker"><CarFront size={13} /> {t('nav.fleet')}</span>
            <h2>{t('pages.bookRideTitle')}</h2>
          </div>
          <span className="book-ride-state-badge">
            <MapPin size={14} /> {selectedStateObj ? selectedStateObj.name : t('pages.allStates')}
          </span>
        </div>
      )}

      {statesError && rideStates.length === 0 && (
        <ApiErrorState message={statesError} onRetry={reloadStates} />
      )}

      <div className="book-ride-state-selector" role="group" aria-label={t('nav.exploreByState')}>
        <span className="label">{t('nav.exploreByState')}</span>
        <div className="book-ride-state-pills">
          <button
            type="button"
            className={`book-ride-state-pill ${selectedState === 'all' ? 'is-active' : ''}`}
            aria-pressed={selectedState === 'all'}
            onClick={() => handleStateSelect('all')}
          >
            {t('pages.allStates')}
          </button>
          {rideStates.map((state) => (
            <button
              key={state.slug}
              type="button"
              className={`book-ride-state-pill ${selectedState === state.slug ? 'is-active' : ''}`}
              aria-pressed={selectedState === state.slug}
              onClick={() => handleStateSelect(state.slug)}
            >
              {state.name}
            </button>
          ))}
        </div>
      </div>

      <form className="card book-ride-form-card" noValidate onSubmit={handleSubmit}>
        <div className="card-body">
          <div className="grid-2">
            <div className="form-group">
              <label className="label">{t('pages.tripCategory')}</label>
              <select
                className="select"
                disabled={statesLoading && availableCities.length === 0}
                value={availableCities.some((c) => c.name === form.tripCategory) ? form.tripCategory : (availableCities[0]?.name || '')}
                onChange={(e) => setForm({ ...form, tripCategory: e.target.value })}
              >
                {statesLoading && availableCities.length === 0 ? (
                  <option value="">Loading destinations…</option>
                ) : selectedState === 'all' ? (
                  rideStates.map((state) => (
                    <optgroup key={state.slug} label={state.name}>
                      {(state.cities || []).map((city) => (
                        <option key={city.slug} value={city.name}>{city.name}</option>
                      ))}
                    </optgroup>
                  ))
                ) : (
                  availableCities.map((city) => (
                    <option key={city.slug} value={city.name}>{city.name}</option>
                  ))
                )}
              </select>
            </div>
            <div className="form-group">
              <label className="label">{t('pages.preferredVehicle')}</label>
              <select
                className="select"
                value={form.vehicle}
                onChange={(e) => setForm({ ...form, vehicle: e.target.value })}
              >
                {vehicles.length ? (
                  vehicles.map((car) => (
                    <option key={car.slug || car.id} value={car.name}>{car.name} ({car.passengers})</option>
                  ))
                ) : (
                  <option value={form.vehicle || ''}>{form.vehicle || 'Loading vehicles...'}</option>
                )}
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="label" htmlFor="book-ride-pickup">{t('pages.pickupLocation')} *</label>
              <PickupCityDropdown
                id="book-ride-pickup"
                required
                groups={pickupGroups}
                displayMode="city"
                allowStateSelection={false}
                inputClassName={fieldErrors.pickup ? 'is-invalid' : ''}
                placeholder="Select State → Pickup City (e.g. Rajasthan → Jaipur, Jaisalmer...)"
                value={form.pickup}
                onChange={(nextVal) => {
                  setForm({ ...form, pickup: nextVal });
                  if (fieldErrors.pickup) setFieldErrors((prev) => ({ ...prev, pickup: '' }));
                }}
                ariaLabel={t('pages.pickupLocation')}
              />
              {fieldErrors.pickup && <span className="field-error-msg">{fieldErrors.pickup}</span>}
            </div>
            <div className="form-group">
              <label className="label">{t('pages.destination')} *</label>
              <input
                required
                className={`input ${fieldErrors.destination ? 'is-invalid' : ''}`}
                placeholder={form.tripCategory}
                value={form.destination}
                onChange={(e) => {
                  setForm({ ...form, destination: e.target.value });
                  if (fieldErrors.destination) setFieldErrors((prev) => ({ ...prev, destination: '' }));
                }}
              />
              {fieldErrors.destination && <span className="field-error-msg">{fieldErrors.destination}</span>}
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="label">{t('pages.pickupDate')}</label>
              <input
                type="date"
                className="input"
                value={form.pickupDate}
                onChange={(e) => setForm({ ...form, pickupDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="label">{t('pages.pickupTime')}</label>
              <input
                type="time"
                className="input"
                value={form.pickupTime}
                onChange={(e) => setForm({ ...form, pickupTime: e.target.value })}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="label">{t('pages.name')} *</label>
              <input
                required
                className={`input ${fieldErrors.name ? 'is-invalid' : ''}`}
                placeholder="Full name"
                value={form.name}
                onChange={(e) => {
                  setForm({ ...form, name: e.target.value });
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                }}
              />
              {fieldErrors.name && <span className="field-error-msg">{fieldErrors.name}</span>}
            </div>
            <div className="form-group">
              <label className="label">{t('pages.phone')} (10 digits) *</label>
              <input
                required
                type="tel"
                inputMode="numeric"
                className={`input ${fieldErrors.phone ? 'is-invalid' : ''}`}
                placeholder="10-digit mobile (e.g. 9876543210)"
                value={form.phone}
                onChange={(e) => {
                  setForm({ ...form, phone: e.target.value });
                  if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
                }}
              />
              {fieldErrors.phone && <span className="field-error-msg">{fieldErrors.phone}</span>}
            </div>
          </div>

          {Object.values(fieldErrors).some(Boolean) && msg && (
            <div className="form-validation-banner" role="alert">{msg}</div>
          )}

          {matchedRoute ? (
            <div style={{ marginBottom: '1rem', padding: '0.75rem 1rem', borderRadius: 10, background: 'var(--theme-secondary)' }}>
              {estimateError ? (
                <ApiErrorState message={estimateError} onRetry={reloadEstimate} />
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.88rem' }}>
                    <strong>Matched Corridor:</strong> {matchedRoute.route} ({matchedRoute.distanceKm} km · {matchedRoute.estimatedDuration || matchedRoute.duration})
                    {routeEstimate && (
                      <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--theme-muted)', marginTop: 2 }}>
                        Chauffeur Highway Allowance: <del>{formatPrice(routeEstimate.breakdown?.waivedChauffeurAllowanceINR ?? 300)}</del> <strong>Free ({formatPrice(0)})</strong>
                      </span>
                    )}
                  </span>
                  <div style={{ color: 'var(--theme-primary)', textAlign: 'right' }}>
                    {estimateLoading || !routeEstimate ? 'Calculating fare…' : <PriceWithUsd amount={routeEstimate.estimatedTotalINR} prefix="Est. " className="price-dual-right" />}
                  </div>
                </div>
              )}
            </div>
          ) : selectedVehicleObj ? (
            <p className="muted" style={{ fontSize: '0.85rem', marginBottom: '0.9rem' }}>
              Active tariff for {selectedVehicleObj.name}: {formatPrice(selectedVehicleObj.rental12h80kmINR)} ({formatUsd(selectedVehicleObj.rental12h80kmINR)}) package (driver included) · {formatPrice(selectedVehicleObj.ratePerKmINR)}/km ({formatUsd(selectedVehicleObj.ratePerKmINR)}/km) outstation. Final quote confirmed after destination review.
            </p>
          ) : null}

          <button type="submit" className="btn btn-primary">{t('pages.submitRideRequest')}</button>
          {msg && <p style={{ marginTop: 12, fontWeight: 600 }}>{msg}</p>}
        </div>
      </form>
    </div>
  );
}
