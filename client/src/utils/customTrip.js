export const buildCustomTripUrl = ({
  state,
  cities,
  days,
  nights,
  accommodation,
  vehicle,
  preferences
} = {}) => {
  const params = new URLSearchParams();
  if (state) params.set('state', state);
  if (cities) params.set('cities', cities);
  if (days) params.set('days', String(days));
  if (nights !== undefined && nights !== null) params.set('nights', String(nights));
  if (accommodation) params.set('accommodation', accommodation);
  if (vehicle) params.set('vehicle', vehicle);
  if (preferences) params.set('preferences', preferences);
  const query = params.toString();
  return query ? `/custom-trip?${query}` : '/custom-trip';
};

export function findDestinationState(states = [], keyOrName = '') {
  const clean = String(keyOrName || '').trim().toLowerCase();
  if (!clean) return null;
  return (
    states.find(
      (st) =>
        (st.slug || '').toLowerCase() === clean ||
        (st.id || '').toLowerCase() === clean ||
        (st.name || '').toLowerCase() === clean ||
        (st.themeName || '').toLowerCase() === clean
    ) || null
  );
}

export function findDestinationCity(cities = [], keyOrName = '') {
  const clean = String(keyOrName || '').trim().toLowerCase();
  if (!clean) return null;
  return (
    cities.find(
      (city) =>
        (city.slug || '').toLowerCase() === clean ||
        (city.id || '').toLowerCase() === clean ||
        (city.name || '').toLowerCase() === clean
    ) || null
  );
}

export function buildStateDisplayNames(states = []) {
  return states.reduce((acc, st) => {
    const key = st?.slug || st?.id;
    if (key && st?.name) {
      acc[key] = st.name;
    }
    return acc;
  }, {});
}
