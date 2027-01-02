const defaults = require('../config/pricingDefaults');
const { Vehicle, Route, OneWayFare, PricingConfig } = require('../models');
const { AppError } = require('../middleware/errorHandler');
const { toSlug } = require('../utils/slugify');

const CURRENCY_FALLBACK_RATES = {
  INR: 1,
  USD: 0.012,
  EUR: 0.011,
  GBP: 0.0094,
  AUD: 0.018,
  NZD: 0.02,
  CAD: 0.016,
  JPY: 1.82,
  AED: 0.044
};

function assertFiniteNumber(value, field, { min = 0, max = 1e8, fallback } = {}) {
  if (value === undefined || value === null || value === '') {
    if (fallback !== undefined) return fallback;
    throw AppError.badRequest(`${field} is required.`);
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw AppError.badRequest(`${field} must be a finite number.`);
  }
  if (num < min || num > max) {
    throw AppError.badRequest(`${field} must be between ${min} and ${max}.`);
  }
  return num;
}

function roundMoney(value) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
}

function toPlain(doc) {
  if (!doc) return null;
  return typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
}

async function getActivePricingConfig() {
  try {
    if (typeof PricingConfig?.findOne === 'function') {
      const doc = await PricingConfig.findOne({ active: true });
      const plain = toPlain(doc);
      if (plain) return { ...defaults, ...plain };
    }
  } catch {
    // Allow isolated pure unit tests where mongoose connection isn't active
  }
  return { ...defaults };
}

async function resolveVehiclePricing(vehicleInput, config) {
  const clean = String(vehicleInput || '').trim();
  const cleanSlug = toSlug(clean);
  const cleanLower = clean.toLowerCase();

  let matched = null;
  try {
    if (clean && typeof Vehicle?.find === 'function') {
      const list = await Vehicle.find({ active: true }).sort({ sortOrder: 1 });
      const plains = Array.isArray(list) ? list.map(toPlain).filter(Boolean) : [];
      matched =
        plains.find((v) => (v.slug || '').toLowerCase() === cleanSlug) ||
        plains.find((v) => (v.name || '').toLowerCase() === cleanLower) ||
        plains.find((v) => (v.shortName || '').toLowerCase() === cleanLower) ||
        plains.find((v) => (v.name || '').toLowerCase().includes(cleanLower)) ||
        null;
      if (!matched && plains.length && !clean) {
        matched = plains[0];
      }
    }
  } catch {
    matched = null;
  }

  if (matched) {
    const p = matched.pricing || {};
    return {
      slug: matched.slug || matched.id,
      name: matched.name,
      ratePerKmINR: Number(matched.ratePerKmINR ?? p.ratePerKmINR ?? config.defaultSedanRatePerKmINR ?? 12),
      rental12h80kmINR: Number(matched.rental12h80kmINR ?? p.rental12h80kmINR ?? 1800),
      basePackageHours: matched.basePackageHours ?? p.basePackageHours ?? null,
      basePackageKm: matched.basePackageKm ?? p.basePackageKm ?? null,
      chauffeurFee12hINR: 0,
      extraHourINR: Number(matched.extraHourINR ?? p.extraHourINR ?? 150)
    };
  }

  const isDzire = !cleanSlug || cleanSlug === 'swift-dzire';
  const fallbackRate =
    config.vehicleRatesPerKmINR?.[clean] ||
    defaults.vehicleRatesPerKmINR?.[clean] ||
    (isDzire ? 12 : (config.defaultSedanRatePerKmINR || 12));

  return {
    slug: cleanSlug || 'swift-dzire',
    name: clean || 'Maruti Suzuki Swift Dzire',
    ratePerKmINR: fallbackRate,
    rental12h80kmINR: isDzire ? 1599 : 1800,
    basePackageHours: isDzire ? 6 : null,
    basePackageKm: isDzire ? 60 : null,
    chauffeurFee12hINR: 0,
    extraHourINR: isDzire ? 249 : 150
  };
}

async function resolveRouteDoc(routeSlugOrLabel) {
  const clean = String(routeSlugOrLabel || '').trim();
  if (!clean) return null;
  const slugCandidate = toSlug(clean.replace(/→/g, ' to '));

  if (typeof Route?.findOne !== 'function') return null;
  const doc = await Route.findOne({
    active: true,
    $or: [{ slug: slugCandidate }, { route: clean }]
  });
  return toPlain(doc);
}

async function resolveOneWayFareDoc(fixedSlug) {
  const clean = String(fixedSlug || '').trim();
  if (!clean) return null;
  if (typeof OneWayFare?.findOne !== 'function') return null;
  const doc = await OneWayFare.findOne({
    active: true,
    slug: toSlug(clean)
  });
  return toPlain(doc);
}

function resolveFixedOneWayVehicleFare(fixedDoc, vehicleInfo = {}) {
  const key = `${vehicleInfo.slug || ''} ${vehicleInfo.name || ''}`.toLowerCase();
  if (key.includes('crysta') || key.includes('innova')) return Number(fixedDoc.crystaINR || 0);
  if (key.includes('ertiga') || key.includes('suv')) return Number(fixedDoc.suvINR || 0);
  return Number(fixedDoc.sedanINR || 0);
}

const ACCOMMODATION_TIER_SPECS = [
  { key: 'none', label: 'Car-Only (No Hotel)', aliases: ['no hotel required', 'no hotel', 'car-only', 'car only', 'none'], multiplier: 0 },
  { key: 'budget', label: 'Budget Hotel', aliases: ['budget stay', 'budget hotel', 'budget'], multiplier: 0.65 },
  { key: 'standard', label: 'Standard Stay · 3-Star (★★★)', aliases: ['standard stay', 'standard', '3-star', '3 star', '3★'], multiplier: 1 },
  { key: 'premium', label: 'Premium Hotel · 4-Star (★★★★)', aliases: ['premium hotel', 'premium', 'superior', '4-star', '4 star', '4★'], multiplier: 1.9 },
  { key: 'luxury', label: 'Luxury Hotel · 5-Star (★★★★★)', aliases: ['luxury hotel', 'luxury', '5-star', '5 star', '5★'], multiplier: 4 }
];

function resolveAccommodationPricing(accommodationInput, nightlyStandardINR = 2800) {
  const cleanRaw = String(accommodationInput || 'Standard Stay').trim();
  const cleanLower = cleanRaw.toLowerCase();

  let spec = ACCOMMODATION_TIER_SPECS.find((item) =>
    item.aliases.some((alias) => cleanLower === alias)
  );
  if (!spec) {
    spec = ACCOMMODATION_TIER_SPECS.find((item) =>
      item.aliases.some((alias) => cleanLower.includes(alias))
    );
  }
  if (!spec) {
    spec = ACCOMMODATION_TIER_SPECS[2];
  }

  const baseNightly = Math.max(0, Number(nightlyStandardINR) || 0);
  const nightlyHotelINR = spec.multiplier === 0
    ? 0
    : spec.multiplier === 1
      ? baseNightly
      : Math.round((baseNightly * spec.multiplier) / 50) * 50;

  return {
    key: spec.key,
    label: spec.label,
    requested: cleanRaw || 'Standard Stay',
    multiplier: spec.multiplier,
    nightlyHotelINR
  };
}

function buildCurrencySummary({ baseINR, driverAllowanceINR, extrasINR, discountINR, gstRatePercent, currency = 'INR', exchangeRate }) {
  const safeBase = Math.max(0, roundMoney(baseINR));
  const safeAllowance = Math.max(0, roundMoney(driverAllowanceINR));
  const safeExtras = Math.max(0, roundMoney(extrasINR));
  const safeDiscount = Math.max(0, roundMoney(discountINR));
  const subtotalINR = Math.max(0, roundMoney(safeBase + safeAllowance + safeExtras - safeDiscount));
  const gstINR = roundMoney(subtotalINR * (gstRatePercent / 100));
  const estimatedTotalINR = roundMoney(subtotalINR + gstINR);

  const code = String(currency || 'INR').trim().toUpperCase() || 'INR';
  const rate =
    code === 'INR'
      ? 1
      : Number.isFinite(Number(exchangeRate)) && Number(exchangeRate) > 0
        ? Number(exchangeRate)
        : (CURRENCY_FALLBACK_RATES[code] || 1);

  const convert = (val) => {
    if (code === 'INR') return val;
    const raw = val * rate;
    return raw < 10 ? Number(raw.toFixed(2)) : Math.round(raw);
  };

  return {
    currency: code,
    exchangeRate: rate,
    baseINR: safeBase,
    driverAllowanceINR: safeAllowance,
    extrasINR: safeExtras,
    discountINR: safeDiscount,
    subtotalINR,
    gstINR,
    gstRatePercent,
    estimatedTotalINR,
    base: convert(safeBase),
    driverAllowance: convert(safeAllowance),
    extras: convert(safeExtras),
    discount: convert(safeDiscount),
    subtotal: convert(subtotalINR),
    gst: convert(gstINR),
    estimatedTotal: convert(estimatedTotalINR)
  };
}

function computeRouteFaresFromConfig(routeDoc, config = defaults, ratePerKmINR = config.defaultSedanRatePerKmINR || 12) {
  const allowance = Number(config.driverAllowancePerDayINR ?? 300);
  const multiplier = Number(config.roundTripMultiplier ?? 1.8);
  const km = Math.max(0, Number(routeDoc?.distanceKm || 0));
  const oneWayFareINR = km * ratePerKmINR + allowance;
  const roundTripFareINR = Math.round(oneWayFareINR * multiplier);
  return {
    oneWayFareINR,
    roundTripFareINR
  };
}

/**
 * Pure synchronous estimate computation using resolved DB records + config.
 */
function calculateEstimateFromModels({ payload = {}, config = defaults, vehicleInfo, routeDoc = null, fixedDoc = null }) {
  const inferredMode = payload.mode
    || (payload.fixedRouteSlug ? 'fixed_one_way'
      : payload.routeSlug || payload.tripType ? 'route'
        : payload.hours !== undefined || payload.plannedHours !== undefined ? 'rental_12h'
          : payload.accommodation !== undefined || payload.nights !== undefined ? 'custom_trip'
            : 'standard');

  const gstRatePercent = assertFiniteNumber(config.gstRatePercent, 'gstRatePercent', { min: 0, max: 50, fallback: 0 });
  const driverAllowancePerDayINR = assertFiniteNumber(config.driverAllowancePerDayINR, 'driverAllowancePerDayINR', { min: 0, max: 10000, fallback: 300 });
  const discountINR = assertFiniteNumber(payload.discountINR, 'discountINR', { min: 0, max: 5000000, fallback: 0 });

  if (inferredMode === 'fixed_one_way') {
    if (!fixedDoc) {
      throw AppError.notFound('Requested fixed one-way route not found.');
    }
    const baseINR = resolveFixedOneWayVehicleFare(fixedDoc, vehicleInfo);
    const money = buildCurrencySummary({
      baseINR,
      driverAllowanceINR: 0,
      extrasINR: 0,
      discountINR,
      gstRatePercent: 0, // Taxes already included in All-Inclusive Fixed One-Way drop fares
      currency: payload.currency,
      exchangeRate: payload.exchangeRate
    });

    return {
      mode: 'fixed_one_way',
      ...money,
      distanceCharge: baseINR,
      breakdown: {
        fixedRouteSlug: fixedDoc.slug,
        hub: fixedDoc.hub,
        route: fixedDoc.route,
        from: fixedDoc.from,
        to: fixedDoc.to,
        distanceKm: fixedDoc.distanceKm,
        distanceLabel: fixedDoc.distanceLabel,
        vehicleSlug: vehicleInfo.slug,
        vehicleName: vehicleInfo.name,
        sedanINR: fixedDoc.sedanINR,
        suvINR: fixedDoc.suvINR,
        crystaINR: fixedDoc.crystaINR,
        totalBillableKm: fixedDoc.distanceKm,
        allInclusive: true,
        pickupScope: fixedDoc.pickupScope
      },
      note: fixedDoc.allInclusiveNote || 'Cab fare, fuel charges, driver allowance, all toll taxes & state border taxes included. Airport/station parking & extra sightseeing detours excluded.'
    };
  }

  if (inferredMode === 'rental_12h') {
    const hasFixedVehicleBase = Boolean(vehicleInfo.basePackageHours && vehicleInfo.basePackageKm);
    const minHoursBound = hasFixedVehicleBase ? Number(vehicleInfo.basePackageHours) : 6;
    const requestedHours = assertFiniteNumber(payload.hours ?? payload.plannedHours, 'hours', { min: 6, max: 72, fallback: Number(vehicleInfo.basePackageHours ?? config.rentalBaseHours ?? 12) });
    const packageSpec = hasFixedVehicleBase
      ? {
          baseHours: Number(vehicleInfo.basePackageHours),
          baseKm: Number(vehicleInfo.basePackageKm),
          isShortTier: false
        }
      : (typeof defaults.resolveRentalPackageSpec === 'function'
          ? defaults.resolveRentalPackageSpec(requestedHours, config)
          : { baseHours: Number(config.rentalBaseHours ?? 12), baseKm: Number(config.rentalBaseKm ?? 80), isShortTier: false });
    const baseHours = packageSpec.baseHours;
    const baseKm = packageSpec.baseKm;
    const plannedHours = Math.max(minHoursBound, baseHours, Math.round(requestedHours));
    const rawPlannedKm = assertFiniteNumber(payload.kilometers ?? payload.plannedKilometers, 'kilometers', { min: 1, max: 2000, fallback: baseKm });
    const plannedKm = Math.max(baseKm, Math.round(rawPlannedKm));

    const extraHours = Math.max(0, plannedHours - baseHours);
    const extraKm = Math.max(0, plannedKm - baseKm);
    const baseINR = vehicleInfo.rental12h80kmINR;
    // Confirmed client rule: private chauffeur is included in the package price (no extra ₹400/₹500 surcharge)
    const driverAllowanceINR = 0;
    const extraHourCostINR = roundMoney(extraHours * vehicleInfo.extraHourINR);
    const extraKmCostINR = roundMoney(extraKm * vehicleInfo.ratePerKmINR);
    const extrasINR = roundMoney(extraHourCostINR + extraKmCostINR);

    const money = buildCurrencySummary({
      baseINR,
      driverAllowanceINR,
      extrasINR,
      discountINR,
      gstRatePercent,
      currency: payload.currency,
      exchangeRate: payload.exchangeRate
    });

    return {
      mode: 'rental_12h',
      ...money,
      distanceCharge: baseINR,
      driverAllowancePerDayINR,
      breakdown: {
        vehicleSlug: vehicleInfo.slug,
        vehicleName: vehicleInfo.name,
        ratePerKmINR: vehicleInfo.ratePerKmINR,
        rental12h80kmINR: vehicleInfo.rental12h80kmINR,
        chauffeurFee12hINR: 0,
        chauffeurIncluded: true,
        extraHourINR: vehicleInfo.extraHourINR,
        rentalBaseHours: baseHours,
        rentalBaseKm: baseKm,
        normalizedHours: plannedHours,
        normalizedKm: plannedKm,
        extraHours,
        extraKm,
        extraHourCostINR,
        extraKmCostINR,
        withChauffeur: true,
        isShortTierFallback: Boolean(packageSpec.isShortTier)
      },
      note: packageSpec.isShortTier
        ? `Private chauffeur included in package price; ${baseHours}h / ${baseKm}km allowance uses base vehicle tariff pending separate short-duration package rates.`
        : `Private chauffeur included in ${baseHours}h / ${baseKm}km package price; state permits & tolls outside city limits apply at actuals.`
    };
  }

  if (inferredMode === 'route') {
    const isRoundTrip = String(payload.tripType || '').toLowerCase() === 'round trip';
    const baseDistanceKm = routeDoc
      ? Number(routeDoc.distanceKm)
      : assertFiniteNumber(payload.distanceKm, 'distanceKm', { min: 1, max: 10000, fallback: 250 });

    const includedDays = isRoundTrip ? Number(config.roundTripIncludedDays ?? 2) : Number(config.oneWayIncludedDays ?? 1);
    const requestedDays = assertFiniteNumber(payload.tripDays ?? payload.days, 'tripDays', { min: 1, max: 60, fallback: includedDays });
    const normalizedDays = Math.max(includedDays, Math.round(requestedDays));

    const multiplier = Number(config.roundTripMultiplier ?? 1.8);
    const oneWayTotal = baseDistanceKm * vehicleInfo.ratePerKmINR + driverAllowancePerDayINR;
    const basePackageFareINR = isRoundTrip ? Math.round(oneWayTotal * multiplier) : oneWayTotal;
    const includedAllowanceINR = isRoundTrip ? Math.round(driverAllowancePerDayINR * multiplier) : driverAllowancePerDayINR;
    const extraDays = Math.max(0, normalizedDays - includedDays);
    const extraDaysAllowanceINR = extraDays * driverAllowancePerDayINR;

    const vehicleDistanceFareINR = basePackageFareINR - includedAllowanceINR;
    const waivedChauffeurAllowanceINR = includedAllowanceINR + extraDaysAllowanceINR;
    // Roll chauffeur allowance cleanly into top main base fare so customers see ₹0 separate charge
    const allInclusiveBaseRouteFareINR = vehicleDistanceFareINR + waivedChauffeurAllowanceINR;

    const routeStop = routeDoc?.optionalStops?.[0] || routeDoc?.optionalStop || null;
    const stopoverKm = payload.includeOptionalStop && routeStop
      ? Number(routeStop.extraKm || 0)
      : (!routeDoc ? assertFiniteNumber(payload.extraKm, 'extraKm', { min: 0, max: 2000, fallback: 0 }) : 0);
    const stopoverCostINR = roundMoney(stopoverKm * vehicleInfo.ratePerKmINR);
    const totalBillableKm = (isRoundTrip ? baseDistanceKm * 2 : baseDistanceKm) + stopoverKm;

    const tollINR = assertFiniteNumber(payload.tollINR, 'tollINR', { min: 0, max: 500000, fallback: 0 });
    const parkingINR = assertFiniteNumber(payload.parkingINR, 'parkingINR', { min: 0, max: 500000, fallback: 0 });
    const permitsINR = assertFiniteNumber(payload.permitsINR, 'permitsINR', { min: 0, max: 500000, fallback: 0 });
    const extrasINR = stopoverCostINR + tollINR + parkingINR + permitsINR;

    const money = buildCurrencySummary({
      baseINR: allInclusiveBaseRouteFareINR,
      driverAllowanceINR: 0,
      extrasINR,
      discountINR,
      gstRatePercent,
      currency: payload.currency,
      exchangeRate: payload.exchangeRate
    });

    return {
      mode: 'route',
      ...money,
      distanceCharge: allInclusiveBaseRouteFareINR,
      breakdown: {
        routeSlug: routeDoc?.slug || null,
        routeLabel: routeDoc?.route || null,
        vehicleSlug: vehicleInfo.slug,
        vehicleName: vehicleInfo.name,
        ratePerKmINR: vehicleInfo.ratePerKmINR,
        driverAllowancePerDayINR,
        tripType: isRoundTrip ? 'Round trip' : 'One-way',
        baseDistanceKm,
        totalBillableKm,
        includedDays,
        normalizedDays,
        stopoverKm,
        stopoverCostINR,
        vehicleDistanceFareINR,
        chauffeurAllowanceINR: 0,
        waivedChauffeurAllowanceINR,
        chauffeurAllowanceIncludedInBase: true
      },
      note: 'Intercity route base fare includes private chauffeur at ₹0 extra charge; FASTag tolls, border permits & parking apply at actuals.'
    };
  }

  if (inferredMode === 'custom_trip') {
    const days = Math.round(assertFiniteNumber(payload.days, 'days', { min: 1, max: 90, fallback: 4 }));
    const nights = Math.round(assertFiniteNumber(payload.nights, 'nights', { min: 0, max: 90, fallback: Math.max(0, days - 1) }));
    const baseDailyVehicleINR = Number(config.customTripDailyVehicleINR ?? 3800);
    const baseNightlyHotelINR = Number(config.customTripNightlyHotelINR ?? 2800);
    const sedanBaseRatePerKm = Number(config.defaultSedanRatePerKmINR ?? 12) || 12;

    const vehicleRatePerKm = Number(vehicleInfo.ratePerKmINR || sedanBaseRatePerKm);
    const vehicleMultiplier = Math.max(1, vehicleRatePerKm / sedanBaseRatePerKm);
    const dailyVehicleINR = vehicleMultiplier === 1
      ? baseDailyVehicleINR
      : Math.round((baseDailyVehicleINR * vehicleMultiplier) / 50) * 50;

    const rawCityCount = payload.citiesCount !== undefined && payload.citiesCount !== null
      ? assertFiniteNumber(payload.citiesCount, 'citiesCount', { min: 1, max: 30, fallback: 1 })
      : (typeof payload.cities === 'string' && payload.cities.trim()
          ? payload.cities.split(',').map((s) => s.trim()).filter(Boolean).length
          : 0);
    const citiesCount = rawCityCount > 0 ? Math.round(rawCityCount) : 0;
    const extraCitiesCount = citiesCount > 2 ? citiesCount - 2 : 0;
    const perExtraCityINR = extraCitiesCount > 0
      ? Math.round((75 * vehicleRatePerKm) / 50) * 50
      : 0;
    const extraCityCostINR = extraCitiesCount * perExtraCityINR;

    const accommodationSpec = resolveAccommodationPricing(payload.accommodation, baseNightlyHotelINR);
    const accommodation = accommodationSpec.requested;
    const nightlyHotelINR = accommodationSpec.nightlyHotelINR;

    const vehicleDaysBaseINR = days * dailyVehicleINR;
    const baseINR = vehicleDaysBaseINR + extraCityCostINR;
    const hotelCostINR = accommodationSpec.key === 'none' ? 0 : nights * nightlyHotelINR;

    const money = buildCurrencySummary({
      baseINR,
      driverAllowanceINR: 0,
      extrasINR: hotelCostINR,
      discountINR,
      gstRatePercent,
      currency: payload.currency,
      exchangeRate: payload.exchangeRate
    });

    return {
      mode: 'custom_trip',
      ...money,
      distanceCharge: baseINR,
      breakdown: {
        vehicleSlug: vehicleInfo.slug,
        vehicleName: vehicleInfo.name,
        vehicleRatePerKmINR: vehicleRatePerKm,
        days,
        nights,
        citiesCount,
        extraCitiesCount,
        perExtraCityINR,
        extraCityCostINR,
        vehicleDaysBaseINR,
        accommodation,
        accommodationTier: accommodationSpec.key,
        accommodationLabel: accommodationSpec.label,
        dailyVehicleINR,
        nightlyStandardHotelINR: baseNightlyHotelINR,
        nightlyHotelINR,
        hotelCostINR,
        driverAllowancePerDayINR,
        waivedChauffeurAllowanceINR: days * driverAllowancePerDayINR,
        chauffeurAllowanceIncludedInBase: true
      },
      note: 'Indicative custom itinerary estimate (chauffeur highway allowance included at ₹0 extra); final quotation confirmed by our travel desk.'
    };
  }

  // Standard distance/day estimator
  const safeDistanceKm = assertFiniteNumber(payload.distanceKm, 'distanceKm', { min: 0, max: 25000, fallback: 0 });
  const safeDays = Math.round(assertFiniteNumber(payload.days, 'days', { min: 1, max: 90, fallback: 1 }));
  const tollINR = assertFiniteNumber(payload.tollINR, 'tollINR', { min: 0, max: 500000, fallback: 0 });
  const parkingINR = assertFiniteNumber(payload.parkingINR, 'parkingINR', { min: 0, max: 500000, fallback: 0 });
  const permitsINR = assertFiniteNumber(payload.permitsINR, 'permitsINR', { min: 0, max: 500000, fallback: 0 });
  const accommodationINR = assertFiniteNumber(payload.accommodationINR, 'accommodationINR', { min: 0, max: 5000000, fallback: 0 });
  const additionalServicesINR = assertFiniteNumber(payload.additionalServicesINR, 'additionalServicesINR', { min: 0, max: 5000000, fallback: 0 });

  const minimumDailyKm = Number(config.minimumDailyKm ?? 250);
  const enforceMinDaily = Boolean(payload.enforceMinimumDailyKm);
  const billableKm = enforceMinDaily && safeDistanceKm > 0
    ? Math.max(safeDistanceKm, safeDays * minimumDailyKm)
    : safeDistanceKm;

  const waivedChauffeurAllowanceINR = safeDays * driverAllowancePerDayINR;
  const distanceFareINR = billableKm * vehicleInfo.ratePerKmINR;
  const baseINR = distanceFareINR + waivedChauffeurAllowanceINR;
  const extrasINR = tollINR + parkingINR + permitsINR + accommodationINR + additionalServicesINR;

  const money = buildCurrencySummary({
    baseINR,
    driverAllowanceINR: 0,
    extrasINR,
    discountINR,
    gstRatePercent,
    currency: payload.currency,
    exchangeRate: payload.exchangeRate
  });

  return {
    mode: 'standard',
    ...money,
    distanceCharge: baseINR,
    breakdown: {
      vehicleSlug: vehicleInfo.slug,
      vehicleName: vehicleInfo.name,
      ratePerKmINR: vehicleInfo.ratePerKmINR,
      driverAllowancePerDayINR,
      waivedChauffeurAllowanceINR,
      chauffeurAllowanceIncludedInBase: true,
      distanceFareINR,
      minimumDailyKm,
      billableKm,
      days: safeDays,
      tollINR,
      parkingINR,
      permitsINR,
      accommodationINR,
      additionalServicesINR
    },
    note: 'Indicative estimate calculated from live fleet rates and pricing configuration.'
  };
}

/**
 * Async MongoDB-backed pricing engine. Reads Vehicle, PricingConfig & Route from DB.
 */
async function estimateFareFromDb(payload = {}) {
  const config = await getActivePricingConfig();
  const vehicleInfo = await resolveVehiclePricing(payload.vehicle, config);

  let fixedDoc = null;
  if (payload.fixedRouteSlug || payload.mode === 'fixed_one_way') {
    fixedDoc = await resolveOneWayFareDoc(payload.fixedRouteSlug || payload.routeSlug);
    if (!fixedDoc) {
      throw AppError.notFound('Requested fixed one-way route not found.');
    }
    return calculateEstimateFromModels({
      payload: { ...payload, mode: 'fixed_one_way' },
      config,
      vehicleInfo,
      fixedDoc
    });
  }

  let routeDoc = null;
  if (payload.routeSlug) {
    routeDoc = await resolveRouteDoc(payload.routeSlug);
    if (!routeDoc) {
      throw AppError.notFound('Requested route not found.');
    }
  } else if (payload.selectedRoute) {
    routeDoc = await resolveRouteDoc(payload.selectedRoute);
  }

  return calculateEstimateFromModels({
    payload,
    config,
    vehicleInfo,
    routeDoc,
    fixedDoc
  });
}

/**
 * Backward-compatible synchronous helper used in unit tests without async DB calls.
 */
function calculateEstimatedFare(params = {}) {
  const config = { ...defaults };
  const cleanVehicle = String(params.vehicle || 'Maruti Suzuki Swift Dzire');
  const ratePerKmINR = config.vehicleRatesPerKmINR[cleanVehicle] || config.defaultSedanRatePerKmINR || 12;
  const vehicleInfo = {
    slug: toSlug(cleanVehicle),
    name: cleanVehicle,
    ratePerKmINR,
    rental12h80kmINR: 1800,
    chauffeurFee12hINR: 0,
    extraHourINR: 150
  };
  return calculateEstimateFromModels({ payload: params, config, vehicleInfo });
}

module.exports = {
  getActivePricingConfig,
  resolveVehiclePricing,
  resolveRouteDoc,
  resolveAccommodationPricing,
  computeRouteFaresFromConfig,
  calculateEstimateFromModels,
  estimateFareFromDb,
  calculateEstimatedFare
};
