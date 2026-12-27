const express = require('express');
const { listApprovedReviews, createReview } = require('../controllers/reviewController');
const { optionalAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const createReviewSchema = {
  customerName: { type: 'string', min: 2, max: 120 },
  location: { type: 'string', max: 120 },
  trip: { type: 'string', max: 160 },
  highlight: { type: 'string', max: 120 },
  rating: { type: 'integer', required: true, coerce: true, min: 1, max: 5 },
  reviewText: { type: 'string', required: true, min: 5, max: 1200 }
};

router.get('/', listApprovedReviews);
router.post('/', optionalAuth, validateBody(createReviewSchema), createReview);

module.exports = router;
