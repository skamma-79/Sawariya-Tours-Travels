import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, MapPin, Navigation, Plus, Search, X } from 'lucide-react';
import { buildBreadcrumbListSchema, resolveAbsoluteUrl, TRAVEL_AGENCY_ID, updatePageMeta } from '../utils/seo';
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
import PageBreadcrumb from '../components/common/PageBreadcrumb';
import PriceWithUsd from '../components/common/PriceWithUsd';
import './CustomTrip.css';
import {
  ACCOMMODATION_STAY_OPTIONS,
  getAccommodationLabel,
  normalizeAccommodationValue,
  TRIP_DURATION_OPTIONS
} from '../utils/customTrip';
import PickupCityDropdown, {
  findPickupStateForCity,
  mergePickupGroupsWithStates
} from '../components/common/PickupCityDropdown';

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

const resolveStateLabel = (rawState = '', rideStates = [], fallback = 'Delhi / NCR') => {
  const clean = String(rawState || '').trim();
  if (!clean) return fallback;
  const lower = clean.toLowerCase();
  if (lower.includes('multi-state') || lower.includes('pan-india')) return 'Multi-State / Pan-India';
  const match = rideStates.find(
    (st) =>
      (st.name || '').toLowerCase() === lower ||
      (st.slug || '').toLowerCase() === lower ||
      (st.id || '').toLowerCase() === lower
  );
  if (match?.name) return match.name;
  const fallbackMatch = FALLBACK_STATES.find((s) => s.toLowerCase() === lower);
  return fallbackMatch || clean;
};

const resolveMatchingCity = (rawCity = '', cityNames = []) => {
  const clean = String(rawCity || '').trim();
  if (!clean) return cityNames[0] || '';
  const lower = clean.toLowerCase();
  const exact = cityNames.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;
  const partial = cityNames.find((c) => c.toLowerCase().includes(lower) || lower.includes(c.toLowerCase()));
  return partial || clean;
};

const removeTokenAt = (currentValue, targetToken) =>
  splitTokens(currentValue)
    .filter((item) => item.toLowerCase() !== targetToken.toLowerCase())
    .join(', ');

const CUSTOM_TRIP_FAQS = [
  {
    q: 'How is custom India tour pricing calculated?',
    a: 'Your indicative quote combines vehicle category (Swift Dzire, Etios, Ertiga, or Innova Crysta), total calendar days, 250 km/day outstation distance allowance (or fixed multi-city route totals), and optional 3★, 4★, or 5★ hotel categories with zero obligation.'
  },
  {
    q: 'Are chauffeur fees included in custom car-only itineraries?',
    a: 'Yes. Every quote includes a vetted, uniformed AC chauffeur with zero separate driver daily surcharge billed on top of our rental or tour package estimate.'
  },
  {
    q: 'Can I request pickup from Delhi Airport or customize cities across multiple states?',
    a: 'Yes. Start from Delhi / NCR, Jaipur, Agra, Varanasi, Udaipur, or any supported hub and combine destinations across Rajasthan, Uttar Pradesh, Goa, Kerala, Kashmir, and Himachal Pradesh.'
  },
  {
    q: 'When is a booking confirmed after submitting Step 8?',
    a: 'Submitting this wizard generates a written inquiry reference with zero payment charged online. Our Delhi, UP & Rajasthan team verifies vehicle and room availability, sends an itemized INR/USD quote, and confirms your booking once you approve and remit the 25% advance.'
  }
];

export default function CustomTrip() {
  const [searchParams] = useSearchParams();
  const { vehicles, rideStates } = useCatalog();
  const { formatPrice, formatUsd, currency } = useCurrency();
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

  useEffect(() => {
    updatePageMeta({
      title: 'Customized Private Tours in India | Sawariya Travels',
      description: 'Plan customized private tours in India with vetted chauffeurs, AC cars & flexible routes. Choose Budget, 3★, 4★ or Luxury 5★ stays with written quotes.',
      canonicalPath: '/custom-trip',
      robots: 'index, follow',
      image: '/images/home/udaipur-lake-pichola.webp',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema([
            { name: 'Home', path: '/' },
            { name: 'Custom Trip Builder', path: '/custom-trip' }
          ]),
          {
            '@type': 'Service',
            name: 'Customized Private India Tour Itinerary Planning',
            serviceType: 'TourOperator',
            url: resolveAbsoluteUrl('/custom-trip'),
            provider: { '@id': TRAVEL_AGENCY_ID },
            areaServed: ['Delhi', 'Rajasthan', 'Uttar Pradesh', 'Goa', 'Kerala', 'Kashmir', 'Himachal Pradesh', 'India']
          },
          {
            '@type': 'FAQPage',
            mainEntity: CUSTOM_TRIP_FAQS.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.a
              }
            }))
          }
        ].filter(Boolean)
      }
    });
  }, []);

  const pickupStateOptions = useMemo(() => {
    if (orderedStates.length) return orderedStates.map((st) => st.name);
    return FALLBACK_STATES;
  }, [orderedStates]);

  const destinationStateOptions = useMemo(
    () => [...pickupStateOptions, 'Multi-State / Pan-India'],
    [pickupStateOptions]
  );

  const vehicleOptions = useMemo(() => vehicles.map((car) => car.name), [vehicles]);

  const buildInitialForm = () => {
    const paramAccommodation = searchParams.get('accommodation');
    const paramVehicle = searchParams.get('vehicle');
    const paramDestState = resolveStateLabel(searchParams.get('state'), orderedStates, 'Rajasthan');
    const inferredPickupState = searchParams.get('pickupState')
      ? resolveStateLabel(searchParams.get('pickupState'), orderedStates, 'Delhi / NCR')
      : (paramDestState && paramDestState !== 'Multi-State / Pan-India' ? paramDestState : 'Delhi / NCR');
    const paramCitiesList = splitTokens(searchParams.get('cities') || '');
    const defaultPickupCity = searchParams.get('pickup') || (inferredPickupState === 'Delhi / NCR' ? 'New Delhi' : (paramCitiesList[0] || 'New Delhi'));

    return {
      pickupState: inferredPickupState,
      pickupCity: defaultPickupCity,
      pickupPoint: '',
      destinationState: paramDestState,
      cities: searchParams.get('cities') || 'Jaipur, Udaipur',
      days: Number(searchParams.get('days')) || 4,
      nights: searchParams.get('nights') !== null ? Number(searchParams.get('nights')) : 3,
      adults: 2,
      children: 0,
      accommodation: normalizeAccommodationValue(paramAccommodation, 'Standard Stay'),
      vehicle: paramVehicle || '',
      preferences: '',
      name: '',
      phone: '',
      email: ''
    };
  };

  const [form, setForm] = useState(buildInitialForm);
  const prefilledFrom = searchParams.get('state') || searchParams.get('cities');

  const pickupGroups = useMemo(
    () => mergePickupGroupsWithStates(orderedStates),
    [orderedStates]
  );

  useEffect(() => {
    if (!vehicles.length) return;
    setForm((prev) => {
      if (prev.vehicle) {
        const matched = vehicleOptions.find(
          (name) => name.toLowerCase() === prev.vehicle.toLowerCase() || name.toLowerCase().includes(prev.vehicle.toLowerCase())
        );
        if (matched) return matched === prev.vehicle ? prev : { ...prev, vehicle: matched };
      }
      return {
        ...prev,
        vehicle: vehicleOptions.find((name) => name.includes('Ertiga')) || vehicleOptions[0] || ''
      };
    });
  }, [vehicles, vehicleOptions]);

  const lastAppliedQueryRef = useRef('');
  const searchKey = searchParams.toString();

  useEffect(() => {
    if (!orderedStates.length) return;
    if (lastAppliedQueryRef.current === searchKey) return;
    lastAppliedQueryRef.current = searchKey;

    if (
      searchParams.get('state') ||
      searchParams.get('pickupState') ||
      searchParams.get('pickup') ||
      searchParams.get('cities') ||
      searchParams.get('days') ||
      searchParams.get('nights') ||
      searchParams.get('accommodation') ||
      searchParams.get('vehicle')
    ) {
      setForm((prev) => {
        const paramAccommodation = searchParams.get('accommodation');
        const paramVehicle = searchParams.get('vehicle');
        const nextDestState = searchParams.get('state')
          ? resolveStateLabel(searchParams.get('state'), orderedStates, prev.destinationState)
          : prev.destinationState;
        const nextPickupState = searchParams.get('pickupState')
          ? resolveStateLabel(searchParams.get('pickupState'), orderedStates, prev.pickupState)
          : (nextDestState && nextDestState !== 'Multi-State / Pan-India' ? nextDestState : 'Delhi / NCR');
        const nextCitiesParam = searchParams.get('cities') || '';
        const stateObj = orderedStates.find((st) => st.name.toLowerCase() === nextPickupState.toLowerCase());
        const stateCityNames = (stateObj?.cities || []).map((c) => c.name);
        const destStateObj = orderedStates.find((st) => st.name.toLowerCase() === nextDestState.toLowerCase());
        const resolvedCities = nextCitiesParam
          || (nextDestState !== 'Multi-State / Pan-India' && destStateObj?.cities?.length
            ? destStateObj.cities.slice(0, 2).map((c) => c.name).join(', ')
            : prev.cities);
        const paramCities = splitTokens(resolvedCities);
        const rawPickup = searchParams.get('pickup') || (nextPickupState === 'Delhi / NCR' ? 'New Delhi' : (paramCities[0] || stateCityNames[0] || prev.pickupCity));
        const nextPickupCity = resolveMatchingCity(rawPickup, stateCityNames);

        return {
          ...prev,
          pickupState: nextPickupState,
          pickupCity: nextPickupCity,
          destinationState: nextDestState,
          cities: resolvedCities,
          days: searchParams.get('days') ? Number(searchParams.get('days')) || prev.days : prev.days,
          nights: searchParams.get('nights') !== null ? Number(searchParams.get('nights')) : prev.nights,
          accommodation: paramAccommodation ? normalizeAccommodationValue(paramAccommodation, prev.accommodation) : prev.accommodation,
          vehicle: paramVehicle || prev.vehicle
        };
      });
      setStep(1);
    }
  }, [searchKey, searchParams, orderedStates]);

  const isSingleStateScope = Boolean(
    form.destinationState && form.destinationState !== 'Multi-State / Pan-India'
  );

  const scopedStates = useMemo(() => {
    if (!isSingleStateScope) return orderedStates;
    const match = orderedStates.filter(
      (st) =>
        (st.name || '').toLowerCase() === form.destinationState.toLowerCase() ||
        (st.slug || '').toLowerCase() === form.destinationState.toLowerCase()
    );
    return match.length ? match : orderedStates;
  }, [orderedStates, isSingleStateScope, form.destinationState]);

  const filteredCatalog = useMemo(() => {
    const q = placeQuery.trim().toLowerCase();
    return scopedStates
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
  }, [scopedStates, placeQuery]);

  const handleDestinationStateChange = (nextDestState) => {
    setPlaceQuery('');
    if (!nextDestState || nextDestState === 'Multi-State / Pan-India') {
      setForm((prev) => ({
        ...prev,
        destinationState: 'Multi-State / Pan-India'
      }));
      return;
    }

    const targetState = orderedStates.find(
      (st) =>
        (st.name || '').toLowerCase() === nextDestState.toLowerCase() ||
        (st.slug || '').toLowerCase() === nextDestState.toLowerCase()
    );
    const allowedCities = new Set((targetState?.cities || []).map((c) => c.name.toLowerCase()));
    const allowedPlaces = new Set(
      (targetState?.cities || []).flatMap((c) =>
        (Array.isArray(c.attractions) && c.attractions.length ? c.attractions : c.highlights || [])
          .map((p) => `${String(p).toLowerCase()} (${c.name.toLowerCase()})`)
      )
    );

    setForm((prev) => {
      const currentTokens = splitTokens(prev.cities);
      const keptTokens = currentTokens.filter((token) => {
        const norm = token.toLowerCase();
        if (allowedCities.has(norm) || allowedPlaces.has(norm)) return true;
        return Array.from(allowedCities).some((city) => norm.includes(`(${city})`));
      });
      const nextCities = keptTokens.length
        ? keptTokens.join(', ')
        : (targetState?.cities || []).slice(0, 2).map((c) => c.name).join(', ');
      return {
        ...prev,
        destinationState: targetState?.name || nextDestState,
        cities: nextCities
      };
    });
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
    citiesCount: Math.max(1, selectedTokens.length),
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
        citiesCount: Math.max(1, selectedTokens.length),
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
        <PageBreadcrumb items={[{ name: 'Home', path: '/' }, { name: 'Custom Trip Builder', path: '/custom-trip' }]} />
        {prefilledFrom && (
          <div className="custom-prefill-summary">
            <span className="badge">Customizing {form.destinationState} itinerary</span>
            <span>
              <strong>Pickup:</strong> {form.pickupCity}, {form.pickupState} · <strong>Stay:</strong> {getAccommodationLabel(form.accommodation)} · <strong>Duration:</strong> {form.days}D/{form.nights}N{form.vehicle ? ` · ${form.vehicle}` : ''}
            </span>
          </div>
        )}
        <h1>Customized Private Tours in India &amp; Luxury Itinerary Builder</h1>
        <p className="muted">
          Design customized private tours in India and luxury private tours at your own pace across Rajasthan, Uttar Pradesh, Delhi &amp; beyond. Choose your exact pickup city, preferred destinations, Swift Dzire / Ertiga / Innova Crysta vehicle, and stay tier (Budget, 3★ Standard, 4★ Premium, or 5★ Luxury) for an itemized written quotation.
        </p>
        <form className="card card-overflow-visible" noValidate onSubmit={handleSubmit}><div className="card-body">
          <div style={{ marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '0.2rem' }}>Step {step} of 8 — Configure Your Private Itinerary</h2>
            <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>Note: Generated estimates are quotation requests, not confirmed bookings.</p>
          </div>
          {step === 1 && (
            <div className="custom-step1-shell">
              <div className="custom-step-panel">
                <span className="label"><MapPin size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} /> 1A. Pickup Location (Where from?)</span>
                <div className="grid-2 custom-pickup-grid">
                  <div className="form-group">
                    <label className="label" htmlFor="ct-pickup-city">
                      Pickup City (From) — Delhi (NCR), Rajasthan, UP &amp; Haryana
                    </label>
                    <PickupCityDropdown
                      id="ct-pickup-city"
                      required
                      groups={pickupGroups}
                      displayMode="city"
                      allowStateSelection={false}
                      inputClassName={fieldErrors.pickupCity ? 'is-invalid' : ''}
                      placeholder="Select State → Pickup City (e.g. Rajasthan → Jaipur, Jaisalmer...)"
                      value={form.pickupCity}
                      onChange={(nextVal, meta) => {
                        const matchedGroup = meta?.stateName ? meta : findPickupStateForCity(pickupGroups, nextVal);
                        setForm((prev) => ({
                          ...prev,
                          pickupCity: nextVal,
                          pickupState: matchedGroup?.stateName || prev.pickupState
                        }));
                        if (fieldErrors.pickupCity) setFieldErrors((prev) => ({ ...prev, pickupCity: '' }));
                      }}
                      ariaLabel="Pickup City"
                    />
                    {fieldErrors.pickupCity ? (
                      <span className="field-error-msg">{fieldErrors.pickupCity}</span>
                    ) : (
                      <small className="rental-rate-note">Pickup State: {form.pickupState}</small>
                    )}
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
                <div className="custom-step1b-head">
                  <span className="label" style={{ marginBottom: 0 }}>
                    <Navigation size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />{' '}
                    {isSingleStateScope
                      ? `1B. Search & Choose Places in ${form.destinationState}`
                      : '1B. Search & Choose Destination (All States, Cities & Places)'}
                  </span>
                  {isSingleStateScope && (
                    <button
                      type="button"
                      className="custom-scope-switch"
                      onClick={() => handleDestinationStateChange('Multi-State / Pan-India')}
                    >
                      Browse all states
                    </button>
                  )}
                </div>
                <div className="custom-place-search-box">
                  <Search size={16} aria-hidden="true" />
                  <input
                    type="search"
                    className="custom-place-search-input"
                    placeholder={
                      isSingleStateScope
                        ? `Search cities or famous places in ${form.destinationState}...`
                        : 'Search any state, city or famous place (e.g. Delhi, Taj Mahal, Jaipur, Varanasi...)'
                    }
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
                        onChange={(e) => handleDestinationStateChange(e.target.value)}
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
          {step === 2 && (
            <div className="custom-step-panel">
              <span className="label">2. Choose Trip Duration (Days &amp; Nights)</span>
              <div className="custom-duration-pills" role="group" aria-label="Quick trip duration presets">
                {TRIP_DURATION_OPTIONS.map((opt) => {
                  const isActive = Number(form.days) === opt.days && Number(form.nights) === opt.nights;
                  return (
                    <button
                      type="button"
                      key={opt.label}
                      aria-pressed={isActive}
                      className={`rental-preset-btn ${isActive ? 'is-active' : ''}`}
                      onClick={() => setForm((prev) => ({ ...prev, days: opt.days, nights: opt.nights }))}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div className="grid-3" style={{ marginTop: '0.85rem', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="label" htmlFor="ct-days">Custom Days</label>
                  <input
                    id="ct-days"
                    type="number"
                    className="input"
                    min="1"
                    value={form.days}
                    onChange={(e) => setForm({ ...form, days: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="label" htmlFor="ct-nights">Custom Nights</label>
                  <input
                    id="ct-nights"
                    type="number"
                    className="input"
                    min="0"
                    value={form.nights}
                    onChange={(e) => setForm({ ...form, nights: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="label" htmlFor="ct-step2-accommodation">Hotel Stay Category</label>
                  <select
                    id="ct-step2-accommodation"
                    className="select"
                    value={form.accommodation}
                    onChange={(e) => setForm({ ...form, accommodation: e.target.value })}
                  >
                    {ACCOMMODATION_STAY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
          {step === 3 && <div className="grid-2"><div className="form-group"><label className="label">3. Adults</label><input type="number" className="input" min="1" value={form.adults} onChange={(e) => setForm({ ...form, adults: e.target.value })} /></div><div className="form-group"><label className="label">Children</label><input type="number" className="input" min="0" value={form.children} onChange={(e) => setForm({ ...form, children: e.target.value })} /></div></div>}
          {step === 4 && (
            <div className="custom-step-panel">
              <label className="label" htmlFor="ct-accommodation">4. Accommodation (Optional Hotel Stay)</label>
              <div className="custom-duration-pills" role="group" aria-label="Hotel stay star category" style={{ marginBottom: '0.75rem' }}>
                {ACCOMMODATION_STAY_OPTIONS.map((opt) => {
                  const isActive = form.accommodation === opt.value;
                  return (
                    <button
                      type="button"
                      key={opt.value}
                      aria-pressed={isActive}
                      className={`rental-preset-btn ${isActive ? 'is-active' : ''}`}
                      onClick={() => setForm({ ...form, accommodation: opt.value })}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <select
                id="ct-accommodation"
                className="select"
                value={form.accommodation}
                onChange={(e) => setForm({ ...form, accommodation: e.target.value })}
              >
                {ACCOMMODATION_STAY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          )}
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
              <h2 style={{ fontSize: '1.17rem' }}>7. Trip Summary</h2>
              <p><strong>Pickup:</strong> {pickupSummary}</p>
              <p><strong>Destination:</strong> {form.destinationState} ({form.cities}) • {form.days}D/{form.nights}N • {form.adults} Adults, {form.children} Children • {form.vehicle} • {getAccommodationLabel(form.accommodation)}</p>
              {estimateError ? (
                <ApiErrorState message={estimateError} onRetry={reloadEstimate} />
              ) : estimateLoading || !estimate ? (
                <div className="rental-quote-summary" style={{ marginTop: '0.85rem' }}>
                  <strong>Calculating live quotation estimate…</strong>
                </div>
              ) : (
                <div className="rental-quote-summary" style={{ marginTop: '0.85rem' }}>
                  <div className="rental-quote-top">
                    <span className="rental-quote-kicker">CUSTOM ITINERARY QUOTE BREAKDOWN</span>
                    <h3>{form.destinationState} ({form.days}D / {form.nights}N)</h3>
                    <p>{form.vehicle} · {getAccommodationLabel(form.accommodation)}</p>
                  </div>
                  <dl className="rental-breakdown-list">
                    <div>
                      <dt>Vehicle &amp; Route Base ({form.days} Days)</dt>
                      <dd><PriceWithUsd amount={estimate.baseINR} className="price-dual-dark price-dual-right" /></dd>
                    </div>
                    <div>
                      <dt>Accommodation ({getAccommodationLabel(form.accommodation)})</dt>
                      <dd><PriceWithUsd amount={estimate.extrasINR} className="price-dual-dark price-dual-right" /></dd>
                    </div>
                    <div>
                      <dt>
                        Chauffeur ({form.days}D)
                        <small>Private chauffeur included — ₹0 extra charge</small>
                      </dt>
                      <dd>
                        <div className="rental-waived-stack">
                          <span className="rental-waived-fee">
                            <del>{formatPrice(estimate.breakdown?.waivedChauffeurAllowanceINR ?? ((Number(form.days) || 1) * 300))}</del>
                            <span>Free ({formatPrice(0)})</span>
                          </span>
                          <small className="price-dual-usd-dark">
                            <del>{formatUsd(estimate.breakdown?.waivedChauffeurAllowanceINR ?? ((Number(form.days) || 1) * 300))}</del> · {formatUsd(0)}
                          </small>
                        </div>
                      </dd>
                    </div>
                    {estimate.gstINR > 0 && (
                      <div>
                        <dt>GST ({estimate.gstRatePercent}%)</dt>
                        <dd><PriceWithUsd amount={estimate.gstINR} className="price-dual-dark price-dual-right" /></dd>
                      </div>
                    )}
                  </dl>
                  <div className="rental-quote-total">
                    <span>Indicative Total Estimate ({form.days}D / {form.nights}N)</span>
                    <PriceWithUsd amount={estimate.estimatedTotalINR} className="price-dual-dark-total" />
                  </div>
                </div>
              )}
            </div>
          )}
          {step === 8 && (
            <div>
              <h3 style={{ fontSize: '1.15rem' }}>8. Submit Inquiry</h3>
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

        <aside className="city-stay-box" style={{ marginTop: '2.25rem' }}>
          <div>
            <span className="section-kicker">— &nbsp; HOW CUSTOM PLANNING WORKS</span>
            <h2>Car-Only or Hotel-Included — Tailored in Writing</h2>
            <p className="muted">
              Requesting an estimate carries zero obligation. Choose a private AC sedan, Ertiga or Innova Crysta with an English-speaking chauffeur, add optional 3★, 4★ or 5★ heritage stays, and compare ready routes before confirming.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to="/packages" className="btn btn-outline">Browse Fixed Packages</Link>
            <Link to="/policies/booking" className="btn btn-outline">Booking Terms</Link>
          </div>
        </aside>

        <section style={{ marginTop: '2rem' }} aria-labelledby="custom-trip-faq-heading">
          <div className="section-header" style={{ marginBottom: '1rem' }}>
            <div>
              <span className="section-kicker">— &nbsp; CUSTOM TRIP FAQ</span>
              <h2 id="custom-trip-faq-heading">How Private Custom Itineraries &amp; Quotes Work</h2>
              <p className="muted">Transparent answers on chauffeur inclusions, route pacing, currency conversion, and confirmation steps.</p>
            </div>
          </div>
          <div className="grid-2" style={{ gap: '1rem' }}>
            {CUSTOM_TRIP_FAQS.map((item) => (
              <article className="card" key={item.q}>
                <div className="card-body">
                  <h3 style={{ fontSize: '1.08rem', marginBottom: '0.4rem' }}>{item.q}</h3>
                  <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>{item.a}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
