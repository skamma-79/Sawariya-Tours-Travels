const crypto = require('node:crypto');

const REVIEW_NAME_MIN = 2;
const REVIEW_NAME_MAX = 80;
const REVIEW_MIN_WORDS = 5;
const REVIEW_MESSAGE_MAX = 500;
const REVIEW_CITY_MAX = 80;
const REVIEW_COUNTRY_MAX = 80;
const REVIEW_SERVICE_MAX = 100;

const EMAIL_RE = /^[^\s@<>()[\]\\,;:\"]+@[^\s@<>()[\]\\,;:\"]+\.[^\s@<>()[\]\\,;:\"]{2,}$/;
const URL_LIKE_RE = /(?:https?:\/\/|www\.|[a-z0-9-]+\.(?:com|net|org|ru|xyz|info|biz|top|click|site|online|shop)\b)/i;
const SCRIPT_OR_HTML_RE = /<[^>]*>|javascript:|on(?:error|load|click|mouseover)\s*=/i;

/**
 * Strip potentially unsafe HTML/script fragments and normalize whitespace cleanly.
 */
function sanitizePlainInput(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Count meaningful words consistently between frontend & backend.
 * Excludes multiple whitespace & standalone punctuation tokens.
 */
function countMeaningfulWords(value) {
  if (typeof value !== 'string') return 0;
  const cleaned = value.trim();
  if (!cleaned) return 0;
  return cleaned
    .split(/\s+/)
    .filter((token) => /[A-Za-z0-9\u00C0-\u024F\u0900-\u097F]/.test(token))
    .length;
}

function normalizeForHash(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildContentHash(customerName, reviewText) {
  const normalized = `${normalizeForHash(customerName)}|${normalizeForHash(reviewText)}`;
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

function hashClientIp(ip = '') {
  const salt = process.env.JWT_SECRET || 'sawariya-review-ip-salt';
  return crypto.createHash('sha256').update(`${salt}:${String(ip || 'unknown')}`).digest('hex').slice(0, 32);
}

function analyzeSpamRisk({ rawName = '', rawText = '', sanitizedName = '', sanitizedText = '', hasRecentDuplicate = false, recentSameIpCount = 0 } = {}) {
  const flags = [];
  let score = 0;

  if (SCRIPT_OR_HTML_RE.test(rawName) || SCRIPT_OR_HTML_RE.test(rawText)) {
    flags.push('html_or_script_stripped');
    score += 30;
  }

  if (URL_LIKE_RE.test(sanitizedText) || URL_LIKE_RE.test(sanitizedName)) {
    flags.push('contains_url');
    score += 35;
  }

  if (/(.)\1{5,}/u.test(sanitizedText)) {
    flags.push('repetitive_characters');
    score += 20;
  }

  const words = sanitizedText.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length >= 5) {
    const freq = new Map();
    for (const w of words) {
      freq.set(w, (freq.get(w) || 0) + 1);
    }
    const maxCount = Math.max(...freq.values());
    if (maxCount / words.length >= 0.55) {
      flags.push('repetitive_words');
      score += 25;
    }
  }

  if (hasRecentDuplicate) {
    flags.push('duplicate_content');
    score += 40;
  }

  if (recentSameIpCount >= 3) {
    flags.push('rapid_submissions');
    score += 25;
  }

  return {
    riskScore: Math.min(100, score),
    riskFlags: Array.from(new Set(flags))
  };
}

function validateAndSanitizeReviewPayload(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      valid: false,
      errors: [{ field: '_body', message: 'Request body must be a valid JSON object.' }],
      data: null
    };
  }

  // Honeypot trap for automated spam bots
  const honeypot = String(body.website || body.honeypot || '').trim();
  if (honeypot) {
    return {
      valid: false,
      honeypotTriggered: true,
      errors: [{ field: 'reviewText', message: 'Review submission could not be processed.' }],
      data: null
    };
  }

  const errors = [];
  const rawName = typeof body.customerName === 'string'
    ? body.customerName
    : typeof body.name === 'string'
      ? body.name
      : '';
  const rawMessage = typeof body.reviewText === 'string'
    ? body.reviewText
    : typeof body.message === 'string'
      ? body.message
      : '';

  const customerName = sanitizePlainInput(rawName, REVIEW_NAME_MAX + 20);
  const reviewText = sanitizePlainInput(rawMessage, REVIEW_MESSAGE_MAX + 50);

  if (!customerName || customerName.length < REVIEW_NAME_MIN) {
    errors.push({ field: 'customerName', message: `Full name is required (at least ${REVIEW_NAME_MIN} characters).` });
  } else if (customerName.length > REVIEW_NAME_MAX) {
    errors.push({ field: 'customerName', message: `Full name must not exceed ${REVIEW_NAME_MAX} characters.` });
  }

  const rawRating = body.rating;
  const parsedRating = typeof rawRating === 'number'
    ? rawRating
    : typeof rawRating === 'string' && rawRating.trim() !== ''
      ? Number(rawRating.trim())
      : NaN;

  if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
    errors.push({ field: 'rating', message: 'Please select a star rating from 1 to 5.' });
  }

  const wordCount = countMeaningfulWords(reviewText);
  if (!reviewText) {
    errors.push({ field: 'reviewText', message: 'Review message is required.' });
  } else if (reviewText.length > REVIEW_MESSAGE_MAX) {
    errors.push({ field: 'reviewText', message: `Review message must be at most ${REVIEW_MESSAGE_MAX} characters.` });
  } else if (wordCount < REVIEW_MIN_WORDS) {
    errors.push({ field: 'reviewText', message: `Please write at least ${REVIEW_MIN_WORDS} meaningful words (${wordCount}/${REVIEW_MIN_WORDS}).` });
  }

  const city = body.city !== undefined ? sanitizePlainInput(String(body.city || ''), REVIEW_CITY_MAX) : '';
  const country = body.country !== undefined ? sanitizePlainInput(String(body.country || ''), REVIEW_COUNTRY_MAX) : '';
  const legacyLocation = body.location !== undefined ? sanitizePlainInput(String(body.location || ''), 140) : '';
  const serviceType = sanitizePlainInput(
    String(body.serviceType || body.trip || ''),
    REVIEW_SERVICE_MAX
  ) || 'Private Chauffeur Tour';
  const highlight = body.highlight !== undefined ? sanitizePlainInput(String(body.highlight || ''), 120) : '';

  const rawEmail = body.customerEmail !== undefined
    ? body.customerEmail
    : body.email !== undefined
      ? body.email
      : '';
  let customerEmail = '';
  if (typeof rawEmail === 'string' && rawEmail.trim() !== '') {
    customerEmail = rawEmail.trim().toLowerCase();
    if (customerEmail.length > 160 || !EMAIL_RE.test(customerEmail) || /[\r\n]/.test(customerEmail)) {
      errors.push({ field: 'customerEmail', message: 'Please provide a valid email address.' });
    }
  } else if (rawEmail && typeof rawEmail !== 'string') {
    errors.push({ field: 'customerEmail', message: 'Email address must be text.' });
  }

  const bookingNumber = body.bookingNumber !== undefined
    ? sanitizePlainInput(String(body.bookingNumber || ''), 40).toUpperCase()
    : '';

  if (errors.length > 0) {
    return { valid: false, errors, data: null };
  }

  const combinedLocation = [city, country].filter(Boolean).join(', ') || legacyLocation || 'India';

  return {
    valid: true,
    errors: [],
    data: {
      rawName,
      rawMessage,
      customerName,
      rating: parsedRating,
      reviewText,
      wordCount,
      city,
      country,
      location: combinedLocation,
      serviceType,
      trip: serviceType,
      ...(highlight ? { highlight } : {}),
      ...(customerEmail ? { customerEmail } : {}),
      ...(bookingNumber ? { bookingNumber } : {})
    }
  };
}

module.exports = {
  REVIEW_NAME_MIN,
  REVIEW_NAME_MAX,
  REVIEW_MIN_WORDS,
  REVIEW_MESSAGE_MAX,
  sanitizePlainInput,
  countMeaningfulWords,
  buildContentHash,
  hashClientIp,
  analyzeSpamRisk,
  validateAndSanitizeReviewPayload
};
