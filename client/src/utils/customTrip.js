export const TRIP_DURATION_OPTIONS = [
  { label: '2 Days / 1 Night', shortLabel: '2D / 1N', days: 2, nights: 1 },
  { label: '3 Days / 2 Nights', shortLabel: '3D / 2N', days: 3, nights: 2 },
  { label: '4 Days / 3 Nights', shortLabel: '4D / 3N', days: 4, nights: 3 },
  { label: '5 Days / 4 Nights', shortLabel: '5D / 4N', days: 5, nights: 4 },
  { label: '6 Days / 5 Nights', shortLabel: '6D / 5N', days: 6, nights: 5 },
  { label: '7 Days / 6 Nights', shortLabel: '7D / 6N', days: 7, nights: 6 },
  { label: '8 Days / 7 Nights', shortLabel: '8D / 7N', days: 8, nights: 7 },
  { label: '10 Days / 9 Nights', shortLabel: '10D / 9N', days: 10, nights: 9 }
];

export const ACCOMMODATION_STAY_OPTIONS = [
  { value: 'Budget stay', label: 'Budget Hotel', shortLabel: 'Budget Hotel', stars: '' },
  { value: 'Standard Stay', label: 'Standard Stay · 3-Star (★★★)', shortLabel: 'Standard · 3★', stars: '★★★' },
  { value: 'Premium hotel', label: 'Premium Hotel · 4-Star (★★★★)', shortLabel: 'Premium · 4★', stars: '★★★★' },
  { value: 'Luxury hotel', label: 'Luxury Hotel · 5-Star (★★★★★)', shortLabel: 'Luxury · 5★', stars: '★★★★★' },
  { value: 'No hotel required', label: 'Car-Only (No Hotel)', shortLabel: 'Car-Only (No Hotel)', stars: '' }
];

export function normalizeAccommodationValue(rawValue, fallback = 'Standard Stay') {
  const clean = String(rawValue || '').trim().toLowerCase();
  if (!clean) return fallback;
  const match = ACCOMMODATION_STAY_OPTIONS.find(
    (opt) =>
      opt.value.toLowerCase() === clean ||
      opt.label.toLowerCase() === clean ||
      opt.shortLabel.toLowerCase() === clean
  );
  if (match) return match.value;
  if (clean.includes('budget')) return 'Budget stay';
  if (clean.includes('standard') || clean.includes('3')) return 'Standard Stay';
  if (clean.includes('premium') || clean.includes('4')) return 'Premium hotel';
  if (clean.includes('luxury') || clean.includes('5')) return 'Luxury hotel';
  if (clean.includes('no hotel') || clean.includes('car-only')) return 'No hotel required';
  return fallback;
}

export function getAccommodationLabel(rawValue) {
  const normalized = normalizeAccommodationValue(rawValue, '');
  const match = ACCOMMODATION_STAY_OPTIONS.find((opt) => opt.value === normalized);
  return match ? match.label : (rawValue || 'Standard Stay · 3-Star (★★★)');
}

export const buildCustomTripUrl = ({
  pickupState,
  pickup,
  state,
  cities,
  days,
  nights,
  accommodation,
  vehicle
} = {}) => {
  const params = new URLSearchParams();
  if (pickupState) params.set('pickupState', pickupState);
  if (pickup) params.set('pickup', pickup);
  if (state) params.set('state', state);
  if (cities) params.set('cities', cities);
  if (days) params.set('days', String(days));
  if (nights !== undefined && nights !== null) params.set('nights', String(nights));
  if (accommodation) params.set('accommodation', accommodation);
  if (vehicle) params.set('vehicle', vehicle);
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
