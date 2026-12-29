import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, MapPin, RotateCcw, Search, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const PRIORITY_UP_CITIES = new Set(['agra', 'mathura / vrindavan', 'varanasi', 'lucknow', 'ayodhya', 'prayagraj']);

export const PICKUP_STATE_CITIES = [
  {
    stateName: 'Delhi (NCR)',
    stateAliases: ['delhi', 'ncr', 'delhi ncr', 'new delhi'],
    cities: [
      { name: 'Delhi', aliases: ['new delhi', 'old delhi', 'ncr', 'delhi airport'] }
    ]
  },
  {
    stateName: 'Rajasthan',
    stateAliases: ['rajasthan', 'rj'],
    cities: [
      { name: 'Jaipur' },
      { name: 'Udaipur', aliases: ['udaypur'] },
      { name: 'Jodhpur' },
      { name: 'Ajmer' },
      { name: 'Kota' },
      { name: 'Bikaner' },
      { name: 'Pushkar' }
    ]
  },
  {
    stateName: 'Uttar Pradesh',
    stateAliases: ['uttar pradesh', 'up', 'u.p'],
    cities: [
      { name: 'Lucknow', aliases: ['lakhnow'] },
      { name: 'Agra' },
      { name: 'Varanasi', aliases: ['kashi', 'banaras'] },
      { name: 'Ayodhya' },
      { name: 'Prayagraj', aliases: ['pragraj', 'allahabad'] },
      { name: 'Kanpur' },
      { name: 'Noida' },
      { name: 'Ghaziabad', aliases: ['gaiyabaad', 'gaziabad'] },
      { name: 'Mathura' },
      { name: 'Vrindavan', aliases: ['viravan'] },
      { name: 'Meerut', aliases: ['merath'] },
      { name: 'Aligarh', aliases: ['alighad'] },
      { name: 'Gorakhpur', aliases: ['goorakpur'] }
    ]
  },
  {
    stateName: 'Haryana',
    stateAliases: ['haryana', 'hariyana', 'hr'],
    cities: [
      { name: 'Faridabad', aliases: ['faridabaad'] },
      { name: 'Gurgaon', aliases: ['gurgao', 'gurugram'] }
    ]
  }
];

const CITY_TO_STATE = new Map();
for (const group of PICKUP_STATE_CITIES) {
  for (const city of group.cities) {
    CITY_TO_STATE.set(city.name.toLowerCase(), group.stateName);
    for (const alias of city.aliases || []) {
      CITY_TO_STATE.set(alias.toLowerCase(), group.stateName);
    }
  }
}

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

function matchesPickupQuery(routeFrom = '', rawQuery = '') {
  const clean = String(rawQuery || '').trim().toLowerCase();
  if (!clean) return true;

  const fromLower = String(routeFrom || '').trim().toLowerCase();
  const cityToken = extractCityToken(clean);

  if (rawQuery.includes('—') || rawQuery.includes(' - ')) {
    return fromLower === cityToken || fromLower.includes(cityToken) || cityToken.includes(fromLower);
  }

  if (fromLower.includes(cityToken) || cityToken.includes(fromLower)) return true;

  // Match if the user typed a state name or alias (e.g. "Rajasthan", "UP", "Delhi NCR", "Haryana")
  const matchedGroup = PICKUP_STATE_CITIES.find((g) =>
    g.stateName.toLowerCase().includes(clean) ||
    (g.stateAliases || []).some((a) => a === clean || a.includes(clean))
  );
  if (matchedGroup) {
    return matchedGroup.cities.some((c) => {
      const cLow = c.name.toLowerCase();
      return fromLower === cLow || fromLower.includes(cLow);
    });
  }

  return false;
}

export function useRouteCustomization(routes = [], pickupQuery = '') {
  return useMemo(() => {
    const orderedRoutes = sortRoutesByPreference(routes);
    const filteredRoutes = orderedRoutes.filter((routeItem) => {
      const { from } = parseRouteEndpoints(routeItem);
      return matchesPickupQuery(from, pickupQuery);
    });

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
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const routeFromSet = useMemo(() => {
    const set = new Set();
    for (const r of routes) {
      const { from } = parseRouteEndpoints(r);
      if (from) set.add(from.toLowerCase());
    }
    return set;
  }, [routes]);

  const filteredGroups = useMemo(() => {
    const q = String(selectedPickup || '').trim().toLowerCase();
    return PICKUP_STATE_CITIES.map((group) => {
      const stateMatch =
        !q ||
        group.stateName.toLowerCase().includes(q) ||
        (group.stateAliases || []).some((a) => a.includes(q));

      const matchingCities = stateMatch
        ? group.cities
        : group.cities.filter((c) => {
            const cLower = c.name.toLowerCase();
            if (cLower.includes(q) || `${group.stateName} — ${c.name}`.toLowerCase().includes(q)) return true;
            return (c.aliases || []).some((a) => a.includes(q));
          });

      if (!matchingCities.length) return null;
      return {
        stateName: group.stateName,
        cities: matchingCities
      };
    }).filter(Boolean);
  }, [selectedPickup]);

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
        <div className="route-filter-field route-search-combobox" ref={rootRef}>
          <label htmlFor={`${baseId}-pickup`}>
            <MapPin size={13} /> Pickup City (From) — Delhi (NCR), Rajasthan, UP &amp; Haryana
          </label>
          <div className={`route-search-input-wrap ${open ? 'is-open' : ''}`}>
            <Search size={14} className="route-search-icon" aria-hidden="true" />
            <input
              id={`${baseId}-pickup`}
              type="text"
              role="combobox"
              aria-expanded={open}
              aria-autocomplete="list"
              className="route-search-input"
              placeholder="Search pickup state or city (e.g. Delhi, Rajasthan - Jaipur, Noida, Gurgaon...)"
              value={selectedPickup}
              onFocus={() => setOpen(true)}
              onClick={() => setOpen(true)}
              onChange={(e) => {
                onPickupChange(e.target.value);
                setOpen(true);
              }}
            />
            {selectedPickup ? (
              <button
                type="button"
                className="route-search-clear"
                aria-label="Clear Pickup City"
                onClick={() => {
                  onPickupChange('');
                  setOpen(true);
                }}
              >
                <X size={13} />
              </button>
            ) : (
              <button
                type="button"
                className="route-search-toggle"
                aria-label="Browse Pickup States and Cities"
                onClick={() => setOpen((prev) => !prev)}
              >
                <ChevronDown size={14} />
              </button>
            )}
          </div>

          {open && (
            <div className="route-search-menu" role="listbox" aria-label="Pickup states and cities">
              {filteredGroups.length > 0 ? (
                filteredGroups.map((group) => (
                  <div className="route-search-group" key={group.stateName}>
                    <div className="route-search-group-head">
                      <span>{group.stateName}</span>
                      <small>{group.cities.length} {group.cities.length === 1 ? 'city' : 'cities'}</small>
                    </div>
                    {group.cities.map((cityObj) => {
                      const displayLabel = `${group.stateName} — ${cityObj.name}`;
                      const hasDirectRoutes = routeFromSet.has(cityObj.name.toLowerCase());
                      return (
                        <button
                          type="button"
                          role="option"
                          key={`${group.stateName}-${cityObj.name}`}
                          className={`route-search-option ${selectedPickup.toLowerCase() === displayLabel.toLowerCase() ? 'is-active' : ''}`}
                          onClick={() => {
                            onPickupChange(displayLabel);
                            setOpen(false);
                          }}
                        >
                          <div className="route-search-option-main">
                            <strong>{cityObj.name}</strong>
                            <small>{group.stateName}</small>
                          </div>
                          {hasDirectRoutes && <span className="route-search-badge">Popular Routes</span>}
                        </button>
                      );
                    })}
                  </div>
                ))
              ) : (
                <div className="route-search-empty">
                  No matching city in Delhi (NCR), Rajasthan, UP or Haryana — keep typing to request "{selectedPickup}" as custom pickup.
                </div>
              )}
            </div>
          )}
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
