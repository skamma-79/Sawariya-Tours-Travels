import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchMoods, fetchOneWayFares, fetchPackages, fetchReviews, fetchRoutes, fetchStates, fetchVehicles } from '../services/api';
import { buildStateDisplayNames } from '../utils/customTrip';
import { resolveAssetPath } from '../utils/cityImages';

const CatalogContext = createContext(null);

export function normalizeVehicle(raw) {
  if (!raw) return null;
  const slug = raw.slug || raw.id || '';
  const specs = raw.specs || {};
  const pricing = raw.pricing || {};
  const rawGallery = Array.isArray(raw.gallery)
    ? raw.gallery.map((g) => ({ ...g, src: resolveAssetPath(g?.src) }))
    : [];
  const heroImage = resolveAssetPath(raw.heroImage || rawGallery?.[0]?.src || '');
  return {
    ...raw,
    id: slug,
    slug,
    passengers: raw.passengers ?? specs.passengers ?? '4 Pax',
    luggage: raw.luggage ?? specs.luggage ?? '2 Bags',
    ac: raw.ac ?? specs.acLabel ?? (specs.ac === false ? 'Non-AC' : 'AC'),
    rental12h80kmINR: Number(raw.rental12h80kmINR ?? pricing.rental12h80kmINR ?? 0),
    basePackageHours: raw.basePackageHours ?? pricing.basePackageHours ?? null,
    basePackageKm: raw.basePackageKm ?? pricing.basePackageKm ?? null,
    chauffeurFee12hINR: Number(raw.chauffeurFee12hINR ?? pricing.chauffeurFee12hINR ?? 0),
    extraHourINR: Number(raw.extraHourINR ?? pricing.extraHourINR ?? 0),
    ratePerKmINR: Number(raw.ratePerKmINR ?? pricing.ratePerKmINR ?? 12),
    perDayMinINR: Number(raw.perDayMinINR ?? pricing.perDayMinINR ?? 0),
    heroImage,
    gallery: rawGallery.length
      ? rawGallery
      : heroImage
        ? [{ label: 'Exterior Front', src: heroImage }]
        : []
  };
}

export function normalizePackage(raw) {
  if (!raw) return null;
  const images = Array.isArray(raw.images)
    ? raw.images.map((img) => ({ ...img, src: resolveAssetPath(img?.src) }))
    : [];
  const heroImage = resolveAssetPath(raw.heroImage || images[0]?.src || '');
  const circuitMeta = raw.circuitMeta && typeof raw.circuitMeta === 'object'
    ? {
        ...raw.circuitMeta,
        gallery: Array.isArray(raw.circuitMeta.gallery)
          ? raw.circuitMeta.gallery.map((g) => ({ ...g, src: resolveAssetPath(g?.src) }))
          : raw.circuitMeta.gallery
      }
    : raw.circuitMeta;
  return {
    ...raw,
    heroImage,
    circuitMeta,
    images: images.length ? images : heroImage ? [{ label: raw.title, src: heroImage }] : [],
    cities: Array.isArray(raw.cities) ? raw.cities : [],
    inclusions: Array.isArray(raw.inclusions) ? raw.inclusions : [],
    exclusions: Array.isArray(raw.exclusions) ? raw.exclusions : [],
    itinerary: Array.isArray(raw.itinerary) ? raw.itinerary : [],
    highlights: Array.isArray(raw.highlights) ? raw.highlights : [],
    goodToKnow: Array.isArray(raw.goodToKnow) ? raw.goodToKnow : [],
    tiers: Array.isArray(raw.tiers) ? raw.tiers : []
  };
}

export function normalizeMood(raw) {
  if (!raw) return null;
  const name = raw.name || raw.mood || '';
  const details = raw.details && typeof raw.details === 'object' ? raw.details : {};
  return {
    ...details,
    ...raw,
    image: resolveAssetPath(raw.image || details.image || ''),
    name,
    mood: name,
    tagline: raw.tagline || raw.description || ''
  };
}

export function normalizeCity(raw, stateFallback = null) {
  if (!raw) return null;
  const slug = raw.slug || raw.id || '';
  const stateSlug = raw.stateSlug || stateFallback?.slug || stateFallback?.id || '';
  const stateName = raw.stateName || stateFallback?.name || '';
  const rawAttractions = Array.isArray(raw.attractions) ? raw.attractions : [];
  const attractionItems = rawAttractions
    .map((item) => {
      if (typeof item === 'string') {
        const cleanName = item.trim();
        return cleanName ? { name: cleanName, description: '' } : null;
      }
      if (item && typeof item === 'object' && item.name) {
        return {
          name: String(item.name).trim(),
          description: String(item.description || '').trim()
        };
      }
      return null;
    })
    .filter((entry) => entry && entry.name);

  return {
    ...raw,
    id: slug,
    slug,
    stateSlug,
    stateId: stateSlug,
    stateName,
    image: resolveAssetPath(raw.image || ''),
    homeCardImage: resolveAssetPath(raw.homeCardImage || raw.image || ''),
    attractions: attractionItems.map((entry) => entry.name),
    attractionItems,
    highlights: Array.isArray(raw.highlights) ? raw.highlights : []
  };
}

export function normalizeState(raw) {
  if (!raw) return null;
  const slug = raw.slug || raw.id || '';
  const cities = Array.isArray(raw.cities)
    ? raw.cities.map((c) => normalizeCity(c, { slug, name: raw.name })).filter(Boolean)
    : [];
  const heroSlides = Array.isArray(raw.heroSlides)
    ? raw.heroSlides.map((s) => ({ ...s, image: resolveAssetPath(s?.image) }))
    : [];
  return {
    ...raw,
    id: slug,
    slug,
    heroImage: resolveAssetPath(raw.heroImage || ''),
    cardImage: resolveAssetPath(raw.cardImage || raw.heroImage || ''),
    highlights: Array.isArray(raw.highlights) ? raw.highlights : [],
    hotelTiers: Array.isArray(raw.hotelTiers) ? raw.hotelTiers : [],
    sampleRoute: Array.isArray(raw.sampleRoute) ? raw.sampleRoute : [],
    relatedPackageSlugs: Array.isArray(raw.relatedPackageSlugs) ? raw.relatedPackageSlugs : [],
    heroSlides,
    cities
  };
}

export function normalizeRoute(raw) {
  if (!raw) return null;
  const slug = raw.slug || raw.id || '';
  const optionalStops = Array.isArray(raw.optionalStops) ? raw.optionalStops : [];
  const optionalStop = raw.optionalStop || optionalStops[0] || null;
  return {
    ...raw,
    id: slug,
    slug,
    route: raw.route || `${raw.from || ''} → ${raw.to || ''}`,
    duration: raw.duration || raw.estimatedDuration || '',
    estimatedDuration: raw.estimatedDuration || raw.duration || '',
    distance: raw.distance || (raw.distanceKm ? `${raw.distanceKm} km` : ''),
    optionalStops,
    optionalStop
  };
}

export function normalizeReview(raw) {
  if (!raw) return null;
  const id = raw.slug || raw.id || String(raw._id || '');
  const name = raw.customerName || raw.name || 'Guest Traveller';
  const message = raw.reviewText || raw.message || '';
  const location = raw.location || [raw.city, raw.country].filter(Boolean).join(', ') || 'India';
  return {
    ...raw,
    id,
    name,
    customerName: name,
    message,
    reviewText: message,
    city: raw.city || '',
    country: raw.country || '',
    location,
    serviceType: raw.serviceType || raw.trip || 'Private Chauffeur Tour',
    trip: raw.trip || raw.serviceType || 'Private Chauffeur Tour',
    rating: Number(raw.rating) || 5,
    verified: Boolean(raw.verified),
    verificationLabel: raw.verified ? (raw.verificationLabel || 'Verified Traveller') : null
  };
}

function extractItems(response) {
  const body = response?.data;
  if (Array.isArray(body?.data?.items)) return body.data.items;
  if (Array.isArray(body?.items)) return body.items;
  return [];
}

function getFriendlyError(error, fallback) {
  if (error?.code === 'HTML_RESPONSE_ERROR' && error?.message) {
    return error.message;
  }
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    (error?.code === 'ECONNABORTED'
      ? 'Server is waking up — please tap Retry in a moment.'
      : null) ||
    fallback
  );
}

export function CatalogProvider({ children }) {
  const [vehicles, setVehicles] = useState([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehiclesError, setVehiclesError] = useState('');

  const [packages, setPackages] = useState([]);
  const [packagesLoading, setPackagesLoading] = useState(true);
  const [packagesError, setPackagesError] = useState('');

  const [moods, setMoods] = useState([]);
  const [moodsLoading, setMoodsLoading] = useState(true);
  const [moodsError, setMoodsError] = useState('');

  const [states, setStates] = useState([]);
  const [statesLoading, setStatesLoading] = useState(true);
  const [statesError, setStatesError] = useState('');

  const [routes, setRoutes] = useState([]);
  const [routesLoading, setRoutesLoading] = useState(true);
  const [routesError, setRoutesError] = useState('');
  const [pricingConfig, setPricingConfig] = useState(null);

  const [oneWayFares, setOneWayFares] = useState([]);
  const [oneWayFaresLoading, setOneWayFaresLoading] = useState(true);
  const [oneWayFaresError, setOneWayFaresError] = useState('');

  const [reviews, setReviews] = useState([]);
  const [reviewsSummary, setReviewsSummary] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState('');

  const loadVehicles = useCallback(async () => {
    setVehiclesLoading(true);
    setVehiclesError('');
    try {
      const res = await fetchVehicles();
      setVehicles(extractItems(res).map(normalizeVehicle).filter(Boolean));
    } catch (err) {
      setVehicles([]);
      setVehiclesError(getFriendlyError(err, 'Unable to load vehicle fleet right now.'));
    } finally {
      setVehiclesLoading(false);
    }
  }, []);

  const loadPackages = useCallback(async () => {
    setPackagesLoading(true);
    setPackagesError('');
    try {
      const res = await fetchPackages();
      setPackages(extractItems(res).map(normalizePackage).filter(Boolean));
    } catch (err) {
      setPackages([]);
      setPackagesError(getFriendlyError(err, 'Unable to load tour packages right now.'));
    } finally {
      setPackagesLoading(false);
    }
  }, []);

  const loadMoods = useCallback(async () => {
    setMoodsLoading(true);
    setMoodsError('');
    try {
      const res = await fetchMoods();
      setMoods(extractItems(res).map(normalizeMood).filter(Boolean));
    } catch (err) {
      setMoods([]);
      setMoodsError(getFriendlyError(err, 'Unable to load travel moods right now.'));
    } finally {
      setMoodsLoading(false);
    }
  }, []);

  const loadStates = useCallback(async () => {
    setStatesLoading(true);
    setStatesError('');
    try {
      const res = await fetchStates();
      setStates(extractItems(res).map(normalizeState).filter(Boolean));
    } catch (err) {
      setStates([]);
      setStatesError(getFriendlyError(err, 'Unable to load destinations right now.'));
    } finally {
      setStatesLoading(false);
    }
  }, []);

  const loadRoutes = useCallback(async () => {
    setRoutesLoading(true);
    setRoutesError('');
    try {
      const res = await fetchRoutes();
      setRoutes(extractItems(res).map(normalizeRoute).filter(Boolean));
      const cfg = res?.data?.data?.pricingConfig || null;
      if (cfg) setPricingConfig(cfg);
    } catch (err) {
      setRoutes([]);
      setRoutesError(getFriendlyError(err, 'Unable to load outstation routes right now.'));
    } finally {
      setRoutesLoading(false);
    }
  }, []);

  const loadOneWayFares = useCallback(async () => {
    setOneWayFaresLoading(true);
    setOneWayFaresError('');
    try {
      const res = await fetchOneWayFares();
      setOneWayFares(extractItems(res));
    } catch (err) {
      setOneWayFares([]);
      setOneWayFaresError(getFriendlyError(err, 'Unable to load fixed one-way cab fares right now.'));
    } finally {
      setOneWayFaresLoading(false);
    }
  }, []);

  const loadReviews = useCallback(async () => {
    setReviewsLoading(true);
    setReviewsError('');
    try {
      const res = await fetchReviews();
      const items = extractItems(res).map(normalizeReview).filter(Boolean);
      const summary = res?.data?.data?.summary || res?.data?.summary || null;
      setReviews(items);
      setReviewsSummary(summary);
    } catch (err) {
      setReviews([]);
      setReviewsSummary(null);
      setReviewsError(getFriendlyError(err, 'Unable to load guest reviews right now.'));
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVehicles();
    loadPackages();
    loadMoods();
    loadStates();
    loadRoutes();
    loadOneWayFares();
    loadReviews();
  }, [loadVehicles, loadPackages, loadMoods, loadStates, loadRoutes, loadOneWayFares, loadReviews]);

  const circuits = useMemo(() => {
    return packages
      .filter((pkg) => pkg.isCircuit)
      .sort((a, b) => (a.circuitMeta?.sortOrder ?? a.sortOrder ?? 0) - (b.circuitMeta?.sortOrder ?? b.sortOrder ?? 0))
      .map((pkg) => ({
        slug: pkg.slug,
        title: pkg.circuitMeta?.title || pkg.title,
        days: pkg.circuitMeta?.daysLabel || pkg.duration,
        desc: pkg.circuitMeta?.desc || pkg.cities.join(' · '),
        priceINR: pkg.priceINR,
        gallery: pkg.circuitMeta?.gallery?.length ? pkg.circuitMeta.gallery : pkg.images
      }));
  }, [packages]);

  const exploreStates = useMemo(
    () => states.filter((st) => st.showInExplore !== false),
    [states]
  );

  const rideStates = useMemo(
    () => states.filter((st) => st.showInRideBooking !== false),
    [states]
  );

  const allCities = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const st of rideStates) {
      for (const city of st.cities || []) {
        const key = `${st.slug}:${city.slug}`;
        if (seen.has(key)) continue;
        seen.add(key);
        list.push({
          ...city,
          stateId: st.slug,
          stateSlug: st.slug,
          stateName: st.name
        });
      }
    }
    return list;
  }, [rideStates]);

  const featuredCities = useMemo(
    () => allCities.filter((city) => city.isFeaturedHome),
    [allCities]
  );

  const stateDisplayNames = useMemo(
    () => buildStateDisplayNames(states),
    [states]
  );

  const value = useMemo(() => ({
    vehicles,
    vehiclesLoading,
    vehiclesError,
    reloadVehicles: loadVehicles,
    packages,
    packagesLoading,
    packagesError,
    reloadPackages: loadPackages,
    circuits,
    moods,
    moodsLoading,
    moodsError,
    reloadMoods: loadMoods,
    states,
    statesLoading,
    statesError,
    reloadStates: loadStates,
    routes,
    routesLoading,
    routesError,
    reloadRoutes: loadRoutes,
    pricingConfig,
    oneWayFares,
    oneWayFaresLoading,
    oneWayFaresError,
    reloadOneWayFares: loadOneWayFares,
    reviews,
    reviewsSummary,
    reviewsLoading,
    reviewsError,
    reloadReviews: loadReviews,
    exploreStates,
    rideStates,
    allCities,
    featuredCities,
    stateDisplayNames
  }), [
    vehicles, vehiclesLoading, vehiclesError, loadVehicles,
    packages, packagesLoading, packagesError, loadPackages,
    circuits,
    moods, moodsLoading, moodsError, loadMoods,
    states, statesLoading, statesError, loadStates,
    routes, routesLoading, routesError, loadRoutes, pricingConfig,
    oneWayFares, oneWayFaresLoading, oneWayFaresError, loadOneWayFares,
    reviews, reviewsSummary, reviewsLoading, reviewsError, loadReviews,
    exploreStates, rideStates, allCities, featuredCities, stateDisplayNames
  ]);

  return (
    <CatalogContext.Provider value={value}>
      {children}
    </CatalogContext.Provider>
  );
}

export const useCatalog = () => useContext(CatalogContext);
