const { maskMongoUri } = require('../config/db');

class AppError extends Error {
  constructor(statusCode, message, { code = 'APP_ERROR', details = null } = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.status = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }

  static badRequest(message, details = null, code = 'BAD_REQUEST') {
    return new AppError(400, message, { code, details });
  }

  static validation(details, message = 'Request validation failed.') {
    return new AppError(400, message, { code: 'VALIDATION_ERROR', details });
  }

  static unauthorized(message = 'Authentication required.', code = 'UNAUTHORIZED') {
    return new AppError(401, message, { code });
  }

  static forbidden(message = 'Forbidden.', code = 'FORBIDDEN') {
    return new AppError(403, message, { code });
  }

  static notFound(message = 'Resource not found.', code = 'NOT_FOUND') {
    return new AppError(404, message, { code });
  }

  static conflict(message = 'Resource already exists.', code = 'CONFLICT') {
    return new AppError(409, message, { code });
  }
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function notFoundHandler(req, _res, next) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
}

function normalizeError(err) {
  if (!err) {
    return new AppError(500, 'Internal server error.', { code: 'INTERNAL_ERROR' });
  }

  if (err instanceof AppError) {
    return err;
  }

  if (err.type === 'entity.parse.failed') {
    return AppError.badRequest('Malformed JSON request body.', null, 'INVALID_JSON');
  }

  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message
    }));
    return AppError.validation(details, 'Database validation failed.');
  }

  if (err.name === 'CastError') {
    return AppError.badRequest(`Invalid value for field "${err.path}".`, [{ field: err.path, message: 'Invalid format' }], 'CAST_ERROR');
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const details = fields.map((field) => ({ field, message: `${field} must be unique` }));
    return new AppError(409, 'A record with this unique identifier already exists.', {
      code: 'DUPLICATE_RECORD',
      details: details.length ? details : null
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return AppError.unauthorized('Invalid or expired authentication token.', 'INVALID_TOKEN');
  }

  const statusCode = Number(err.statusCode || err.status) || 500;
  const isServerError = statusCode >= 500;
  const message = isServerError
    ? 'Internal server error.'
    : maskMongoUri(err.message || 'Request failed.');

  return new AppError(statusCode, message, {
    code: isServerError ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'
  });
}

function errorHandler(err, _req, res, _next) {
  const normalized = normalizeError(err);

  if (normalized.statusCode >= 500) {
    console.error('[API Error]', maskMongoUri(err?.stack || err?.message || String(err)));
  }

  const body = {
    success: false,
    data: null,
    message: normalized.message,
    error: normalized.message,
    code: normalized.code
  };

  if (Array.isArray(normalized.details) && normalized.details.length > 0) {
    body.details = normalized.details;
  }

  res.status(normalized.statusCode).json(body);
}

module.exports = {
  AppError,
  asyncHandler,
  notFoundHandler,
  normalizeError,
  errorHandler
};
