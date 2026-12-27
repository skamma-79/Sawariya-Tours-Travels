import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CarFront, Check, Clock, Gauge, ShieldCheck, UserCheck } from 'lucide-react';
import { findDestinationCity, findDestinationState } from '../../utils/customTrip';
import { useCatalog } from '../../context/CatalogContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useDebouncedEstimate } from '../../hooks/useDebouncedEstimate';
import { submitInquiry } from '../../services/api';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../common/AsyncState';

const HOUR_PRESETS = [12, 14, 15, 18, 24];
const KM_PRESETS = [80, 100, 120, 160, 220];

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

  const [selectedState, setSelectedState] = useState('rajasthan');

  const [vehicleId, setVehicleId] = useState(() => selectedVehicleId || '');

  const [withChauffeur, setWithChauffeur] = useState(() => {
    const param = searchParams.get('chauffeur');
    if (param === 'false' || param === '0') return false;
    return true;
  });

  const [hours, setHours] = useState(12);
  const [kilometers, setKilometers] = useState(80);
  const [pickupCity, setPickupCity] = useState(() => searchParams.get('city') || searchParams.get('pickup') || 'Jaipur');
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('');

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
    const paramChauffeur = searchParams.get('chauffeur');
    const paramState = initialStateMatch;
    const paramCity = initialCityMatch;

    if (paramChauffeur === 'false' || paramChauffeur === '0') setWithChauffeur(false);
    else if (paramChauffeur === 'true' || paramChauffeur === '1') setWithChauffeur(true);

    if (paramState) {
      setSelectedState(paramState.slug);
      if (paramState.cities?.[0]) setPickupCity(paramState.cities[0].name);
    } else if (paramCity) {
      setSelectedState(paramCity.stateSlug);
      setPickupCity(paramCity.name);
    } else if (rideStates.length && !rideStates.some((st) => st.slug === selectedState)) {
      const firstState = rideStates[0];
      setSelectedState(firstState.slug);
      if (firstState.cities?.[0]) setPickupCity(firstState.cities[0].name);
    }
  }, [searchParams, initialStateMatch, initialCityMatch, rideStates, selectedState]);

  const normalizedHours = Math.max(12, Number(hours) || 12);
  const normalizedKm = Math.max(80, Number(kilometers) || 80);
  const extraHours = Math.max(0, normalizedHours - 12);
  const extraKm = Math.max(0, normalizedKm - 80);

  const selectedVehicleObj = !vehiclesLoading && !vehiclesError && vehicles.length
    ? (vehicles.find((car) => (car.slug || car.id) === vehicleId) || vehicles[0])
    : null;

  const {
    estimate,
    loading: estimateLoading,
    error: estimateError,
    reload: reloadEstimate
  } = useDebouncedEstimate(
    {
      mode: 'rental_12h',
      vehicle: selectedVehicleObj?.slug || selectedVehicleObj?.name,
      withChauffeur,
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await submitInquiry({
        vehicle: activeCar.name,
        withChauffeur,
        rentalMode: withChauffeur ? 'Flexible Car Rental (With Chauffeur)' : 'Flexible Car Rental (Car-Only / No Chauffeur)',
        basePackage: '12 Hours / 80 km',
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
        `Car rental request submitted for ${activeCar.name} (${normalizedHours} hrs / ${normalizedKm} km, ${
          withChauffeur ? 'With Chauffeur' : 'Car-Only Without Chauffeur'
        }). Our Jaipur desk will confirm availability shortly.`
      );
    } catch {
      setStatus('Backend offline right now — please call 7374817474 / 8561997438 or WhatsApp us.');
    }
  };

  return (
    <div className="rental-builder-shell" id="car-rental-builder">
      <div className="rental-builder-head">
        <div>
          <span className="section-kicker"><CarFront size={13} /> FLEXIBLE CAR RENTAL · NO FIXED DESTINATION</span>
          <h2>Rent a Car Your Way (12 Hrs / 80 km Base)</h2>
          <p className="muted">
            Pure flexible vehicle hire — we do not restrict where you drive. Start with a 12-hour / 80 km base pack; extra hours beyond 12 hrs and extra distance beyond 80 km are calculated transparently.
          </p>
        </div>
        <div className="rental-limit-badges">
          <span><Clock size={14} /> Base Pack: 12 Hours</span>
          <span><Gauge size={14} /> Limit Included: 80 km</span>
          <span><UserCheck size={14} /> Chauffeur: {withChauffeur ? 'Included (Default)' : 'Car-Only'}</span>
        </div>
      </div>

      <form className="rental-builder-grid" onSubmit={handleSubmit}>
        <div className="rental-config-panel">
          <div className="rental-step-block">
            <span className="label">1. Select Your Rental Car</span>
            <div className="rental-car-pills" role="radiogroup" aria-label="Select rental car">
              {vehicles.map((car) => {
                const carSlug = car.slug || car.id;
                const isSelected = carSlug === (activeCar.slug || activeCar.id);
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
                    <span>{formatPrice(car.rental12h80kmINR)} · 12h/80km</span>
                    <small>+{formatPrice(car.extraHourINR)}/hr · +{formatPrice(car.ratePerKmINR)}/km</small>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rental-chauffeur-toggle">
            <label className={`chauffeur-check-card ${withChauffeur ? 'is-checked' : ''}`}>
              <input
                type="checkbox"
                checked={withChauffeur}
                onChange={(e) => setWithChauffeur(e.target.checked)}
              />
              <div className="chauffeur-check-copy">
                <div className="chauffeur-check-title">
                  <strong>Include Private Chauffeur</strong>
                  <span className="chauffeur-status-pill">
                    {withChauffeur ? `Checked (Default · +${formatPrice(activeCar.chauffeurFee12hINR)})` : 'Unchecked · Car-Only Hire'}
                  </span>
                </div>
                <p>
                  {withChauffeur
                    ? 'Verified chauffeur included by default for stress-free driving. Uncheck this box anytime if you only want the car.'
                    : 'You have chosen Car-Only rental (without chauffeur). Check again anytime if you want a private driver included.'}
                </p>
              </div>
            </label>
          </div>

          <div className="rental-sliders-grid">
            <div className="rental-meter-box">
              <div className="rental-meter-head">
                <label className="label" htmlFor="rental-hours-input">Duration Needed (Hours)</label>
                <strong>{normalizedHours} hrs {extraHours > 0 ? `(+${extraHours} extra hrs)` : '(Base 12 hrs)'}</strong>
              </div>
              <input
                id="rental-hours-input"
                type="range"
                min={12}
                max={24}
                step={1}
                value={normalizedHours}
                onChange={(e) => setHours(Number(e.target.value))}
              />
              <div className="rental-preset-row">
                {HOUR_PRESETS.map((hr) => (
                  <button
                    key={hr}
                    type="button"
                    className={`rental-preset-btn ${normalizedHours === hr ? 'is-active' : ''}`}
                    onClick={() => setHours(hr)}
                  >
                    {hr} hrs
                  </button>
                ))}
              </div>
              <small className="rental-rate-note">
                After 12 hrs: <strong>+{formatPrice(activeCar.extraHourINR)} / extra hour</strong>
              </small>
            </div>

            <div className="rental-meter-box">
              <div className="rental-meter-head">
                <label className="label" htmlFor="rental-km-input">Estimated Distance (km)</label>
                <strong>{normalizedKm} km {extraKm > 0 ? `(+${extraKm} extra km)` : '(Base 80 km)'}</strong>
              </div>
              <input
                id="rental-km-input"
                type="range"
                min={80}
                max={300}
                step={10}
                value={normalizedKm}
                onChange={(e) => setKilometers(Number(e.target.value))}
              />
              <div className="rental-preset-row">
                {KM_PRESETS.map((kmVal) => (
                  <button
                    key={kmVal}
                    type="button"
                    className={`rental-preset-btn ${normalizedKm === kmVal ? 'is-active' : ''}`}
                    onClick={() => setKilometers(kmVal)}
                  >
                    {kmVal} km
                  </button>
                ))}
              </div>
              <small className="rental-rate-note">
                After 80 km: <strong>+{formatPrice(activeCar.ratePerKmINR)} / extra km</strong>
              </small>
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
                className="input"
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="rental-phone">Phone / WhatsApp *</label>
              <input
                id="rental-phone"
                type="tel"
                required
                className="input"
                placeholder="+91 98XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>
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
                  <dt>12 Hrs / 80 km Base Car Rental</dt>
                  <dd>{estimateLoading || !estimate ? 'Calculating…' : formatPrice(estimate.baseINR)}</dd>
                </div>
                <div>
                  <dt>Private Chauffeur ({withChauffeur ? 'Included' : 'Unchecked · Car-Only'})</dt>
                  <dd>{estimateLoading || !estimate ? 'Calculating…' : formatPrice(estimate.driverAllowanceINR)}</dd>
                </div>
                <div>
                  <dt>
                    Extra Hours Beyond 12 hrs
                    <small>{extraHours} hr × {formatPrice(activeCar.extraHourINR)}/hr</small>
                  </dt>
                  <dd>{estimateLoading || !estimate ? 'Calculating…' : formatPrice(estimate.breakdown?.extraHourCostINR ?? 0)}</dd>
                </div>
                <div>
                  <dt>
                    Extra Distance Beyond 80 km
                    <small>{extraKm} km × {formatPrice(activeCar.ratePerKmINR)}/km</small>
                  </dt>
                  <dd>{estimateLoading || !estimate ? 'Calculating…' : formatPrice(estimate.breakdown?.extraKmCostINR ?? 0)}</dd>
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
                <small>Indicative estimate; state permits/tolls billed at actuals if driven outside city limits.</small>
              </div>
            </>
          )}

          <button type="submit" className="btn btn-accent" style={{ width: '100%' }}>
            Request {withChauffeur ? 'Chauffeur' : 'Car-Only'} Rental
          </button>
          {status && <p className="rental-submit-msg">{status}</p>}
        </aside>
      </form>
    </div>
  );
}
