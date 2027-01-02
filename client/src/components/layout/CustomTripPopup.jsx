import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, CarFront, Check, Hotel, MapPin, Sparkles, X } from 'lucide-react';
import { ACCOMMODATION_STAY_OPTIONS, buildCustomTripUrl, TRIP_DURATION_OPTIONS } from '../../utils/customTrip';
import { useCatalog } from '../../context/CatalogContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useDebouncedEstimate } from '../../hooks/useDebouncedEstimate';
import PriceWithUsd from '../common/PriceWithUsd';

const POPUP_TRIPS = [
  {
    id: 'golden-triangle',
    label: 'Golden Triangle',
    stateValue: 'Multi-State / Pan-India',
    eyebrow: 'ICONIC INDIA CIRCUIT',
    citiesList: ['Delhi', 'Agra', 'Jaipur', 'Fatehpur Sikri'],
    defaultCities: ['Delhi', 'Agra', 'Jaipur'],
    days: 5,
    nights: 4,
    vehicle: 'Toyota Innova Crysta',
    heroImage: '/images/home/agra-taj-mahal.webp',
    gallery: [
      { label: 'Delhi', src: '/images/home/new-delhi-india-gate.webp' },
      { label: 'Agra', src: '/images/home/agra-taj-mahal.webp' },
      { label: 'Jaipur', src: '/images/home/jaipur-hawa-mahal.webp' }
    ]
  },
  {
    id: 'rajasthan',
    label: 'Rajasthan',
    stateValue: 'Rajasthan',
    eyebrow: 'ROYAL FORTS & LAKES',
    citiesList: ['Jaipur', 'Udaipur', 'Jodhpur', 'Jaisalmer'],
    defaultCities: ['Jaipur', 'Udaipur', 'Jodhpur'],
    days: 7,
    nights: 6,
    vehicle: 'Toyota Innova Crysta',
    heroImage: '/images/home/jaipur-amber-fort.webp',
    gallery: [
      { label: 'Jaipur', src: '/images/home/jaipur-hawa-mahal.webp' },
      { label: 'Udaipur', src: '/images/home/udaipur-lake-pichola.webp' },
      { label: 'Jaisalmer', src: '/images/home/jaisalmer-thar-sand-dunes.webp' }
    ]
  },
  {
    id: 'uttar-pradesh',
    label: 'Uttar Pradesh',
    stateValue: 'Uttar Pradesh',
    eyebrow: 'TAJ & SACRED GHATS',
    citiesList: ['Agra', 'Varanasi', 'Ayodhya', 'Mathura'],
    defaultCities: ['Agra', 'Varanasi', 'Ayodhya'],
    days: 5,
    nights: 4,
    vehicle: 'Maruti Suzuki Ertiga',
    heroImage: '/images/home/varanasi-ganges-ghats.webp',
    gallery: [
      { label: 'Varanasi', src: '/images/home/varanasi-ganges-ghats.webp' },
      { label: 'Ayodhya', src: '/images/cities/ayodhya-ram-mandir.webp' },
      { label: 'Agra', src: '/images/home/agra-taj-mahal.webp' }
    ]
  },
  {
    id: 'delhi',
    label: 'Delhi / NCR',
    stateValue: 'Delhi / NCR',
    eyebrow: 'CAPITAL HERITAGE',
    citiesList: ['New Delhi', 'Old Delhi', 'South Delhi'],
    defaultCities: ['New Delhi', 'Old Delhi', 'South Delhi'],
    days: 3,
    nights: 2,
    vehicle: 'Maruti Suzuki Swift Dzire',
    heroImage: '/images/home/new-delhi-india-gate.webp',
    gallery: [
      { label: 'New Delhi', src: '/images/home/new-delhi-india-gate.webp' },
      { label: 'Old Delhi', src: '/images/cities/red-fort-old-delhi.webp' },
      { label: 'South Delhi', src: '/images/cities/qutub-minar-south-delhi.webp' }
    ]
  },
  {
    id: 'goa',
    label: 'Goa',
    stateValue: 'Goa',
    eyebrow: 'COASTAL RETREAT',
    citiesList: ['North Goa', 'South Goa', 'Old Goa Heritage'],
    defaultCities: ['North Goa', 'South Goa'],
    days: 4,
    nights: 3,
    vehicle: 'Maruti Suzuki Ertiga',
    heroImage: '/images/home/south-goa-palolem-beach.webp',
    gallery: [
      { label: 'South Goa', src: '/images/home/south-goa-palolem-beach.webp' },
      { label: 'Aguada', src: '/images/cities/fort-aguada-north-goa.webp' },
      { label: 'Old Goa', src: '/images/cities/old-goa-heritage-churches.webp' }
    ]
  },
  {
    id: 'kerala',
    label: 'Kerala',
    stateValue: 'Kerala',
    eyebrow: 'TEA HILLS & BACKWATERS',
    citiesList: ['Munnar', 'Alleppey', 'Kochi'],
    defaultCities: ['Munnar', 'Alleppey'],
    days: 5,
    nights: 4,
    vehicle: 'Toyota Innova Crysta',
    heroImage: '/images/home/alleppey-backwaters-kerala.webp',
    gallery: [
      { label: 'Alleppey', src: '/images/home/alleppey-backwaters-kerala.webp' },
      { label: 'Munnar', src: '/images/cities/munnar-tea-estates.webp' },
      { label: 'Fort Kochi', src: '/images/cities/fort-kochi.webp' }
    ]
  }
];

const DURATION_OPTIONS = TRIP_DURATION_OPTIONS;

const STAY_OPTIONS = ACCOMMODATION_STAY_OPTIONS;

const FALLBACK_POPUP_VEHICLES = [
  'Maruti Suzuki Swift Dzire',
  'Toyota Etios',
  'Maruti Suzuki Ertiga',
  'Toyota Innova Crysta'
];

const POPUP_DELAY_AFTER_PRELOADER_MS = 7000;

function inferPopupPickup(trip, cities = []) {
  const firstCity = String(cities[0] || trip.defaultCities?.[0] || '').trim();
  if (trip.id === 'golden-triangle') {
    if (firstCity === 'Agra' || firstCity === 'Fatehpur Sikri') {
      return { pickupState: 'Uttar Pradesh', pickup: 'Agra' };
    }
    if (firstCity === 'Jaipur') {
      return { pickupState: 'Rajasthan', pickup: 'Jaipur' };
    }
    return { pickupState: 'Delhi / NCR', pickup: 'New Delhi' };
  }
  if (trip.id === 'goa' && firstCity === 'Old Goa Heritage') {
    return { pickupState: 'Goa', pickup: 'Old Goa' };
  }
  const resolvedState = trip.stateValue === 'Multi-State / Pan-India' ? 'Delhi / NCR' : trip.stateValue;
  return {
    pickupState: resolvedState,
    pickup: firstCity || 'New Delhi'
  };
}

export default function CustomTripPopup() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { vehicles } = useCatalog();
  const { formatPrice } = useCurrency();
  const dialogRef = useRef(null);
  const pathnameRef = useRef(pathname);
  const handledVisitRef = useRef(false);
  const vehicleTouchedRef = useRef(false);
  pathnameRef.current = pathname;

  const [isOpen, setIsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState('golden-triangle');
  const [selectedCities, setSelectedCities] = useState(POPUP_TRIPS[0].defaultCities);
  const [previewSrc, setPreviewSrc] = useState('');
  const [days, setDays] = useState(POPUP_TRIPS[0].days);
  const [nights, setNights] = useState(POPUP_TRIPS[0].nights);
  const [accommodation, setAccommodation] = useState('Standard Stay');
  const [vehicle, setVehicle] = useState(POPUP_TRIPS[0].vehicle);

  const activeTrip = POPUP_TRIPS.find((item) => item.id === selectedId) || POPUP_TRIPS[0];
  const vehicleOptions = useMemo(() => {
    const names = (vehicles || []).map((v) => v?.name).filter(Boolean);
    const list = names.length ? names : FALLBACK_POPUP_VEHICLES;
    return list.includes(vehicle) ? list : [vehicle, ...list];
  }, [vehicles, vehicle]);

  useEffect(() => {
    if (handledVisitRef.current || pathname.startsWith('/custom-trip')) return undefined;

    let timerId = null;
    let deferredTimerId = null;
    let started = false;

    const tryOpen = () => {
      if (handledVisitRef.current || pathnameRef.current.startsWith('/custom-trip')) return;
      if (window.__SAWARIYA_PROMISE_PENDING__ || document.querySelector('dialog[open]')) {
        return;
      }
      handledVisitRef.current = true;
      setIsOpen(true);
    };

    const handlePromiseClosed = () => {
      if (handledVisitRef.current || pathnameRef.current.startsWith('/custom-trip')) return;
      if (deferredTimerId) window.clearTimeout(deferredTimerId);
      deferredTimerId = window.setTimeout(tryOpen, 2500);
    };

    const schedulePopup = (delayMs) => {
      if (started || handledVisitRef.current) return;
      started = true;
      timerId = window.setTimeout(tryOpen, delayMs);
    };

    window.addEventListener('sawariya:promise-closed', handlePromiseClosed, { once: true });

    const handlePreloaderComplete = () => {
      schedulePopup(POPUP_DELAY_AFTER_PRELOADER_MS);
    };

    const preloaderEl = document.getElementById('site-preloader');
    const isPreloaderDone = Boolean(
      window.__SAWARIYA_PRELOADER_DONE__ ||
      !preloaderEl ||
      preloaderEl.dataset.state === 'done'
    );

    if (isPreloaderDone) {
      const doneAt = window.__SAWARIYA_PRELOADER_DONE_AT__;
      const elapsedSincePreloader = typeof doneAt === 'number'
        ? Math.max(0, performance.now() - doneAt)
        : POPUP_DELAY_AFTER_PRELOADER_MS;
      const delay = elapsedSincePreloader < POPUP_DELAY_AFTER_PRELOADER_MS
        ? Math.max(0, POPUP_DELAY_AFTER_PRELOADER_MS - elapsedSincePreloader)
        : POPUP_DELAY_AFTER_PRELOADER_MS;
      schedulePopup(delay);
    } else {
      window.addEventListener('sawariya:preloader-complete', handlePreloaderComplete, { once: true });
    }

    return () => {
      window.removeEventListener('sawariya:preloader-complete', handlePreloaderComplete);
      window.removeEventListener('sawariya:promise-closed', handlePromiseClosed);
      if (timerId) window.clearTimeout(timerId);
      if (deferredTimerId) window.clearTimeout(deferredTimerId);
    };
  }, [pathname]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const handleNativeClose = () => {
      dialog.returnValue = '';
      handledVisitRef.current = true;
      setIsOpen(false);
    };

    dialog.addEventListener('close', handleNativeClose);

    // Fallback for browsers without native <dialog closedby="any"> support (e.g., Safari)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onPointerDown = (e) => {
        if (dialog.open && e.target === dialog) {
          pressedOutside = isOutside(e);
        } else {
          pressedOutside = false;
        }
      };
      const onPointerUp = (e) => {
        if (dialog.open && pressedOutside && e.target === dialog && isOutside(e)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      return () => {
        dialog.removeEventListener('close', handleNativeClose);
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleNativeClose);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !pathname.startsWith('/custom-trip')) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [isOpen, pathname]);

  const handleDismiss = () => {
    handledVisitRef.current = true;
    setIsOpen(false);
    const dialog = dialogRef.current;
    if (dialog?.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  };

  const handlePickRegion = (trip) => {
    setSelectedId(trip.id);
    setSelectedCities(trip.defaultCities);
    setDays(trip.days);
    setNights(trip.nights);
    if (!vehicleTouchedRef.current) {
      setVehicle(trip.vehicle);
    }
    setPreviewSrc('');
  };

  const toggleCity = (cityName) => {
    setSelectedCities((prev) => {
      if (prev.includes(cityName)) {
        return prev.length > 1 ? prev.filter((c) => c !== cityName) : prev;
      }
      return [...prev, cityName];
    });
  };

  const {
    estimate,
    loading: estimateLoading,
    error: estimateError,
    reload: reloadEstimate
  } = useDebouncedEstimate(
    {
      mode: 'custom_trip',
      days: Number(days) || 1,
      nights: Number(nights) || 0,
      accommodation,
      citiesCount: selectedCities.length,
      vehicle
    },
    { enabled: isOpen }
  );

  const handleConvert = () => {
    handleDismiss();
    const { pickupState, pickup } = inferPopupPickup(activeTrip, selectedCities);
    const targetUrl = buildCustomTripUrl({
      pickupState,
      pickup,
      state: activeTrip.stateValue,
      cities: selectedCities.join(', '),
      days,
      nights,
      accommodation,
      vehicle
    });
    navigate(targetUrl);
  };

  const activeStayMeta = STAY_OPTIONS.find((opt) => opt.value === accommodation);
  const carSubtotalINR = Number(estimate?.baseINR || 0);
  const hotelSubtotalINR = Number(estimate?.extrasINR || 0);
  const displayImage = previewSrc || activeTrip.heroImage;

  return (
    <dialog
      ref={dialogRef}
      id="custom-trip-popup"
      className="ctp-dialog"
      closedby="any"
      aria-labelledby="ctp-heading"
    >
      <button
        type="button"
        className="ctp-close"
        aria-label="Close custom trip planner popup"
        onClick={handleDismiss}
      >
        <X size={16} />
      </button>

      <div className="ctp-media-col">
        <img
          src={displayImage}
          alt={`${activeTrip.label} custom tour view`}
          width={640}
          height={360}
          className="ctp-hero-img"
          loading="lazy"
          fetchpriority="low"
          decoding="async"
        />
        <div className="ctp-media-overlay">
          <div className="ctp-media-copy">
            <span className="ctp-eyebrow">
              <Sparkles size={11} /> {activeTrip.eyebrow}
            </span>
            <h3>{activeTrip.label}</h3>
            <div className="ctp-selected-route">
              <MapPin size={12} />
              <span>{selectedCities.join(' → ')}</span>
            </div>
          </div>

          <div className="ctp-thumb-strip" aria-label="Preview highlights">
            {activeTrip.gallery.map((pic) => (
              <button
                key={`${activeTrip.id}-${pic.label}`}
                type="button"
                className={`ctp-thumb-btn ${(displayImage === pic.src) ? 'is-active' : ''}`}
                onClick={() => setPreviewSrc(pic.src)}
                aria-label={`Preview ${pic.label}`}
              >
                <img src={pic.src} alt={pic.label} width={160} height={96} loading="lazy" fetchpriority="low" />
                <span>{pic.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="ctp-form-col">
        <div className="ctp-head">
          <span className="section-kicker">— &nbsp; CUSTOM INDIA PLANNER</span>
          <h2 id="ctp-heading">Plan &amp; Convert to Custom Trip</h2>
        </div>

        <div className="ctp-section">
          <label className="ctp-label">1. Choose Destination</label>
          <div className="ctp-region-grid">
            {POPUP_TRIPS.map((trip) => {
              const isSelected = trip.id === activeTrip.id;
              return (
                <button
                  key={trip.id}
                  type="button"
                  className={`ctp-region-chip ${isSelected ? 'is-active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => handlePickRegion(trip)}
                >
                  <img src={trip.heroImage} alt="" width={44} height={44} loading="lazy" fetchpriority="low" aria-hidden="true" />
                  <span>{trip.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="ctp-section">
          <label className="ctp-label">2. Pick Cities ({selectedCities.length} selected)</label>
          <div className="ctp-city-pills">
            {activeTrip.citiesList.map((city) => {
              const active = selectedCities.includes(city);
              const isLastActive = active && selectedCities.length === 1;
              return (
                <button
                  key={city}
                  type="button"
                  className={`ctp-city-pill ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  title={isLastActive ? 'At least one city stays selected' : undefined}
                  onClick={() => toggleCity(city)}
                >
                  {active && <Check size={11} />} {city}
                </button>
              );
            })}
          </div>
        </div>

        <div className="ctp-options-row ctp-options-row-3">
          <div className="ctp-field">
            <label className="ctp-label" htmlFor="ctp-duration-select">
              <CalendarDays size={12} /> Duration
            </label>
            <select
              id="ctp-duration-select"
              className="select"
              value={`${days}-${nights}`}
              onChange={(e) => {
                const [d, n] = e.target.value.split('-').map(Number);
                setDays(d);
                setNights(n);
              }}
            >
              {DURATION_OPTIONS.map((opt) => (
                <option key={opt.label} value={`${opt.days}-${opt.nights}`}>
                  {opt.label}
                </option>
              ))}
              {!DURATION_OPTIONS.some((o) => o.days === days && o.nights === nights) && (
                <option value={`${days}-${nights}`}>
                  {days} Days / {nights} Nights
                </option>
              )}
            </select>
          </div>

          <div className="ctp-field">
            <label className="ctp-label" htmlFor="ctp-stay-select">
              <Hotel size={12} /> Hotel Stay
            </label>
            <select
              id="ctp-stay-select"
              className="select"
              value={accommodation}
              onChange={(e) => setAccommodation(e.target.value)}
            >
              {STAY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ctp-field ctp-field-vehicle">
            <label className="ctp-label" htmlFor="ctp-vehicle-select">
              <CarFront size={12} /> Vehicle
            </label>
            <select
              id="ctp-vehicle-select"
              className="select"
              value={vehicle}
              onChange={(e) => {
                vehicleTouchedRef.current = true;
                setVehicle(e.target.value);
              }}
            >
              {vehicleOptions.map((carName) => (
                <option key={carName} value={carName}>
                  {carName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="ctp-footer-bar">
          <div className="ctp-price-box" aria-live="polite">
            <small>Indicative ({days}D/{nights}N · {selectedCities.length} {selectedCities.length === 1 ? 'city' : 'cities'})</small>
            {estimateError ? (
              <button type="button" className="btn btn-outline" onClick={reloadEstimate} style={{ padding: '0.2rem 0.6rem', fontSize: '0.78rem' }}>
                Retry quote
              </button>
            ) : estimateLoading || !estimate ? (
              <strong>Calculating…</strong>
            ) : (
              <>
                <PriceWithUsd amount={estimate.estimatedTotalINR} />
                <small className="ctp-price-breakdown">
                  Car {formatPrice(carSubtotalINR)}
                  {hotelSubtotalINR > 0
                    ? ` + ${activeStayMeta?.shortLabel || 'Hotel'} ${formatPrice(hotelSubtotalINR)}`
                    : ` · ${activeStayMeta?.shortLabel || 'Car-Only'} (${formatPrice(0)})`}
                </small>
              </>
            )}
          </div>
          <button type="button" className="btn btn-primary ctp-convert-btn" onClick={handleConvert}>
            Convert to Custom Trip <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </dialog>
  );
}
