const mongoose = require('mongoose');
const { Review } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { toSlug } = require('../utils/slugify');

function buildReviewLookup(idOrSlug) {
  const clean = String(idOrSlug || '').trim();
  if (mongoose.Types.ObjectId.isValid(clean)) {
    return { $or: [{ _id: clean }, { slug: clean.toLowerCase() }] };
  }
  return { slug: clean.toLowerCase() };
}

const listApprovedReviews = asyncHandler(async (_req, res) => {
  const items = await Review.find({ approved: true }).sort({ sortOrder: 1, createdAt: -1 });
  return sendSuccess(res, {
    data: { items },
    message: 'Approved reviews fetched',
    legacy: { items }
  });
});

const listAllReviews = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.approved === 'true') filter.approved = true;
  if (req.query.approved === 'false') filter.approved = false;
  const items = await Review.find(filter).sort({ createdAt: -1, sortOrder: 1 });
  return sendSuccess(res, {
    data: { items },
    message: 'All reviews fetched',
    legacy: { items }
  });
});

const createReview = asyncHandler(async (req, res) => {
  const customerName = String(req.body.customerName || req.user?.name || '').trim();
  if (!customerName || customerName.length < 2) {
    throw AppError.badRequest('customerName is required.');
  }

  const slug = `review-${toSlug(customerName).slice(0, 24)}-${Date.now()}`;

  // Force approved: false on submission until admin reviews & approves
  const review = await Review.create({
    slug,
    ...(req.user?.id ? { customerId: req.user.id } : {}),
    customerName,
    location: String(req.body.location || 'India').trim(),
    trip: String(req.body.trip || 'Private Chauffeur Tour').trim(),
    highlight: req.body.highlight ? String(req.body.highlight).trim() : undefined,
    rating: Number(req.body.rating),
    reviewText: String(req.body.reviewText || '').trim(),
    verified: Boolean(req.user?.id),
    approved: false,
    sortOrder: 999
  });

  return sendSuccess(res, {
    statusCode: 201,
    data: { review },
    message: 'Review submitted for approval',
    legacy: { review }
  });
});

const approveReview = asyncHandler(async (req, res) => {
  const lookup = buildReviewLookup(req.params.id);
  const approved = req.body?.approved !== undefined ? Boolean(req.body.approved) : true;
  const verified = req.body?.verified !== undefined ? Boolean(req.body.verified) : true;
  const review = await Review.findOneAndUpdate(
    lookup,
    { $set: { approved, verified } },
    { new: true, runValidators: true }
  );
  if (!review) {
    throw AppError.notFound('Review not found.');
  }
  return sendSuccess(res, {
    data: { review },
    message: approved ? 'Review approved' : 'Review updated',
    legacy: { review }
  });
});

const deleteReview = asyncHandler(async (req, res) => {
  const lookup = buildReviewLookup(req.params.id);
  const review = await Review.findOneAndDelete(lookup);
  if (!review) {
    throw AppError.notFound('Review not found.');
  }
  return sendSuccess(res, {
    data: { id: review._id, slug: review.slug },
    message: 'Review deleted'
  });
});

module.exports = {
  listApprovedReviews,
  listAllReviews,
  createReview,
  approveReview,
  deleteReview
};
