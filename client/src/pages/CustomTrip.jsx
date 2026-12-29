import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, MapPin, Navigation, Plus, Search, X } from 'lucide-react';
import { submitInquiry } from '../services/api';
import {
  collectValidationErrors,
  validateEmailField,
  validateNameField,
  validatePhoneField,
  validatePositiveNumber,
  validateRequiredText
} from '../utils/inquiryValidation';
import { useCatalog } from '../context/CatalogContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useDebouncedEstimate } from '../hooks/useDebouncedEstimate';
import { ApiErrorState } from '../components/common/AsyncState';

const FALLBACK_STATES = [
  'Delhi / NCR',
  'Uttar Pradesh',
  'Rajasthan',
  'Goa',
  'Kerala',
  'Kashmir',
  'Himachal Pradesh'
];

const PREFERRED_STATE_ORDER = {
  delhi: 1,
  'uttar-pradesh': 2,
  rajasthan: 3
};

const ACCOMMODATION_OPTIONS = [
  'No hotel required',
  'Budget stay',
  'Standard Stay',
  'Premium hotel',
  'Luxury hotel'
];

const splitTokens = (value = '') =>
  String(value)
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

const toggleUniqueToken = (currentValue, token) => {
  const existing = splitTokens(currentValue);
  const exists = existing.some((item) => item.toLowerCase() === token.toLowerCase());
  if (exists) {
    return existing.filter((item) => item.toLowerCase() !== token.toLowerCase()).join(', ');
  }
  return [...existing, token].join(', ');
};

const removeTokenAt = (currentValue, targetToken) =>
  splitTokens(currentValue)
    .filter((item) => item.toLowerCase() !== targetToken.toLowerCase())
    .join(', ');

export default function CustomTrip() {
  const [searchParams] = useSearchParams();
  const { vehicles, rideStates } = useCatalog();
  const { formatPrice, currency } = useCurrency();
  const { language } = useLanguage();
  const [step, setStep] = useState(1);
  const [status, setStatus] = useState('');
  const [placeQuery, setPlaceQuery] = useState('');
  const [customPlaceInput, setCustomPlaceInput] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const orderedStates = useMemo(() => {
    return [...rideStates].sort((a, b) => {
      const rankA = PREFERRED_STATE_ORDER[a.slug] ?? 10;
      const rankB = PREFERRED_STATE_ORDER[b.slug] ?? 10;
      if (rankA !== rankB) return rankA - rankB;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [rideStates]);

  const pickupStateOptions = useMemo(() => {
    if (orderedStates.length) return orderedStates.map((st) => st.name);
    return FALLBACK_STATES;
  }, [orderedStates]);

  const destinationStateOptions = useMemo(
    () => [...pickupStateOptions, 'Multi-State / Pan-India'],
    [pickupStateOptions]
  );

  const vehicleOptions = vehicles.map((car) => car.name);

  const buildInitialForm = () => {
    const paramAccommodation = searchParams.get('accommodation');
    const paramVehicle = searchParams.get('vehicle');
    return {
      pickupState: searchParams.get('pickupState') || 'Delhi / NCR',
      pickupCity: searchParams.get('pickup') || 'New Delhi',
      pickupPoint: '',
      destinationState: searchParams.get('state') || 'Rajasthan',
      cities: searchParams.get('cities') || 'Jaipur, Udaipur',
      days: Number(searchParams.get('days')) || 4,
      nights: searchParams.get('nights') !== null ? Number(searchParams.get('nights')) : 3,
      adults: 2,
      children: 0,
      accommodation: ACCOMMODATION_OPTIONS.includes(paramAccommodation) ? paramAccommodation : 'Standard Stay',
      vehicle: paramVehicle || '',
      preferences: searchParams.get('preferences') || '',
      name: '',
      phone: '',
      email: ''
    };
  };

  const [form, setForm] = useState(buildInitialForm);
  const prefilledFrom = searchParams.get('state');

  const activePickupStateObj = useMemo(
    () => orderedStates.find((st) => st.name.toLowerCase() === String(form.pickupState || '').toLowerCase()) || orderedStates[0] || null,
    [orderedStates, form.pickupState]
  );

  const pickupCitiesForState = useMemo(() => {
    const list = (activePickupStateObj?.cities || []).map((c) => c.name).filter(Boolean);
    if (list.length) return list;
    return [form.pickupCity || 'New Delhi'];
  }, [activePickupStateObj, form.pickupCity]);

  useEffect(() => {
    if (!vehicles.length) return;
    setForm((prev) => {
      if (prev.vehicle && vehicleOptions.includes(prev.vehicle)) return prev;
      return {
        ...prev,
        vehicle: vehicleOptions.find((name) => name.includes('Ertiga')) || vehicleOptions[0] || ''
      };
    });
  }, [vehicles, vehicleOptions]);

  useEffect(() => {
    if (
      searchParams.get('state') ||
      searchParams.get('pickupState') ||
      searchParams.get('pickup') ||
      searchParams.get('cities') ||
      searchParams.get('days') ||
      searchParams.get('nights') ||
      searchParams.get('accommodation') ||
      searchParams.get('vehicle') ||
      searchParams.get('preferences')
    ) {
      setForm((prev) => {
        const paramAccommodation = searchParams.get('accommodation');
        const paramVehicle = searchParams.get('vehicle');
        return {
          ...prev,
          pickupState: searchParams.get('pickupState') || prev.pickupState,
          pickupCity: searchParams.get('pickup') || prev.pickupCity,
          destinationState: searchParams.get('state') || prev.destinationState,
          cities: searchParams.get('cities') || prev.cities,
          days: searchParams.get('days') ? Number(searchParams.get('days')) || prev.days : prev.days,
          nights: searchParams.get('nights') !== null ? Number(searchParams.get('nights')) : prev.nights,
          accommodation: ACCOMMODATION_OPTIONS.includes(paramAccommodation) ? paramAccommodation : prev.accommodation,
          vehicle: paramVehicle || prev.vehicle,
          preferences: searchParams.get('preferences') ?? prev.preferences
        };
      });
      setStep(1);
    }
  }, [searchParams]);

  const filteredCatalog = useMemo(() => {
    const q = placeQuery.trim().toLowerCase();
    return orderedStates
      .map((st) => {
        const stateMatch = !q || (st.name || '').toLowerCase().includes(q) || (st.themeName || '').toLowerCase().includes(q);
        const cities = (st.cities || [])
          .map((city) => {
            const rawPlaces = Array.isArray(city.attractions) && city.attractions.length
              ? city.attractions
              : (Array.isArray(city.highlights) ? city.highlights : []);
            const cityMatch =
              stateMatch ||
              (city.name || '').toLowerCase().includes(q) ||
              (city.subtitle || '').toLowerCase().includes(q);
            const matchingPlaces = q && !cityMatch
              ? rawPlaces.filter((place) => String(place).toLowerCase().includes(q))
              : rawPlaces;

            if (!cityMatch && matchingPlaces.length === 0) return null;
            return {
              slug: city.slug,
              name: city.name,
              subtitle: city.subtitle,
              places: matchingPlaces
            };
          })
          .filter(Boolean);

        if (!cities.length) return null;
        return {
          slug: st.slug,
          name: st.name,
          cities
        };
      })
      .filter(Boolean);
  }, [orderedStates, placeQuery]);

  const handlePickupStateChange = (nextStateName) => {
    const stateObj = orderedStates.find((st) => st.name === nextStateName);
    const firstCity = stateObj?.cities?.[0]?.name || nextStateName;
    setForm((prev) => ({
      ...prev,
      pickupState: nextStateName,
      pickupCity: firstCity
    }));
  };

  const selectedTokens = useMemo(() => splitTokens(form.cities), [form.cities]);
  const selectedTokenSet = useMemo(
    () => new Set(selectedTokens.map((t) => t.toLowerCase())),
    [selectedTokens]
  );

  const handlePickPlaceOrCity = (stateName, cityName, placeName = '') => {
    const token = placeName ? `${placeName} (${cityName})` : cityName;
    setForm((prev) => {
      const nextCities = toggleUniqueToken(prev.cities, token);
      const nextList = splitTokens(nextCities);
      const isAdding = nextList.length > splitTokens(prev.cities).length;
      let nextState = prev.destinationState;
      if (isAdding) {
        if (!prev.cities.trim() || prev.destinationState === stateName) {
          nextState = stateName;
        } else {
          nextState = 'Multi-State / Pan-India';
        }
      } else if (nextList.length === 0) {
        nextState = stateName;
      }
      return {
        ...prev,
        destinationState: nextState,
        cities: nextCities
      };
    });
  };

  const handleAddCustomPlace = () => {
    const clean = customPlaceInput.trim();
    if (!clean) return;
    setForm((prev) => ({
      ...prev,
      cities: splitTokens(prev.cities).some((item) => item.toLowerCase() === clean.toLowerCase())
        ? prev.cities
        : [...splitTokens(prev.cities), clean].join(', ')
    }));
    setCustomPlaceInput('');
  };

  const pickupSummary = form.pickupPoint.trim()
    ? `${form.pickupCity}, ${form.pickupState} (${form.pickupPoint.trim()})`
    : `${form.pickupCity}, ${form.pickupState}`;

  const {
    estimate,
    loading: estimateLoading,
    error: estimateError,
    reload: reloadEstimate
  } = useDebouncedEstimate({
    mode: 'custom_trip',
    days: Number(form.days) || 1,
    nights: Number(form.nights) || 0,
    accommodation: form.accommodation,
    vehicle: form.vehicle || 'Maruti Suzuki Ertiga'
  });

  const validateStepBeforeAdvance = (currentStep) => {
    const checks = [];
    if (currentStep === 1) {
      checks.push(['pickupCity', validateRequiredText(form.pickupCity, 'Pickup City')]);
      checks.push(['cities', validateRequiredText(form.cities, 'Selected Cities & Places')]);
    } else if (currentStep === 2) {
      checks.push(['days', validatePositiveNumber(form.days, 'Days', { min: 1, max: 90 })]);
      checks.push(['nights', validatePositiveNumber(form.nights, 'Nights', { min: 0, max: 90 })]);
    } else if (currentStep === 3) {
      checks.push(['adults', validatePositiveNumber(form.adults, 'Adults', { min: 1, max: 100 })]);
      checks.push(['children', validatePositiveNumber(form.children, 'Children', { min: 0, max: 100 })]);
    }
    const check = collectValidationErrors(checks);
    if (!check.valid) {
      setFieldErrors(check.errors);
      setStatus(check.summary);
      return false;
    }
    setFieldErrors({});
    setStatus('');
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = collectValidationErrors([
      ['pickupCity', validateRequiredText(form.pickupCity, 'Pickup City')],
      ['cities', validateRequiredText(form.cities, 'Selected Cities & Places')],
      ['days', validatePositiveNumber(form.days, 'Days', { min: 1, max: 90 })],
      ['nights', validatePositiveNumber(form.nights, 'Nights', { min: 0, max: 90 })],
      ['adults', validatePositiveNumber(form.adults, 'Adults', { min: 1, max: 100 })],
      ['name', validateNameField(form.name)],
      ['phone', validatePhoneField(form.phone)],
      ['email', validateEmailField(form.email, { required: false })]
    ]);
    if (!check.valid) {
      setFieldErrors(check.errors);
      setStatus(check.summary);
      return;
    }
    setFieldErrors({});
    setStatus('Submitting...');
    try {
      await submitInquiry({
        ...form,
        state: form.pickupState,
        pickup: pickupSummary,
        destination: form.cities ? `${form.destinationState} (${form.cities})` : form.destinationState,
        serviceCategory: 'Custom Trip Builder',
        sourcePage: '/custom-trip',
        preferredLanguage: language,
        preferredCurrency: currency
      });
      setStatus('Inquiry saved! Our team will review and share your final quotation shortly.');
    } catch {
      setStatus('Could not reach backend server yet. Please use WhatsApp or Call (7374817474) for instant confirmation.');
    }
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        {prefilledFrom && (
          <span className="badge" style={{ marginBottom: 10 }}>
            Customizing {prefilledFrom} itinerary
          </span>
        )}
        <h1>Custom Trip Builder (8-Step Wizard)</h1>
        <p className="muted">Step {step} of 8 — Note: Generated estimates are quotation requests, not confirmed bookings.</p>
        <form className="card" noValidate onSubmit={handleSubmit}><div className="card-body">
          {step === 1 && (
            <div className="custom-step1-shell">
              <div className="custom-step-panel">
                <span className="label"><MapPin size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} /> 1A. Pickup Location (Where from?)</span>
                <div className="grid-3 custom-pickup-grid">
                  <div className="form-group">
                    <label className="label" htmlFor="ct-pickup-state">Pickup State</label>
                    <select
                      id="ct-pickup-state"
                      className="select"
                      value={pickupStateOptions.includes(form.pickupState) ? form.pickupState : pickupStateOptions[0]}
                      onChange={(e) => handlePickupStateChange(e.target.value)}
                    >
                      {pickupStateOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="label" htmlFor="ct-pickup-city">Pickup City</label>
                    <select
                      id="ct-pickup-city"
                      className="select"
                      value={pickupCitiesForState.includes(form.pickupCity) ? form.pickupCity : pickupCitiesForState[0]}
                      onChange={(e) => setForm({ ...form, pickupCity: e.target.value })}
                    >
                      {pickupCitiesForState.map((cityName) => <option key={cityName} value={cityName}>{cityName}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="label" htmlFor="ct-pickup-point">Hotel / Airport / Area (Optional)</label>
                    <input
                      id="ct-pickup-point"
                      className="input"
                      placeholder="e.g. IGI Airport / Hotel"
                      value={form.pickupPoint}
                      onChange={(e) => setForm({ ...form, pickupPoint: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="custom-step-panel">
                <span className="label"><Navigation size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} /> 1B. Search &amp; Choose Destination (States, Cities &amp; Places)</span>
                <div className="custom-place-search-box">
                  <Search size={16} aria-hidden="true" />
                  <input
                    type="search"
                    className="custom-place-search-input"
                    placeholder="Search any state, city or famous place (e.g. Delhi, Taj Mahal, Jaipur, Varanasi...)"
                    value={placeQuery}
                    onChange={(e) => setPlaceQuery(e.target.value)}
                    aria-label="Search destination states, cities and places"
                  />
                  {placeQuery && (
                    <button
                      type="button"
                      className="custom-search-clear"
                      onClick={() => setPlaceQuery('')}
                      aria-label="Clear destination search"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {filteredCatalog.length > 0 ? (
                  <div className="custom-search-results" role="region" aria-label="Destination states, cities and places">
                    {filteredCatalog.map((st) => (
                      <div className="custom-state-group" key={st.slug}>
                        <div className="custom-state-header">
                          <strong>{st.name}</strong>
                          <span>{st.cities.length} {st.cities.length === 1 ? 'city' : 'cities'}</span>
                        </div>
                        <div className="custom-state-cities">
                          {st.cities.map((city) => {
                            const isCityAdded = selectedTokenSet.has(city.name.toLowerCase());
                            return (
                              <div className="custom-city-block" key={`${st.slug}-${city.slug}`}>
                                <button
                                  type="button"
                                  aria-pressed={isCityAdded}
                                  className={`custom-city-chip ${isCityAdded ? 'is-selected' : ''}`}
                                  onClick={() => handlePickPlaceOrCity(st.name, city.name)}
                                >
                                  {isCityAdded ? <Check size={12} /> : <Plus size={12} />} {city.name}
                                  {city.subtitle && <small>{city.subtitle}</small>}
                                </button>
                                {city.places.length > 0 && (
                                  <div className="custom-places-row">
                                    {city.places.map((place) => {
                                      const placeToken = `${place} (${city.name})`;
                                      const isPlaceAdded = selectedTokenSet.has(placeToken.toLowerCase()) || selectedTokenSet.has(place.toLowerCase());
                                      return (
                                        <button
                                          type="button"
                                          key={`${city.slug}-${place}`}
                                          aria-pressed={isPlaceAdded}
                                          className={`custom-place-chip ${isPlaceAdded ? 'is-selected' : ''}`}
                                          onClick={() => handlePickPlaceOrCity(st.name, city.name, place)}
                                          title={isPlaceAdded ? `Remove ${place}` : `Add ${place} (${city.name}, ${st.name})`}
                                        >
                                          {isPlaceAdded ? '✓' : '+'} {place}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted" style={{ fontSize: '0.84rem', margin: '0.5rem 0' }}>
                    No matching state, city, or place found for "{placeQuery}". You can type any destination manually below.
                  </p>
                )}

                <div className="custom-selected-tray" aria-live="polite">
                  <div className="custom-selected-head">
                    <div>
                      <span className="label" style={{ marginBottom: 0 }}>
                        Selected Cities &amp; Places to Visit
                      </span>
                      <span className="custom-selected-count">
                        {selectedTokens.length} {selectedTokens.length === 1 ? 'place' : 'places'} added
                      </span>
                    </div>
                    {selectedTokens.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-outline route-filter-reset"
                        onClick={() => setForm((prev) => ({ ...prev, cities: '' }))}
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  {selectedTokens.length > 0 ? (
                    <div className="custom-selected-chips">
                      {selectedTokens.map((token) => (
                        <span className="custom-selected-tag" key={token}>
                          <span>{token}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${token}`}
                            onClick={() => setForm((prev) => ({ ...prev, cities: removeTokenAt(prev.cities, token) }))}
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="muted" style={{ fontSize: '0.8rem', margin: '0.45rem 0' }}>
                      No places added yet — click any city or place above, or add a custom place below.
                    </p>
                  )}

                  <div className="custom-selected-bottom-grid">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="label" htmlFor="ct-dest-state">Destination State / Region</label>
                      <select
                        id="ct-dest-state"
                        className="select"
                        value={destinationStateOptions.includes(form.destinationState) ? form.destinationState : 'Multi-State / Pan-India'}
                        onChange={(e) => setForm({ ...form, destinationState: e.target.value })}
                      >
                        {destinationStateOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="label" htmlFor="ct-dest-cities">Add Other City / Place</label>
                      <div className="custom-add-inline">
                        <input
                          id="ct-dest-cities"
                          className="input"
                          value={customPlaceInput}
                          onChange={(e) => setCustomPlaceInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomPlace();
                            }
                          }}
                          placeholder="Type city or temple/spot & press Add..."
                        />
                        <button type="button" className="btn btn-primary" onClick={handleAddCustomPlace}>
                          <Plus size={14} /> Add
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          {step === 2 && <div className="grid-2"><div className="form-group"><label className="label">2. Days</label><input type="number" className="input" min="1" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} /></div><div className="form-group"><label className="label">Nights</label><input type="number" className="input" min="0" value={form.nights} onChange={(e) => setForm({ ...form, nights: e.target.value })} /></div></div>}
          {step === 3 && <div className="grid-2"><div className="form-group"><label className="label">3. Adults</label><input type="number" className="input" min="1" value={form.adults} onChange={(e) => setForm({ ...form, adults: e.target.value })} /></div><div className="form-group"><label className="label">Children</label><input type="number" className="input" min="0" value={form.children} onChange={(e) => setForm({ ...form, children: e.target.value })} /></div></div>}
          {step === 4 && <div className="form-group"><label className="label">4. Accommodation (Optional Hotel Stay)</label><select className="select" value={form.accommodation} onChange={(e) => setForm({ ...form, accommodation: e.target.value })}>{ACCOMMODATION_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></div>}
          {step === 5 && (
            <div className="form-group">
              <label className="label">5. Vehicle Preference</label>
              <select className="select" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })}>
                {vehicleOptions.length ? (
                  vehicleOptions.map((option) => <option key={option}>{option}</option>)
                ) : (
                  <option value={form.vehicle || ''}>{form.vehicle || 'Loading fleet...'}</option>
                )}
              </select>
            </div>
          )}
          {step === 6 && <div className="form-group"><label className="label">6. Additional Preferences</label><textarea className="textarea" rows="4" value={form.preferences} onChange={(e) => setForm({ ...form, preferences: e.target.value })} placeholder="Sightseeing, hotel category, food, extra stops, special requests..." /></div>}
          {step === 7 && (
            <div>
              <h3>7. Trip Summary</h3>
              <p><strong>Pickup:</strong> {pickupSummary}</p>
              <p><strong>Destination:</strong> {form.destinationState} ({form.cities}) • {form.days}D/{form.nights}N • {form.adults} Adults, {form.children} Children • {form.vehicle} • {form.accommodation}</p>
              {estimateError ? (
                <ApiErrorState message={estimateError} onRetry={reloadEstimate} />
              ) : (
                <h4>
                  Indicative Quotation Estimate:{' '}
                  {estimateLoading || !estimate ? 'Calculating…' : formatPrice(estimate.estimatedTotalINR)}
                </h4>
              )}
            </div>
          )}
          {step === 8 && (
            <div>
              <h3>8. Submit Inquiry</h3>
              <div className="form-group">
                <label className="label" htmlFor="ct-name">Full Name *</label>
                <input
                  id="ct-name"
                  required
                  className={`input ${fieldErrors.name ? 'is-invalid' : ''}`}
                  placeholder="Your full name"
                  value={form.name}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value });
                    if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                  }}
                />
                {fieldErrors.name && <span className="field-error-msg">{fieldErrors.name}</span>}
              </div>
              <div className="form-group">
                <label className="label" htmlFor="ct-phone">Phone / WhatsApp (10 digits) *</label>
                <input
                  id="ct-phone"
                  type="tel"
                  inputMode="numeric"
                  required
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
              <div className="form-group">
                <label className="label" htmlFor="ct-email">Email (optional)</label>
                <input
                  id="ct-email"
                  type="email"
                  className={`input ${fieldErrors.email ? 'is-invalid' : ''}`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value });
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }}
                />
                {fieldErrors.email && <span className="field-error-msg">{fieldErrors.email}</span>}
              </div>
              <button type="submit" className="btn btn-primary">Submit Quotation Request</button>
            </div>
          )}

          {Object.values(fieldErrors).some(Boolean) && status && (
            <div className="form-validation-banner" role="alert">{status}</div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.25rem' }}>
            <button type="button" className="btn btn-outline" disabled={step === 1} onClick={() => { setFieldErrors({}); setStatus(''); setStep(step - 1); }}>Previous</button>
            {step < 8 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  if (validateStepBeforeAdvance(step)) setStep(step + 1);
                }}
              >
                Next Step
              </button>
            )}
          </div>
          {status && !Object.values(fieldErrors).some(Boolean) && (
            <p style={{ marginTop: 12, fontWeight: 600 }}>{status}</p>
          )}
        </div></form>
      </div>
    </section>
  );
}
