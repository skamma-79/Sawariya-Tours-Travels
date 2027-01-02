export const REVIEW_NAME_MIN = 2;
export const REVIEW_NAME_MAX = 80;
export const REVIEW_MIN_WORDS = 5;
export const REVIEW_MESSAGE_MAX = 500;
export const REVIEW_CITY_MAX = 80;
export const REVIEW_COUNTRY_MAX = 80;

export const SERVICE_TYPE_OPTIONS = [
  'Private Chauffeur Tour',
  'Golden Triangle Classic',
  'Rajasthan Private Tour',
  'Uttar Pradesh Spiritual Tour',
  'Same-Day City Sightseeing',
  'Outstation One-Way / Round-Trip Cab',
  'Car Rental with Driver',
  'Custom India Itinerary',
  'Airport / Station Transfer'
];

export const RATING_LABELS = {
  1: '1 Star — Poor',
  2: '2 Stars — Fair',
  3: '3 Stars — Good',
  4: '4 Stars — Very Good',
  5: '5 Stars — Exceptional'
};

const EMAIL_RE = /^[^\s@<>()[\]\\,;:\"]+@[^\s@<>()[\]\\,;:\"]+\.[^\s@<>()[\]\\,;:\"]{2,}$/;

export function countMeaningfulWords(value = '') {
  if (typeof value !== 'string') return 0;
  const cleaned = value.trim();
  if (!cleaned) return 0;
  return cleaned
    .split(/\s+/)
    .filter((token) => /[A-Za-z0-9\u00C0-\u024F\u0900-\u097F]/.test(token))
    .length;
}

export function validateReviewForm(values = {}) {
  const errors = {};
  const customerName = String(values.customerName || '').trim();
  const rating = Number(values.rating);
  const reviewText = String(values.reviewText || '').trim();
  const customerEmail = String(values.customerEmail || '').trim();
  const city = String(values.city || '').trim();
  const country = String(values.country || '').trim();

  if (!customerName || customerName.length < REVIEW_NAME_MIN) {
    errors.customerName = `Please enter your full name (at least ${REVIEW_NAME_MIN} characters).`;
  } else if (customerName.length > REVIEW_NAME_MAX) {
    errors.customerName = `Full name must not exceed ${REVIEW_NAME_MAX} characters.`;
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = 'Please choose a star rating from 1 to 5 stars.';
  }

  const wordCount = countMeaningfulWords(reviewText);
  if (!reviewText) {
    errors.reviewText = 'Please share a brief review of your experience.';
  } else if (reviewText.length > REVIEW_MESSAGE_MAX) {
    errors.reviewText = `Review message must be ${REVIEW_MESSAGE_MAX} characters or fewer (${reviewText.length}/${REVIEW_MESSAGE_MAX}).`;
  } else if (wordCount < REVIEW_MIN_WORDS) {
    errors.reviewText = `Please write at least ${REVIEW_MIN_WORDS} meaningful words (${wordCount}/${REVIEW_MIN_WORDS}).`;
  }

  if (customerEmail && (!EMAIL_RE.test(customerEmail) || customerEmail.length > 160)) {
    errors.customerEmail = 'Please enter a valid email address or leave this optional field blank.';
  }

  if (city.length > REVIEW_CITY_MAX) {
    errors.city = `City must be ${REVIEW_CITY_MAX} characters or fewer.`;
  }

  if (country.length > REVIEW_COUNTRY_MAX) {
    errors.country = `Country must be ${REVIEW_COUNTRY_MAX} characters or fewer.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    wordCount,
    charCount: reviewText.length
  };
}

export function createReviewIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `rev-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
