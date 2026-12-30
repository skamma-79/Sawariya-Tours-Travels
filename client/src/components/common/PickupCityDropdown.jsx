import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, MapPin, Search, X } from 'lucide-react';

export const PICKUP_STATE_CITIES = [
  {
    stateName: 'Delhi (NCR)',
    stateSlug: 'delhi',
    stateAliases: ['delhi', 'ncr', 'delhi ncr', 'delhi / ncr', 'new delhi'],
    cities: [
      { name: 'Delhi', aliases: ['new delhi', 'old delhi', 'ncr', 'delhi airport'] }
    ]
  },
  {
    stateName: 'Rajasthan',
    stateSlug: 'rajasthan',
    stateAliases: ['rajasthan', 'rj'],
    cities: [
      { name: 'Jaipur' },
      { name: 'Udaipur', aliases: ['udaypur'] },
      { name: 'Jodhpur' },
      { name: 'Jaisalmer' },
      { name: 'Ajmer' },
      { name: 'Kota' },
      { name: 'Bikaner' },
      { name: 'Pushkar' }
    ]
  },
  {
    stateName: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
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
    stateSlug: 'haryana',
    stateAliases: ['haryana', 'hariyana', 'hr'],
    cities: [
      { name: 'Faridabad', aliases: ['faridabaad'] },
      { name: 'Gurgaon', aliases: ['gurgao', 'gurugram'] }
    ]
  }
];

export function mergePickupGroupsWithStates(rideStates = []) {
  const merged = PICKUP_STATE_CITIES.map((group) => ({
    ...group,
    cities: [...group.cities]
  }));

  const findGroup = (st) => {
    const slug = String(st.slug || '').toLowerCase();
    const name = String(st.name || '').toLowerCase();
    return merged.find(
      (g) =>
        g.stateSlug === slug ||
        g.stateName.toLowerCase() === name ||
        (g.stateAliases || []).some((a) => a === name || a === slug)
    );
  };

  for (const st of rideStates) {
    if (!st?.name || st.slug === 'jaipur') continue;
    const existingGroup = findGroup(st);
    const incomingCities = (st.cities || []).map((c) => ({ name: c.name })).filter((c) => c.name);
    if (existingGroup) {
      const known = new Set();
      for (const c of existingGroup.cities) {
        known.add(c.name.toLowerCase());
        for (const a of c.aliases || []) known.add(a.toLowerCase());
      }
      for (const c of incomingCities) {
        if (!known.has(c.name.toLowerCase())) {
          existingGroup.cities.push(c);
          known.add(c.name.toLowerCase());
        }
      }
    } else if (incomingCities.length) {
      merged.push({
        stateName: st.name,
        stateSlug: st.slug,
        stateAliases: [st.name.toLowerCase(), String(st.slug || '').toLowerCase()].filter(Boolean),
        cities: incomingCities
      });
    }
  }

  return merged;
}

export function findPickupStateForCity(groups = PICKUP_STATE_CITIES, rawCity = '') {
  const clean = String(rawCity || '').trim().toLowerCase();
  if (!clean) return null;
  for (const group of groups) {
    if (
      group.stateName.toLowerCase() === clean ||
      (group.stateAliases || []).some((a) => a === clean)
    ) {
      return group;
    }
    const cityMatch = (group.cities || []).find(
      (c) =>
        c.name.toLowerCase() === clean ||
        (c.aliases || []).some((a) => a.toLowerCase() === clean) ||
        `${group.stateName} — ${c.name}`.toLowerCase() === clean
    );
    if (cityMatch) return group;
  }
  return null;
}

export default function PickupCityDropdown({
  id,
  value = '',
  onChange,
  groups = PICKUP_STATE_CITIES,
  allowStateSelection = false,
  displayMode = 'city',
  routeFromSet,
  placeholder = 'Select or search state & city (e.g. Rajasthan — Jaipur, Jaisalmer...)',
  inputClassName = '',
  required = false,
  allowClear = true,
  ariaLabel = 'Pickup state and city'
}) {
  const generatedId = useId();
  const inputId = id || `${generatedId}-pickup`;
  const [open, setOpen] = useState(false);
  const [searchActive, setSearchActive] = useState(false);
  const [hoveredStateName, setHoveredStateName] = useState(null);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
        setSearchActive(false);
        setHoveredStateName(null);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setSearchActive(false);
        setHoveredStateName(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const activeQuery = searchActive ? String(value || '').trim().toLowerCase() : '';

  const filteredGroups = useMemo(() => {
    return groups
      .map((group) => {
        const stateMatch =
          !activeQuery ||
          group.stateName.toLowerCase().includes(activeQuery) ||
          (group.stateAliases || []).some((a) => a.includes(activeQuery));

        const matchingCities = stateMatch
          ? group.cities
          : group.cities.filter((c) => {
              const cLower = c.name.toLowerCase();
              if (cLower.includes(activeQuery) || `${group.stateName} — ${c.name}`.toLowerCase().includes(activeQuery)) {
                return true;
              }
              return (c.aliases || []).some((a) => a.includes(activeQuery));
            });

        if (!matchingCities.length) return null;
        return {
          ...group,
          cities: matchingCities
        };
      })
      .filter(Boolean);
  }, [groups, activeQuery]);

  const matchedGroupForValue = useMemo(
    () => findPickupStateForCity(groups, value),
    [groups, value]
  );

  const activeFlyoutGroup = useMemo(() => {
    if (hoveredStateName) {
      const hoveredMatch = filteredGroups.find((g) => g.stateName === hoveredStateName);
      if (hoveredMatch) return hoveredMatch;
    }
    if (activeQuery && filteredGroups.length > 0) {
      return filteredGroups[0];
    }
    return null;
  }, [hoveredStateName, activeQuery, filteredGroups]);

  const openMenu = () => {
    setOpen(true);
    setSearchActive(false);
    setHoveredStateName(null);
  };

  const handleSelectCity = (group, cityObj) => {
    const nextValue = displayMode === 'state-city'
      ? `${group.stateName} — ${cityObj.name}`
      : cityObj.name;
    setSearchActive(false);
    setHoveredStateName(null);
    setOpen(false);
    onChange?.(nextValue, {
      stateName: group.stateName,
      stateSlug: group.stateSlug,
      cityName: cityObj.name,
      isStateOnly: false
    });
  };

  const handleSelectStateOnly = (group) => {
    setSearchActive(false);
    setHoveredStateName(null);
    setOpen(false);
    onChange?.(group.stateName, {
      stateName: group.stateName,
      stateSlug: group.stateSlug,
      cityName: '',
      isStateOnly: true
    });
  };

  return (
    <div className="route-search-combobox" ref={rootRef}>
      <div className={`route-search-input-wrap ${open ? 'is-open' : ''} ${inputClassName}`}>
        <Search size={14} className="route-search-icon" aria-hidden="true" />
        <input
          id={inputId}
          type="text"
          role="combobox"
          required={required}
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-autocomplete="list"
          className="route-search-input"
          placeholder={placeholder}
          value={value}
          onFocus={openMenu}
          onClick={openMenu}
          onChange={(e) => {
            setOpen(true);
            setSearchActive(true);
            setHoveredStateName(null);
            onChange?.(e.target.value, null);
          }}
        />
        {allowClear && value ? (
          <button
            type="button"
            className="route-search-clear"
            aria-label="Clear Pickup City"
            onClick={() => {
              setSearchActive(false);
              setHoveredStateName(null);
              setOpen(true);
              onChange?.('', null);
            }}
          >
            <X size={13} />
          </button>
        ) : (
          <button
            type="button"
            className="route-search-toggle"
            aria-label="Toggle Pickup States and Cities Dropdown"
            onClick={() => {
              if (open) {
                setOpen(false);
                setSearchActive(false);
                setHoveredStateName(null);
              } else {
                openMenu();
              }
            }}
          >
            <ChevronDown size={14} />
          </button>
        )}
      </div>

      {open && (
        <div
          className="route-cascading-menu"
          role="region"
          aria-label="Pickup states and cities"
          onMouseLeave={() => {
            if (!activeQuery) setHoveredStateName(null);
          }}
        >
          <div className="route-states-dropdown" role="listbox" aria-label="Pickup states">
            <div className="route-dropdown-caption">States (hover to view cities)</div>
            {filteredGroups.length > 0 ? (
              filteredGroups.map((group) => {
                const isFlyoutOpen = activeFlyoutGroup?.stateName === group.stateName;
                const isCurrentValueState = matchedGroupForValue?.stateName === group.stateName;
                return (
                  <button
                    type="button"
                    role="option"
                    aria-selected={isFlyoutOpen || isCurrentValueState}
                    aria-expanded={isFlyoutOpen}
                    key={group.stateName}
                    className={`route-state-item ${isFlyoutOpen ? 'is-hovered' : ''} ${isCurrentValueState ? 'is-selected-state' : ''}`}
                    onMouseEnter={() => setHoveredStateName(group.stateName)}
                    onFocus={() => setHoveredStateName(group.stateName)}
                    onClick={() => setHoveredStateName(group.stateName)}
                  >
                    <span className="route-nested-state-left">
                      <MapPin size={13} className="route-nested-pin" aria-hidden="true" />
                      <strong>{group.stateName}</strong>
                    </span>
                    <span className="route-state-item-right">
                      <small>{group.cities.length}</small>
                      <ChevronRight size={14} aria-hidden="true" />
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="route-search-empty">
                No matching state or city found — keep typing to use "{value}" as a custom pickup location.
              </div>
            )}
          </div>

          {activeFlyoutGroup && (
            <div className="route-cities-dropdown" role="listbox" aria-label={`${activeFlyoutGroup.stateName} cities`}>
              <div className="route-dropdown-caption">
                {activeFlyoutGroup.stateName} · Cities
              </div>
              {allowStateSelection && (
                <button
                  type="button"
                  role="option"
                  aria-selected={String(value || '').trim().toLowerCase() === activeFlyoutGroup.stateName.toLowerCase()}
                  className={`route-search-option route-sub-option route-sub-option-all ${
                    String(value || '').trim().toLowerCase() === activeFlyoutGroup.stateName.toLowerCase() ? 'is-active' : ''
                  }`}
                  onClick={() => handleSelectStateOnly(activeFlyoutGroup)}
                >
                  <div className="route-search-option-main">
                    <strong>All {activeFlyoutGroup.stateName} routes</strong>
                    <small>Show every pickup city in {activeFlyoutGroup.stateName}</small>
                  </div>
                </button>
              )}
              {activeFlyoutGroup.cities.map((cityObj) => {
                const stateCityLabel = `${activeFlyoutGroup.stateName} — ${cityObj.name}`;
                const normVal = String(value || '').trim().toLowerCase();
                const isActive =
                  normVal === stateCityLabel.toLowerCase() ||
                  normVal === cityObj.name.toLowerCase();
                const hasDirectRoutes = routeFromSet?.has(cityObj.name.toLowerCase());

                return (
                  <button
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    key={`${activeFlyoutGroup.stateName}-${cityObj.name}`}
                    className={`route-search-option route-sub-option ${isActive ? 'is-active' : ''}`}
                    onClick={() => handleSelectCity(activeFlyoutGroup, cityObj)}
                  >
                    <div className="route-search-option-main">
                      <strong>{cityObj.name}</strong>
                      <small>{activeFlyoutGroup.stateName}</small>
                    </div>
                    {hasDirectRoutes && <span className="route-search-badge">Popular Routes</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
