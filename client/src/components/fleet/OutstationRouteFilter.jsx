import { useId, useMemo } from 'react';
import { MapPin, RotateCcw } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import PickupCityDropdown, { PICKUP_STATE_CITIES } from '../common/PickupCityDropdown';

export { PICKUP_STATE_CITIES };

const PRIORITY_UP_CITIES = new Set(['agra', 'mathura / vrindavan', 'varanasi', 'lucknow', 'ayodhya', 'prayagraj']);

export function parseRouteEndpoints(routeItem = {}) {
  const rawRoute = String(routeItem.route || '');
  const parts = rawRoute.split('→').map((part) => part.trim());
  const from = String(routeItem.from || parts[0] || '').trim();
  const to = String(routeItem.to || parts[1] || '').trim();
  return { from, to };
}

export function extractCityToken(rawValue = '') {
  const text = String(rawValue || '').trim();
  if (!text) return '';
  if (text.includes('—')) {
    return text.split('—').slice(1).join('—').trim();
  }
  if (text.includes(' - ')) {
    return text.split(' - ').slice(1).join(' - ').trim();
  }
  return text;
}

export function getRoutePreferenceRank(routeItem = {}) {
  const { from, to } = parseRouteEndpoints(routeItem);
  const fromLower = from.toLowerCase();
  const toLower = to.toLowerCase();
  const isUp =
    routeItem.destinationStateSlug === 'uttar-pradesh' ||
    PRIORITY_UP_CITIES.has(fromLower) ||
    PRIORITY_UP_CITIES.has(toLower);

  if (fromLower.includes('delhi') && toLower.includes('jaipur')) return 1;
  if (fromLower.includes('delhi') && isUp) return 2;
  if (fromLower.includes('delhi')) return 3;
  if (fromLower.includes('jaipur') && isUp) return 4;
  if (isUp) return 5;
  if (fromLower.includes('jaipur')) return 6;
  return 7;
}

export function sortRoutesByPreference(routes = []) {
  return [...routes].sort((a, b) => {
    const rankDiff = getRoutePreferenceRank(a) - getRoutePreferenceRank(b);
    if (rankDiff !== 0) return rankDiff;
    const orderA = Number.isFinite(Number(a.sortOrder)) ? Number(a.sortOrder) : 999;
    const orderB = Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 999;
    return orderA - orderB;
  });
}

export function normalizeRouteCityKey(rawName = '') {
  return String(rawName || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\/|\bncr\b|\bnew\b|\bold\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function mergeOutstationRoutes(routes = [], oneWayFares = []) {
  const fixedList = Array.isArray(oneWayFares) ? oneWayFares : [];
  const consumedFixed = new Set();

  const findMatchingFixed = (from = '', to = '') => {
    const fKey = normalizeRouteCityKey(from);
    const tKey = normalizeRouteCityKey(to);
    return fixedList.find((fx) => {
      const fxFrom = normalizeRouteCityKey(fx.from);
      const fxTo = normalizeRouteCityKey(fx.to);
      return fxFrom === fKey && fxTo === tKey;
    }) || null;
  };

  const enrichedBase = (Array.isArray(routes) ? routes : []).map((routeItem) => {
    const { from, to } = parseRouteEndpoints(routeItem);
    const matchedFixed = findMatchingFixed(from, to);
    if (matchedFixed?.slug) {
      consumedFixed.add(matchedFixed.slug);
    }
    return {
      ...routeItem,
      from: routeItem.from || from,
      to: routeItem.to || to,
      fixedFareSpec: matchedFixed || null,
      fixedRouteSlug: matchedFixed?.slug || ''
    };
  });

  const extraFixedCards = fixedList
    .filter((fx) => fx && fx.slug && !consumedFixed.has(fx.slug))
    .map((fx) => {
      const km = Number(fx.distanceKm) || 150;
      const approxHours = Math.max(2, Math.round((km / 55) * 2) / 2);
      return {
        id: fx.slug,
        slug: fx.slug,
        fixedRouteSlug: fx.slug,
        isFixedOnly: true,
        from: fx.from,
        to: fx.to,
        route: fx.route || `${fx.from} → ${fx.to}`,
        destinationStateSlug: fx.destinationStateSlug,
        distanceKm: km,
        distance: `${km} km`,
        durationHours: approxHours,
        duration: `~${approxHours} hrs`,
        estimatedDuration: `~${approxHours} hrs`,
        oneWayFareINR: Number(fx.sedanINR || 0),
        roundTripFareINR: Math.round((Number(fx.sedanINR || 0) * 1.8) / 10) * 10,
        fixedFareSpec: fx,
        sortOrder: 100 + (Number(fx.sortOrder) || 0)
      };
    });

  return [...enrichedBase, ...extraFixedCards];
}

function matchesPickupQuery(routeItem = {}, rawQuery = '') {
  const clean = String(rawQuery || '').trim().toLowerCase();
  if (!clean) return true;

  const { from, to } = parseRouteEndpoints(routeItem);
  const fromLower = from.toLowerCase();
  const toLower = to.toLowerCase();
  const fullRouteLower = String(routeItem.route || `${from} -> ${to}`).toLowerCase();
  const cityToken = extractCityToken(clean);

  if (rawQuery.includes('—') || rawQuery.includes(' - ')) {
    return fromLower === cityToken || fromLower.includes(cityToken) || cityToken.includes(fromLower);
  }

  // Match if the user picked or typed a state name or alias (e.g. "Rajasthan", "UP", "Delhi (NCR)", "Haryana")
  const matchedGroup = PICKUP_STATE_CITIES.find((g) =>
    g.stateName.toLowerCase() === clean ||
    g.stateName.toLowerCase().includes(clean) ||
    (g.stateAliases || []).some((a) => a === clean || a.includes(clean))
  );
  if (matchedGroup) {
    return matchedGroup.cities.some((c) => {
      const cLow = c.name.toLowerCase();
      return fromLower === cLow || fromLower.includes(cLow);
    });
  }

  // Match pickup OR destination OR route title when user searches freely (e.g. "Ajmer", "Meerut", "Kota", "Dehradun")
  return (
    fromLower.includes(cityToken) ||
    cityToken.includes(fromLower) ||
    toLower.includes(cityToken) ||
    fullRouteLower.includes(cityToken)
  );
}

export function useRouteCustomization(routes = [], pickupQuery = '') {
  return useMemo(() => {
    const orderedRoutes = sortRoutesByPreference(routes);
    const filteredRoutes = orderedRoutes.filter((routeItem) => matchesPickupQuery(routeItem, pickupQuery));

    const pickupCityToken = extractCityToken(pickupQuery);

    return {
      orderedRoutes,
      filteredRoutes,
      pickupCityToken
    };
  }, [routes, pickupQuery]);
}

export default function OutstationRouteFilter({
  tripType,
  onTripTypeChange,
  routes = [],
  selectedPickup = '',
  onPickupChange,
  matchCount = 0
}) {
  const { t } = useLanguage();
  const baseId = useId();

  const routeFromSet = useMemo(() => {
    const set = new Set();
    for (const r of routes) {
      const { from } = parseRouteEndpoints(r);
      if (from) set.add(from.toLowerCase());
    }
    return set;
  }, [routes]);

  return (
    <div className="route-customise-bar">
      <div className="route-customise-row route-customise-top">
        <div className="route-customise-label-group">
          <span className="route-customise-step">OPTION 1 · TRIP TYPE</span>
          <small>Choose journey mode</small>
        </div>
        <div className="segmented-control" role="group" aria-label="Choose trip type">
          <button
            type="button"
            aria-pressed={tripType === 'One-way'}
            className={tripType === 'One-way' ? 'selected' : ''}
            onClick={() => onTripTypeChange('One-way')}
          >
            {t('routesSection.oneWay')}
          </button>
          <button
            type="button"
            aria-pressed={tripType === 'Round trip'}
            className={tripType === 'Round trip' ? 'selected' : ''}
            onClick={() => onTripTypeChange('Round trip')}
          >
            {t('routesSection.roundTrip')}
          </button>
        </div>
      </div>

      <div className="route-customise-row route-customise-fields">
        <div className="route-filter-field">
          <label htmlFor={`${baseId}-pickup`}>
            <MapPin size={13} /> Search Route or Pickup City (From) — Delhi (NCR), Rajasthan, UP &amp; Haryana
          </label>
          <PickupCityDropdown
            id={`${baseId}-pickup`}
            value={selectedPickup}
            onChange={(nextVal) => onPickupChange(nextVal)}
            groups={PICKUP_STATE_CITIES}
            allowStateSelection
            displayMode="state-city"
            routeFromSet={routeFromSet}
            placeholder="Search any route city or select State → City (e.g. Ajmer, Meerut, Kota, Jaipur...)"
            ariaLabel="Search Route or Pickup City (From) — Delhi (NCR), Rajasthan, UP & Haryana"
          />
        </div>

        <div className="route-filter-status">
          <span className="route-filter-count">
            {matchCount} {matchCount === 1 ? 'route' : 'routes'}
          </span>
          {selectedPickup && (
            <button
              type="button"
              className="btn btn-outline route-filter-reset"
              onClick={() => onPickupChange('')}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
