const { Review, Booking, AdminNotification } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { sendReviewAcknowledgementEmail, isValidEmail } = require('../services/emailService');
const {
  IDEMPOTENCY_CONFLICT_WINDOW_MS,
  serializePublicReview,
  serializeAdminReview,
  getApprovedRatingSummary,
  computeAdminStatsFromList,
  extractIdempotencyKey,
  verifyCustomerBookingForReview,
  createReviewNotification,
  assessSubmissionRiskAndDuplicates,
  buildReviewLookupQuery,
  filterAdminReviewsList,
  validateAndSanitizeReviewPayload,
  buildContentHash,
  hashClientIp,
  toSlug
} = require('../services/reviewService');

const SAFE_ID_OR_SLUG_RE = /^[a-z0-9-]+$/i;

function validateLookupIdParam(rawId) {
  const clean = String(rawId || '').trim();
  if (!clean || clean.length > 128 || !SAFE_ID_OR_SLUG_RE.test(clean)) {
    throw AppError.badRequest('Invalid review identifier.', null, 'INVALID_ID');
  }
  return buildReviewLookupQuery(clean);
}

const listApprovedReviews = asyncHandler(async (_req, res) => {
  const docs = await Review.find({ approved: true }).sort({ sortOrder: 1, createdAt: -1 });
  const visible = (docs || [])
    .map((doc) => (typeof doc?.toJSON === 'function' ? doc.toJSON() : { ...doc }))
    .filter((doc) => {
      if (doc.deletedAt) return false;
      const status = doc.status || (doc.approved ? 'approved' : 'pending');
      return status === 'approved' && doc.approved === true;
    });

  const items = visible.map(serializePublicReview).filter(Boolean);
  const summary = await getApprovedRatingSummary(Review);

  return sendSuccess(res, {
    data: { items, summary },
    message: 'Approved reviews fetched',
    legacy: { items, summary }
  });
});

const listAllReviews = asyncHandler(async (req, res) => {
  const docs = await Review.find({}).sort({ createdAt: -1, sortOrder: 1 });
  const allList = (docs || []).map((doc) => (typeof doc?.toJSON === 'function' ? doc.toJSON() : { ...doc }));
  const stats = computeAdminStatsFromList(allList);

  // Support legacy ?approved=true|false as well as rich Phase 3 filters
  let statusFilter = req.query.status || 'all';
  if (statusFilter === 'all') {
    if (req.query.approved === 'true') statusFilter = 'approved';
    if (req.query.approved === 'false') statusFilter = 'pending';
  }

  const readState = req.query.readState || 'all';
  const search = req.query.search || '';
  const includeDeleted = req.query.includeDeleted === 'true';

  const filtered = filterAdminReviewsList(allList, {
    status: statusFilter,
    readState,
    search,
    includeDeleted
  });

  const pageRaw = Number(req.query.page);
  const limitRaw = Number(req.query.limit);
  const hasExplicitPagination = req.query.page !== undefined || req.query.limit !== undefined;
  const page = Number.isInteger(pageRaw) && pageRaw >= 1 ? pageRaw : 1;
  const limit = Number.isInteger(limitRaw) && limitRaw >= 1 && limitRaw <= 100
    ? limitRaw
    : (hasExplicitPagination ? 10 : Math.max(filtered.length, 25));

  const totalFiltered = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / limit));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * limit;
  const pagedItems = filtered.slice(startIndex, startIndex + limit);

  return sendSuccess(res, {
    data: {
      items: pagedItems,
      stats,
      summary: stats.summary,
      pagination: {
        page: safePage,
        limit,
        total: totalFiltered,
        totalPages
      }
    },
    message: 'Admin reviews fetched',
    legacy: { items: pagedItems }
  });
});

const getAdminReviewById = asyncHandler(async (req, res) => {
  const lookup = validateLookupIdParam(req.params.id);
  const existing = await Review.findOne(lookup);
  if (!existing) {
    throw AppError.notFound('Review not found.');
  }

  let updated = existing;
  if (!existing.deletedAt && !existing.isRead) {
    const now = new Date();
    updated = await Review.findOneAndUpdate(
      lookup,
      { $set: { isRead: true, readAt: existing.readAt || now } },
      { new: true }
    ) || { ...existing, isRead: true, readAt: now };

    await AdminNotification.updateMany?.(
      { reviewId: existing._id, isRead: false },
      { $set: { isRead: true, readAt: now } }
    ).catch?.(() => {});
  }

  return sendSuccess(res, {
    data: { review: serializeAdminReview(updated) },
    message: 'Review details fetched'
  });
});

const createReview = asyncHandler(async (req, res) => {
  const validation = validateAndSanitizeReviewPayload(req.body);
  if (!validation.valid) {
    throw AppError.validation(
      validation.errors,
      validation.errors[0]?.message || 'Please check your review submission details.'
    );
  }

  const {
    rawName,
    rawMessage,
    customerName,
    rating,
    reviewText,
    city,
    country,
    location,
    serviceType,
    trip,
    highlight,
    customerEmail,
    bookingNumber
  } = validation.data;

  const idempotencyKey = extractIdempotencyKey(req);
  if (idempotencyKey) {
    const existingByIdem = await Review.findOne({ idempotencyKey });
    if (existingByIdem && !existingByIdem.deletedAt) {
      const ageMs = existingByIdem.createdAt
        ? Date.now() - new Date(existingByIdem.createdAt).getTime()
        : 0;
      if (ageMs <= IDEMPOTENCY_CONFLICT_WINDOW_MS) {
        return sendSuccess(res, {
          statusCode: 200,
          data: { review: { ...serializePublicReview(existingByIdem), ...(existingByIdem._id ? { _id: String(existingByIdem._id) } : {}) }, deduplicated: true },
          message: 'Your review was already received and awaits moderation.',
          legacy: { review: { ...serializePublicReview(existingByIdem), ...(existingByIdem._id ? { _id: String(existingByIdem._id) } : {}) }, deduplicated: true }
        });
      }
    }
  }

  const contentHash = buildContentHash(customerName, reviewText);
  const ipHash = hashClientIp(req.ip || req.headers['x-forwarded-for'] || '');

  const riskResult = await assessSubmissionRiskAndDuplicates({
    ReviewModel: Review,
    rawName,
    rawMessage,
    customerName,
    reviewText,
    contentHash,
    ipHash
  });

  // Block rapid identical double-submit from same identity/IP inside short burst window cleanly
  if (riskResult.hasRecentDuplicate) {
    const existingDocs = await Review.find({ contentHash });
    const exactRecent = (existingDocs || []).find((doc) => {
      if (!doc || doc.deletedAt) return false;
      const ageMs = doc.createdAt ? Date.now() - new Date(doc.createdAt).getTime() : 0;
      const sameUserOrIp = (req.user?.id && String(doc.customerId) === String(req.user.id)) ||
        (doc.ipHash && doc.ipHash === ipHash);
      return sameUserOrIp && ageMs <= 10 * 60 * 1000;
    });

    if (exactRecent) {
      return sendSuccess(res, {
        statusCode: 200,
        data: { review: { ...serializePublicReview(exactRecent), ...(exactRecent._id ? { _id: String(exactRecent._id) } : {}) }, deduplicated: true },
        message: 'Duplicate review submission prevented. Your review is awaiting moderation.',
        legacy: { review: { ...serializePublicReview(exactRecent), ...(exactRecent._id ? { _id: String(exactRecent._id) } : {}) }, deduplicated: true }
      });
    }
  }

  const verificationResult = await verifyCustomerBookingForReview({
    BookingModel: Booking,
    ReviewModel: Review,
    user: req.user || null,
    customerEmail,
    bookingNumber
  });

  const combinedFlags = Array.from(new Set([...(riskResult.riskFlags || []), ...(verificationResult.flags || [])]));
  const slug = `review-${toSlug(customerName).slice(0, 24) || 'guest'}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  // ALWAYS enforce status: 'pending', approved: false, isRead: false regardless of client payload
  const created = await Review.create({
    slug,
    ...(req.user?.id ? { customerId: req.user.id } : {}),
    customerName,
    ...(customerEmail ? { customerEmail } : {}),
    city,
    country,
    location,
    serviceType,
    trip,
    ...(highlight ? { highlight } : {}),
    rating,
    reviewText,
    status: 'pending',
    approved: false,
    isRead: false,
    readAt: null,
    deletedAt: null,
    verified: verificationResult.verified,
    verification: verificationResult.verification,
    riskScore: riskResult.riskScore,
    riskFlags: combinedFlags,
    ...(idempotencyKey ? { idempotencyKey } : {}),
    contentHash,
    ipHash,
    sortOrder: 999
  });

  // Create deduplicated admin notification non-blockingly
  await createReviewNotification({ AdminNotificationModel: AdminNotification, review: created }).catch(() => null);

  // Send submission acknowledgment email when customer provided a valid email
  if (customerEmail && isValidEmail(customerEmail)) {
    sendReviewAcknowledgementEmail(created).catch(() => null);
  }

  return sendSuccess(res, {
    statusCode: 201,
    data: {
      review: {
        ...serializePublicReview(created),
        ...(created._id ? { _id: String(created._id) } : {}),
        status: 'pending',
        approved: false
      }
    },
    message: 'Thank you! Your review has been submitted and is pending admin moderation.',
    legacy: {
      review: {
        ...serializePublicReview(created),
        ...(created._id ? { _id: String(created._id) } : {}),
        status: 'pending',
        approved: false
      }
    }
  });
});

const markReviewReadState = asyncHandler(async (req, res) => {
  const lookup = validateLookupIdParam(req.params.id);
  const targetIsRead = req.body?.isRead !== undefined ? Boolean(req.body.isRead) : true;
  const existing = await Review.findOne(lookup);
  if (!existing || existing.deletedAt) {
    throw AppError.notFound('Review not found.');
  }

  const now = new Date();
  const review = await Review.findOneAndUpdate(
    lookup,
    { $set: { isRead: targetIsRead, readAt: targetIsRead ? (existing.readAt || now) : null } },
    { new: true }
  );

  if (targetIsRead && existing._id) {
    await AdminNotification.updateMany?.(
      { reviewId: existing._id, isRead: false },
      { $set: { isRead: true, readAt: now } }
    ).catch?.(() => {});
  }

  return sendSuccess(res, {
    data: { review: serializeAdminReview(review) },
    message: targetIsRead ? 'Review marked as seen' : 'Review marked as unread'
  });
});

const approveReview = asyncHandler(async (req, res) => {
  const lookup = validateLookupIdParam(req.params.id);
  const existing = await Review.findOne(lookup);
  if (!existing || existing.deletedAt) {
    throw AppError.notFound('Review not found.');
  }

  let nextStatus = existing.status || (existing.approved ? 'approved' : 'pending');
  if (req.body?.status && ['pending', 'approved', 'hidden'].includes(req.body.status)) {
    nextStatus = req.body.status;
  } else if (req.body?.approved !== undefined) {
    nextStatus = Boolean(req.body.approved) ? 'approved' : 'hidden';
  } else {
    nextStatus = 'approved';
  }

  const now = new Date();
  const moderator = String(req.user?.email || req.user?.id || 'admin');
  const nextApproved = nextStatus === 'approved';

  const review = await Review.findOneAndUpdate(
    lookup,
    {
      $set: {
        status: nextStatus,
        approved: nextApproved,
        isRead: true,
        readAt: existing.readAt || now,
        moderatedAt: now,
        moderatedBy: moderator
      }
    },
    { new: true, runValidators: true }
  );

  if (existing._id) {
    await AdminNotification.updateMany?.(
      { reviewId: existing._id, isRead: false },
      { $set: { isRead: true, readAt: now } }
    ).catch?.(() => {});
  }

  const summary = await getApprovedRatingSummary(Review);

  return sendSuccess(res, {
    data: { review: serializeAdminReview(review), summary },
    message: nextApproved ? 'Review approved and published' : `Review marked as ${nextStatus}`,
    legacy: { review: serializeAdminReview(review) }
  });
});

const deleteReview = asyncHandler(async (req, res) => {
  const lookup = validateLookupIdParam(req.params.id);
  const existing = await Review.findOne(lookup);
  if (!existing || existing.deletedAt) {
    throw AppError.notFound('Review not found.');
  }

  const now = new Date();
  const deletedBy = String(req.user?.email || req.user?.id || 'admin');

  // Preserve status & approved fields internally while soft-deleting via deletedAt so Undo restores original state cleanly
  const review = await Review.findOneAndUpdate(
    lookup,
    { $set: { deletedAt: now, deletedBy } },
    { new: true }
  );

  if (existing._id) {
    await AdminNotification.updateMany?.(
      { reviewId: existing._id, isRead: false },
      { $set: { isRead: true, readAt: now } }
    ).catch?.(() => {});
  }

  const summary = await getApprovedRatingSummary(Review);

  return sendSuccess(res, {
    data: {
      id: String(review._id),
      slug: review.slug,
      deletedAt: now,
      review: serializeAdminReview(review),
      summary
    },
    message: 'Review deleted successfully.'
  });
});

const restoreReview = asyncHandler(async (req, res) => {
  const lookup = validateLookupIdParam(req.params.id);
  const existing = await Review.findOne(lookup);
  if (!existing) {
    throw AppError.notFound('Review was permanently deleted or does not exist.');
  }
  if (!existing.deletedAt) {
    return sendSuccess(res, {
      data: { review: serializeAdminReview(existing) },
      message: 'Review is already active.'
    });
  }

  const review = await Review.findOneAndUpdate(
    lookup,
    { $set: { deletedAt: null, deletedBy: null, restoredAt: new Date() } },
    { new: true }
  );

  const summary = await getApprovedRatingSummary(Review);

  return sendSuccess(res, {
    data: { review: serializeAdminReview(review), summary },
    message: 'Review restored successfully.'
  });
});

const permanentDeleteReview = asyncHandler(async (req, res) => {
  const lookup = validateLookupIdParam(req.params.id);
  const deleted = await Review.findOneAndDelete(lookup);
  if (!deleted) {
    throw AppError.notFound('Review not found.');
  }

  if (deleted._id) {
    await AdminNotification.deleteMany?.({ reviewId: deleted._id }).catch?.(() => {});
  }

  const summary = await getApprovedRatingSummary(Review);

  return sendSuccess(res, {
    data: { id: String(deleted._id), slug: deleted.slug, permanentlyDeleted: true, summary },
    message: 'Review permanently deleted.'
  });
});

module.exports = {
  listApprovedReviews,
  listAllReviews,
  getAdminReviewById,
  createReview,
  markReviewReadState,
  approveReview,
  deleteReview,
  restoreReview,
  permanentDeleteReview
};
