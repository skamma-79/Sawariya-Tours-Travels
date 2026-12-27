const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');

function signUserToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(500, 'Authentication service is not configured.', { code: 'AUTH_CONFIG_ERROR' });
  }
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign(
    {
      id: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role
    },
    secret,
    { expiresIn }
  );
}

function sanitizeUser(user) {
  if (!user) return null;
  const plain = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
  delete plain.passwordHash;
  delete plain.__v;
  return plain;
}

const register = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    throw AppError.conflict('An account with this email already exists.', 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(String(req.body.password), 12);

  // Security rule: public registration MUST ALWAYS assign role: 'customer', ignoring any client role field
  const created = await User.create({
    name: String(req.body.name || '').trim(),
    email,
    phone: req.body.phone ? String(req.body.phone).trim() : undefined,
    passwordHash,
    role: 'customer'
  });

  const user = sanitizeUser(created);
  const token = signUserToken(created);

  return sendSuccess(res, {
    statusCode: 201,
    data: { token, user },
    message: 'Account registered successfully',
    legacy: { token, user }
  });
});

const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const userDoc = await User.findOne({ email });
  if (!userDoc || !userDoc.passwordHash) {
    throw AppError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const matched = await bcrypt.compare(password, userDoc.passwordHash);
  if (!matched) {
    throw AppError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const user = sanitizeUser(userDoc);
  const token = signUserToken(userDoc);

  return sendSuccess(res, {
    data: { token, user },
    message: 'Signed in successfully',
    legacy: { token, user }
  });
});

const getMe = asyncHandler(async (req, res) => {
  const userDoc = await User.findById(req.user.id);
  if (!userDoc) {
    throw AppError.unauthorized('Account not found or no longer active.', 'USER_NOT_FOUND');
  }
  const user = sanitizeUser(userDoc);
  return sendSuccess(res, {
    data: { user },
    message: 'Profile fetched',
    legacy: { user }
  });
});

module.exports = {
  register,
  login,
  getMe
};
