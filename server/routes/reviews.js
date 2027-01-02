const express = require('express');
const rateLimit = require('express-rate-limit');
const { listApprovedReviews, createReview } = require('../controllers/reviewController');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

function createReviewRateLimiter(options = {}) {
  const windowMs = Number(options.windowMs) || Number(process.env.REVIEW_RATE_LIMIT_WINDOW_MS) || (15 * 60 * 1000);
  const max = Number(options.max) || Number(process.env.REVIEW_RATE_LIMIT_MAX) || 5;

  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.app?.locals?.enableReviewRateLimit === false,
    keyGenerator: (req) => {
      const ipPart = req.ip || 'anon-ip';
      const identityPart = req.user?.id
        ? `user:${req.user.id}`
        : String(req.body?.customerEmail || req.body?.email || '').trim().toLowerCase().slice(0, 80) || 'guest';
      return `rev:${ipPart}:${identityPart}`;
    },
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        data: null,
        message: 'Too many review submissions from this session. Please wait a few minutes and try again.',
        error: 'Too many review submissions from this session. Please wait a few minutes and try again.',
        code: 'RATE_LIMIT_EXCEEDED'
      });
    }
  });
}

const defaultReviewLimiter = createReviewRateLimiter();

router.get('/', listApprovedReviews);
router.post(
  '/',
  optionalAuth,
  (req, res, next) => {
    const customLimiter = req.app?.locals?.customReviewRateLimiter || defaultReviewLimiter;
    return customLimiter(req, res, next);
  },
  createReview
);

module.exports = router;
module.exports.createReviewRateLimiter = createReviewRateLimiter;
