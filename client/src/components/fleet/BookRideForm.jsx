import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CarFront, MapPin } from 'lucide-react';
import { INITIAL_FLEET } from '../../data/catalog';
import { ALL_RIDE_CITIES, RIDE_STATES, findRideCity, findRideState } from '../../data/rideDestinations';
import { useLanguage } from '../../context/LanguageContext';
import { submitInquiry } from '../../services/api';

const resolveVehicleName = (param) => {
  if (!param) return null;
  const normalized = param.trim().toLowerCase();
  const match = INITIAL_FLEET.find(
    (car) => car.id.toLowerCase() === normalized || car.name.toLowerCase() === normalized
  );
  return match ? match.name : param;
};

export default function BookRideForm({ sourcePage = '/book-a-ride', showHeading = false }) {
  const [searchParams] = useSearchParams();
  const { t } = useLanguage();
  const [msg, setMsg] = useState('');

  const initialCityMatch = useMemo(
    () => findRideCity(searchParams.get('city') || searchParams.get('tripCategory') || searchParams.get('destination')),
    [searchParams]
  );
  const initialStateMatch = useMemo(
    () => findRideState(searchParams.get('state')),
    [searchParams]
  );

  const [selectedState, setSelectedState] = useState(() => {
    if (initialStateMatch) return initialStateMatch.id;
    if (initialCityMatch) return initialCityMatch.stateId;
    return 'all';
  });

  const [form, setForm] = useState(() => ({
    tripCategory: initialCityMatch?.name || ALL_RIDE_CITIES[0]?.name || 'Jaipur',
    pickup: searchParams.get('pickup') || '',
    destination: searchParams.get('destination') || '',
    pickupDate: '',
    pickupTime: '',
    passengers: 2,
    vehicle: resolveVehicleName(searchParams.get('vehicle')) || INITIAL_FLEET[0].name,
    name: '',
    phone: ''
  }));

  const visibleStates = useMemo(() => {
    if (selectedState === 'all') return RIDE_STATES;
    const active = RIDE_STATES.find((st) => st.id === selectedState);
    return active ? [active] : RIDE_STATES;
  }, [selectedState]);

  const availableCities = useMemo(
    () => visibleStates.flatMap((st) => st.cities),
    [visibleStates]
  );

  useEffect(() => {
    const paramState = findRideState(searchParams.get('state'));
    const paramCity = findRideCity(searchParams.get('city') || searchParams.get('tripCategory'));
    const paramPickup = searchParams.get('pickup');
    const paramDestination = searchParams.get('destination');
    const paramVehicle = resolveVehicleName(searchParams.get('vehicle'));

    if (paramState || paramCity || paramPickup || paramDestination || paramVehicle) {
      const nextStateId = paramState?.id || paramCity?.stateId;
      if (nextStateId) {
        setSelectedState(nextStateId);
      }
      setForm((prev) => ({
        ...prev,
        tripCategory: paramCity ? paramCity.name : prev.tripCategory,
        pickup: paramPickup ?? prev.pickup,
        destination: paramDestination ?? prev.destination,
        vehicle: paramVehicle || prev.vehicle
      }));
    }
  }, [searchParams]);

  const handleStateSelect = (stateId) => {
    setSelectedState(stateId);
    if (stateId === 'all') return;
    const targetState = RIDE_STATES.find((st) => st.id === stateId);
    if (!targetState?.cities.length) return;
    const alreadyInState = targetState.cities.some((city) => city.name === form.tripCategory);
    if (!alreadyInState) {
      setForm((prev) => ({ ...prev, tripCategory: targetState.cities[0].name }));
    }
  };

  const selectedStateObj = RIDE_STATES.find((st) => st.id === selectedState);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await submitInquiry({
        ...form,
        state: selectedStateObj?.name || findRideCity(form.tripCategory)?.stateName || 'All States',
        serviceCategory: 'Ride Booking',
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
          {RIDE_STATES.map((state) => (
            <button
              key={state.id}
              type="button"
              className={`book-ride-state-pill ${selectedState === state.id ? 'is-active' : ''}`}
              aria-pressed={selectedState === state.id}
              onClick={() => handleStateSelect(state.id)}
            >
              {state.name}
            </button>
          ))}
        </div>
      </div>

      <form className="card book-ride-form-card" onSubmit={handleSubmit}>
        <div className="card-body">
          <div className="grid-2">
            <div className="form-group">
              <label className="label">{t('pages.tripCategory')}</label>
              <select
                className="select"
                value={availableCities.some((c) => c.name === form.tripCategory) ? form.tripCategory : (availableCities[0]?.name || '')}
                onChange={(e) => setForm({ ...form, tripCategory: e.target.value })}
              >
                {selectedState === 'all'
                  ? RIDE_STATES.map((state) => (
                      <optgroup key={state.id} label={state.name}>
                        {state.cities.map((city) => (
                          <option key={city.id} value={city.name}>{city.name}</option>
                        ))}
                      </optgroup>
                    ))
                  : availableCities.map((city) => (
                      <option key={city.id} value={city.name}>{city.name}</option>
                    ))}
              </select>
            </div>
            <div className="form-group">
              <label className="label">{t('pages.preferredVehicle')}</label>
              <select
                className="select"
                value={form.vehicle}
                onChange={(e) => setForm({ ...form, vehicle: e.target.value })}
              >
                {INITIAL_FLEET.map((car) => (
                  <option key={car.id} value={car.name}>{car.name} ({car.passengers})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="label">{t('pages.pickupLocation')}</label>
              <input
                required
                className="input"
                placeholder={form.tripCategory}
                value={form.pickup}
                onChange={(e) => setForm({ ...form, pickup: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="label">{t('pages.destination')}</label>
              <input
                required
                className="input"
                placeholder={form.tripCategory}
                value={form.destination}
                onChange={(e) => setForm({ ...form, destination: e.target.value })}
              />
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
              <label className="label">{t('pages.name')}</label>
              <input
                required
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="label">{t('pages.phone')}</label>
              <input
                required
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary">{t('pages.submitRideRequest')}</button>
          {msg && <p style={{ marginTop: 12, fontWeight: 600 }}>{msg}</p>}
        </div>
      </form>
    </div>
  );
}
