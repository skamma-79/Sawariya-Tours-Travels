const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler');

function requireAuth(roles = []) {
  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  return (req, _res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
    if (!token) {
      return next(AppError.unauthorized('Authentication required.'));
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return next(new AppError(500, 'Authentication service is not configured.', { code: 'AUTH_CONFIG_ERROR' }));
    }

    try {
      const payload = jwt.verify(token, secret);
      if (allowedRoles.length && !allowedRoles.includes(payload.role)) {
        return next(AppError.forbidden('You do not have permission to perform this action.'));
      }
      req.user = payload;
      return next();
    } catch {
      return next(AppError.unauthorized('Invalid or expired authentication token.', 'INVALID_TOKEN'));
    }
  };
}

function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return next();
  try {
    req.user = jwt.verify(token, secret);
  } catch {
    // Optional auth ignores expired/bad tokens so public endpoints still succeed
  }
  return next();
}

const protect = requireAuth([]);
const requireRole = (...roles) => requireAuth(roles.flat());

module.exports = { requireAuth, protect, requireRole, optionalAuth };
