const { AppError } = require('./errorHandler');

const EMAIL_RE = /^[^\s@<>()[\]\\,;:\"]+@[^\s@<>()[\]\\,;:\"]+\.[^\s@<>()[\]\\,;:\"]{2,}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PHONE_CHARS_RE = /^[+\d()\s-]+$/;

function isValidStrictPhone(rawValue) {
  if (typeof rawValue !== 'string') return false;
  const clean = rawValue.trim();
  if (!clean || /[A-Za-z]/.test(clean) || !PHONE_CHARS_RE.test(clean)) return false;
  const digits = clean.replace(/\D/g, '');
  if (clean.startsWith('+') && !digits.startsWith('91')) {
    return digits.length >= 7 && digits.length <= 15 && !/^0+$/.test(digits);
  }
  const localDigits = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  return localDigits.length === 10 && !/^0{10}$/.test(localDigits);
}

function isEmpty(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function checkType(value, rule) {
  switch (rule.type) {
    case 'string':
      return typeof value === 'string';
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'integer':
      return typeof value === 'number' && Number.isInteger(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'array':
      return Array.isArray(value);
    case 'object':
      return typeof value === 'object' && value !== null && !Array.isArray(value);
    case 'email':
      return typeof value === 'string' && EMAIL_RE.test(value.trim());
    case 'phone':
      return isValidStrictPhone(value);
    case 'slug':
      return typeof value === 'string' && SLUG_RE.test(value.trim());
    default:
      return true;
  }
}

function coerceValue(value, rule) {
  if (value === undefined || value === null) return value;

  if (typeof value === 'string' && rule.trim !== false && ['string', 'email', 'phone', 'slug'].includes(rule.type)) {
    value = value.trim();
  }

  if (rule.coerce && (rule.type === 'number' || rule.type === 'integer') && typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }

  if (rule.coerce && rule.type === 'boolean' && typeof value === 'string') {
    if (value === 'true' || value === '1') return true;
    if (value === 'false' || value === '0') return false;
  }

  return value;
}

/**
 * Validate and sanitize an input object against a field-rule schema.
 *
 * Supported rule properties:
 * - type: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object' | 'email' | 'phone' | 'slug'
 * - required: boolean
 * - default: fallback value when omitted/empty
 * - coerce: boolean (coerce numeric/boolean strings)
 * - trim: boolean (default true on strings)
 * - min / max: numeric bounds or string/array length bounds
 * - enum: array of allowed values
 * - custom: (val, sanitized) => string | true
 */
function validateFields(input, schema = {}, { allowUnknown = false } = {}) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return {
      valid: false,
      errors: [{ field: '_body', message: 'Input must be a JSON object.' }],
      data: {}
    };
  }

  const errors = [];
  const data = allowUnknown ? { ...input } : {};

  for (const [field, rule] of Object.entries(schema)) {
    let value = Object.prototype.hasOwnProperty.call(input, field) ? input[field] : undefined;

    if (isEmpty(value)) {
      if (rule.required) {
        errors.push({ field, message: `${field} is required.` });
        continue;
      }
      if (rule.default !== undefined) {
        data[field] = typeof rule.default === 'function' ? rule.default() : rule.default;
      }
      continue;
    }

    value = coerceValue(value, rule);

    if (rule.type && !checkType(value, rule)) {
      errors.push({ field, message: `${field} must be a valid ${rule.type}.` });
      continue;
    }

    if ((rule.type === 'number' || rule.type === 'integer') && typeof value === 'number') {
      if (rule.min !== undefined && value < rule.min) {
        errors.push({ field, message: `${field} must be at least ${rule.min}.` });
        continue;
      }
      if (rule.max !== undefined && value > rule.max) {
        errors.push({ field, message: `${field} must be at most ${rule.max}.` });
        continue;
      }
    }

    if ((rule.type === 'string' || rule.type === 'email' || rule.type === 'phone' || rule.type === 'slug') && typeof value === 'string') {
      if (rule.min !== undefined && value.length < rule.min) {
        errors.push({ field, message: `${field} must be at least ${rule.min} characters.` });
        continue;
      }
      if (rule.max !== undefined && value.length > rule.max) {
        errors.push({ field, message: `${field} must be at most ${rule.max} characters.` });
        continue;
      }
    }

    if (rule.type === 'array' && Array.isArray(value)) {
      if (rule.min !== undefined && value.length < rule.min) {
        errors.push({ field, message: `${field} must contain at least ${rule.min} item(s).` });
        continue;
      }
      if (rule.max !== undefined && value.length > rule.max) {
        errors.push({ field, message: `${field} must contain at most ${rule.max} item(s).` });
        continue;
      }
    }

    if (Array.isArray(rule.enum) && !rule.enum.includes(value)) {
      errors.push({ field, message: `${field} must be one of: ${rule.enum.join(', ')}.` });
      continue;
    }

    if (typeof rule.custom === 'function') {
      const customResult = rule.custom(value, data);
      if (customResult !== true && typeof customResult === 'string') {
        errors.push({ field, message: customResult });
        continue;
      }
    }

    data[field] = value;
  }

  return {
    valid: errors.length === 0,
    errors,
    data
  };
}

function createValidator(sourceKey, schema, options) {
  return (req, _res, next) => {
    const result = validateFields(req[sourceKey] || {}, schema, options);
    if (!result.valid) {
      return next(AppError.validation(result.errors));
    }
    req[sourceKey] = result.data;
    return next();
  };
}

const validateBody = (schema, options) => createValidator('body', schema, options);
const validateQuery = (schema, options) => createValidator('query', schema, options);
const validateParams = (schema, options) => createValidator('params', schema, options);

module.exports = {
  validateFields,
  validateBody,
  validateQuery,
  validateParams
};
