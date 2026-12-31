const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HAS_LETTERS_RE = /[A-Za-z]/;
const ALLOWED_PHONE_CHARS_RE = /^[+\d()\s-]+$/;

export function extractTenDigitPhone(rawValue = '') {
  const clean = String(rawValue || '').trim();
  const digits = clean.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

export function validatePhoneField(rawValue = '', { allowInternational = false, countryCode = '+91' } = {}) {
  const clean = String(rawValue || '').trim();
  if (!clean) {
    return 'Phone / WhatsApp number is required.';
  }
  if (HAS_LETTERS_RE.test(clean) || !ALLOWED_PHONE_CHARS_RE.test(clean)) {
    return 'Phone number must contain digits only — no letters (A–Z) or invalid characters.';
  }
  const allDigits = clean.replace(/\D/g, '');
  const isNonIndiaIntl =
    (allowInternational && countryCode && countryCode !== '+91') ||
    (allowInternational && clean.startsWith('+') && !allDigits.startsWith('91'));
  if (isNonIndiaIntl) {
    if (allDigits.length < 6 || allDigits.length > 15) {
      return `Please enter a valid international number (6–15 digits; currently ${allDigits.length}).`;
    }
    if (/^0+$/.test(allDigits)) {
      return 'Please enter a valid international phone number.';
    }
    return '';
  }
  const tenDigits = extractTenDigitPhone(clean);
  if (tenDigits.length !== 10) {
    return `Phone number must be exactly 10 digits (currently ${tenDigits.length} digits).`;
  }
  if (/^0{10}$/.test(tenDigits)) {
    return 'Please enter a valid 10-digit mobile number.';
  }
  return '';
}

export function validateNameField(rawValue = '') {
  const clean = String(rawValue || '').trim();
  if (!clean) {
    return 'Full name is required.';
  }
  if (clean.length < 2) {
    return 'Full name must be at least 2 characters.';
  }
  if (!HAS_LETTERS_RE.test(clean)) {
    return 'Please enter a valid name containing letters (not numbers only).';
  }
  return '';
}

export function validateEmailField(rawValue = '', { required = false } = {}) {
  const clean = String(rawValue || '').trim();
  if (!clean) {
    return required ? 'Email ID is required.' : '';
  }
  if (!EMAIL_RE.test(clean)) {
    return 'Please enter a valid email address (e.g. name@example.com).';
  }
  return '';
}

export function validateRequiredText(rawValue = '', label = 'This field', { min = 2 } = {}) {
  const clean = String(rawValue || '').trim();
  if (!clean) {
    return `${label} is required.`;
  }
  if (clean.length < min) {
    return `${label} must be at least ${min} characters.`;
  }
  return '';
}

export function validatePositiveNumber(rawValue, label = 'Value', { min = 1, max = 10000 } = {}) {
  const num = Number(rawValue);
  if (rawValue === '' || rawValue === null || rawValue === undefined || !Number.isFinite(num)) {
    return `${label} must be a valid number.`;
  }
  if (num < min || num > max) {
    return `${label} must be between ${min} and ${max}.`;
  }
  return '';
}

/**
 * Runs field rules and returns `{ valid, errors, summary }` cleanly.
 * Each rule entry: `[fieldKey, errorMessage]` (empty string means valid).
 */
export function collectValidationErrors(checks = []) {
  const errors = {};
  for (const [field, errMsg] of checks) {
    if (errMsg && !errors[field]) {
      errors[field] = errMsg;
    }
  }
  const errorKeys = Object.keys(errors);
  return {
    valid: errorKeys.length === 0,
    errors,
    summary: errorKeys.length
      ? `Please complete / fix ${errorKeys.length} highlighted ${errorKeys.length === 1 ? 'field' : 'fields'} before submitting.`
      : ''
  };
}

export function validateReturnAfterPickup(pickupDate = '', returnDate = '') {
  if (!returnDate) {
    return 'Return date is required for a round trip.';
  }
  if (pickupDate && returnDate < pickupDate) {
    return 'Return date cannot be earlier than the pickup date.';
  }
  return '';
}
