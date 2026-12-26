import { STATE_THEMES } from '../themes/stateThemes';

const EXCLUDED_STATE_IDS = new Set(['all-india', 'jaipur']);

export const RIDE_STATES = Object.values(STATE_THEMES)
  .filter((state) => !EXCLUDED_STATE_IDS.has(state.id) && Array.isArray(state.cities) && state.cities.length > 0)
  .map((state) => ({
    id: state.id,
    name: state.name,
    cities: state.cities.map((city) => ({
      id: city.id,
      name: city.name
    }))
  }));

export const ALL_RIDE_CITIES = RIDE_STATES.flatMap((state) =>
  state.cities.map((city) => ({
    ...city,
    stateId: state.id,
    stateName: state.name
  }))
);

export function findRideState(query) {
  if (!query) return null;
  const normalized = query.trim().toLowerCase();
  if (normalized === 'all') return null;
  return (
    RIDE_STATES.find(
      (state) =>
        state.id.toLowerCase() === normalized ||
        state.name.toLowerCase() === normalized
    ) || null
  );
}

export function findRideCity(query) {
  if (!query) return null;
  const normalized = query.trim().toLowerCase();
  return (
    ALL_RIDE_CITIES.find(
      (city) =>
        city.name.toLowerCase() === normalized ||
        city.id.toLowerCase() === normalized
    ) ||
    ALL_RIDE_CITIES.find(
      (city) =>
        city.name.toLowerCase().includes(normalized) ||
        normalized.includes(city.name.toLowerCase())
    ) ||
    null
  );
}
