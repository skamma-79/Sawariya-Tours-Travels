const crypto = require('node:crypto');
const mongoose = require('mongoose');
const {
  buildContentHash,
  hashClientIp,
  analyzeSpamRisk,
  validateAndSanitizeReviewPayload
} = require('../utils/reviewValidation');
const { toSlug } = require('../utils/slugify');

const VERIFIABLE_BOOKING_STATUSES = new Set([
  'Confirmed',
  'Driver Assigned',
  'In Progress',
  'Completed'
]);

const IDEMPOTENCY_CONFLICT_WINDOW_MS = 24 * 60 * 60 * 1000;
const DUPLICATE_CONTENT_WINDOW_MS = 24 * 60 * 60 * 1000;

function toPlainReview(doc) {
  if (!doc) return null;
  if (typeof doc.toJSON === 'function') return doc.toJSON();
  return { ...doc };
}

function isBookingVerifiedReview(doc) {
  if (!doc) return false;
  return Boolean(
    doc.verified === true &&
    doc.verification?.status === 'booking_verified' &&
    doc.verification?.bookingId
  );
}

function serializePublicReview(doc) {
  const plain = toPlainReview(doc);
  if (!plain) return null;
  const bookingVerified = isBookingVerifiedReview(plain);

  return {
    id: plain.slug || String(plain._id),
    slug: plain.slug,
    customerName: plain.customerName,
    name: plain.customerName,
    city: plain.city || '',
    country: plain.country || '',
    location: plain.location || [plain.city, plain.country].filter(Boolean).join(', ') || 'India',
    serviceType: plain.serviceType || plain.trip || 'Private Chauffeur Tour',
    trip: plain.trip || plain.serviceType || 'Private Chauffeur Tour',
    highlight: plain.highlight || undefined,
    avatar: plain.avatar || undefined,
    rating: Number(plain.rating) || 5,
    reviewText: plain.reviewText,
    message: plain.reviewText,
    verified: bookingVerified,
    verificationLabel: bookingVerified ? 'Verified Traveller' : null,
    sortOrder: plain.sortOrder ?? 0,
    createdAt: plain.createdAt || null
  };
}

function serializeAdminReview(doc) {
  const plain = toPlainReview(doc);
  if (!plain) return null;
  const status = plain.status || (plain.approved ? 'approved' : 'pending');
  const bookingVerified = isBookingVerifiedReview(plain);
  const verificationSource = bookingVerified
    ? 'booking_verified'
    : plain.verification?.status === 'legacy_seed' || String(plain.slug || '').startsWith('guest-')
      ? 'legacy_seed'
      : 'customer_submitted';

  return {
    _id: String(plain._id),
    id: plain.slug || String(plain._id),
    slug: plain.slug,
    customerName: plain.customerName,
    name: plain.customerName,
    customerEmail: plain.customerEmail || '',
    city: plain.city || '',
    country: plain.country || '',
    location: plain.location || [plain.city, plain.country].filter(Boolean).join(', ') || 'India',
    serviceType: plain.serviceType || plain.trip || 'Private Chauffeur Tour',
    trip: plain.trip || plain.serviceType || 'Private Chauffeur Tour',
    highlight: plain.highlight || '',
    avatar: plain.avatar || '',
    rating: Number(plain.rating) || 5,
    reviewText: plain.reviewText,
    message: plain.reviewText,
    status,
    approved: status === 'approved',
    isRead: plain.isRead !== undefined ? Boolean(plain.isRead) : status === 'approved',
    readAt: plain.readAt || null,
    moderatedAt: plain.moderatedAt || null,
    moderatedBy: plain.moderatedBy || null,
    deletedAt: plain.deletedAt || null,
    deletedBy: plain.deletedBy || null,
    restoredAt: plain.restoredAt || null,
    verified: bookingVerified,
    verificationSource,
    verification: {
      status: bookingVerified ? 'booking_verified' : verificationSource,
      bookingNumber: plain.verification?.bookingNumber || null,
      bookingStatus: plain.verification?.bookingStatus || null,
      verifiedAt: plain.verification?.verifiedAt || null
    },
    riskScore: Number(plain.riskScore) || 0,
    riskFlags: Array.isArray(plain.riskFlags) ? plain.riskFlags : [],
    sortOrder: plain.sortOrder ?? 0,
    createdAt: plain.createdAt || null,
    updatedAt: plain.updatedAt || null
  };
}

function calculateRatingSummary(reviews = []) {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  let totalApproved = 0;

  for (const item of reviews) {
    if (!item || item.deletedAt) continue;
    const status = item.status || (item.approved ? 'approved' : 'pending');
    if (status !== 'approved' || item.approved === false) continue;

    const r = Number(item.rating);
    if (!Number.isInteger(r) || r < 1 || r > 5) continue;
    counts[r] += 1;
    sum += r;
    totalApproved += 1;
  }

  const averageRating = totalApproved > 0
    ? Number((sum / totalApproved).toFixed(1))
    : null;

  const breakdown = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: counts[stars],
    percentage: totalApproved > 0
      ? Number(((counts[stars] / totalApproved) * 100).toFixed(1))
      : 0
  }));

  return {
    totalApproved,
    averageRating,
    distribution: counts,
    breakdown
  };
}

function buildRatingSummaryFromGroupedRows(rows = []) {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  let totalApproved = 0;

  for (const row of rows) {
    const stars = Number(row._id);
    const count = Number(row.count) || 0;
    if (Number.isInteger(stars) && stars >= 1 && stars <= 5 && count > 0) {
      counts[stars] += count;
      sum += stars * count;
      totalApproved += count;
    }
  }

  const averageRating = totalApproved > 0
    ? Number((sum / totalApproved).toFixed(1))
    : null;

  const breakdown = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: counts[stars],
    percentage: totalApproved > 0
      ? Number(((counts[stars] / totalApproved) * 100).toFixed(1))
      : 0
  }));

  return {
    totalApproved,
    averageRating,
    distribution: counts,
    breakdown
  };
}

async function getApprovedRatingSummary(ReviewModel) {
  if (typeof ReviewModel.aggregate === 'function' && ReviewModel.db?.readyState === 1) {
    const rows = await ReviewModel.aggregate([
      {
        $match: {
          approved: true,
          status: 'approved',
          $or: [{ deletedAt: null }, { deletedAt: { $exists: false } }]
        }
      },
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 }
        }
      }
    ]);
    return buildRatingSummaryFromGroupedRows(rows);
  }

  const approvedDocs = await ReviewModel.find({ approved: true });
  return calculateRatingSummary((approvedDocs || []).map(toPlainReview));
}

function computeAdminStatsFromList(allDocs = []) {
  const active = [];
  let deleted = 0;
  let unread = 0;
  let seen = 0;
  let pending = 0;
  let approved = 0;
  let hidden = 0;

  for (const raw of allDocs) {
    const doc = toPlainReview(raw);
    if (!doc) continue;
    if (doc.deletedAt) {
      deleted += 1;
      continue;
    }
    active.push(doc);

    const isRead = doc.isRead !== undefined ? Boolean(doc.isRead) : Boolean(doc.approved);
    if (isRead) seen += 1;
    else unread += 1;

    const status = doc.status || (doc.approved ? 'approved' : 'pending');
    if (status === 'approved') approved += 1;
    else if (status === 'hidden') hidden += 1;
    else pending += 1;
  }

  const summary = calculateRatingSummary(active);

  return {
    total: active.length,
    unread,
    seen,
    pending,
    approved,
    hidden,
    deleted,
    avgApprovedRating: summary.averageRating,
    summary
  };
}

function extractIdempotencyKey(req) {
  const raw = req?.get?.('idempotency-key') || req?.get?.('x-idempotency-key') || req?.body?.idempotencyKey;
  if (typeof raw !== 'string') return '';
  const cleaned = raw.replace(/[\r\n\u0000-\u001F\u007F]+/g, '').trim().slice(0, 128);
  if (!cleaned) return '';
  const actor = req?.user?.id ? `u:${req.user.id}` : `ip:${hashClientIp(req?.ip || '')}`;
  return crypto.createHash('sha256').update(`${actor}:${cleaned}`).digest('hex');
}

async function verifyCustomerBookingForReview({
  BookingModel,
  ReviewModel,
  user = null,
  customerEmail = '',
  bookingNumber = ''
}) {
  const cleanBookingNum = String(bookingNumber || '').trim().toUpperCase();
  if (!cleanBookingNum || !BookingModel) {
    return {
      verified: false,
      verification: { status: 'none', bookingId: null, bookingNumber: null, bookingStatus: null, verifiedAt: null },
      flags: []
    };
  }

  const query = mongoose.Types.ObjectId.isValid(cleanBookingNum)
    ? { $or: [{ _id: cleanBookingNum }, { bookingNumber: cleanBookingNum }] }
    : { bookingNumber: cleanBookingNum };

  const booking = await BookingModel.findOne(query);
  if (!booking) {
    return {
      verified: false,
      verification: { status: 'none', bookingId: null, bookingNumber: null, bookingStatus: null, verifiedAt: null },
      flags: ['unmatched_booking_reference']
    };
  }

  const bookingStatus = String(booking.bookingStatus || '');
  if (!VERIFIABLE_BOOKING_STATUSES.has(bookingStatus)) {
    return {
      verified: false,
      verification: { status: 'none', bookingId: null, bookingNumber: null, bookingStatus: null, verifiedAt: null },
      flags: ['ineligible_booking_status']
    };
  }

  const ownerByAccount = Boolean(user?.id && booking.customerId && String(booking.customerId) === String(user.id));
  const ownerByEmail = Boolean(
    customerEmail &&
    booking.customerEmail &&
    customerEmail.trim().toLowerCase() === String(booking.customerEmail).trim().toLowerCase()
  );

  if (!ownerByAccount && !ownerByEmail) {
    return {
      verified: false,
      verification: { status: 'none', bookingId: null, bookingNumber: null, bookingStatus: null, verifiedAt: null },
      flags: ['booking_ownership_unverified']
    };
  }

  // Prevent multiple verification claims against the same booking
  if (ReviewModel) {
    const existingAll = await ReviewModel.find({});
    const alreadyClaimed = (existingAll || []).map(toPlainReview).some(
      (r) =>
        r &&
        !r.deletedAt &&
        r.verification?.status === 'booking_verified' &&
        String(r.verification?.bookingId) === String(booking._id)
    );
    if (alreadyClaimed) {
      return {
        verified: false,
        verification: { status: 'none', bookingId: null, bookingNumber: null, bookingStatus: null, verifiedAt: null },
        flags: ['duplicate_booking_claim']
      };
    }
  }

  return {
    verified: true,
    verification: {
      status: 'booking_verified',
      bookingId: booking._id,
      bookingNumber: booking.bookingNumber || cleanBookingNum,
      bookingStatus,
      verifiedAt: new Date()
    },
    flags: []
  };
}

async function createReviewNotification({ AdminNotificationModel, review }) {
  if (!AdminNotificationModel || !review?._id) return null;
  const dedupeKey = `review:${String(review._id)}`;
  const existing = await AdminNotificationModel.findOne({ dedupeKey });
  if (existing) return existing;

  const loc = review.city || review.country || review.location;
  const locPart = loc && loc !== 'India' ? ` from ${loc}` : '';
  const summaryMsg = `${review.rating}★ review by ${review.customerName}${locPart} awaits moderation.`;

  return AdminNotificationModel.create({
    type: 'new_review',
    reviewId: review._id,
    title: 'New guest review received',
    message: summaryMsg.slice(0, 320),
    dedupeKey,
    isRead: false,
    readAt: null
  });
}

async function assessSubmissionRiskAndDuplicates({
  ReviewModel,
  rawName,
  rawMessage,
  customerName,
  reviewText,
  contentHash,
  ipHash
}) {
  const allRecent = await ReviewModel.find({});
  const now = Date.now();
  let hasRecentDuplicate = false;
  let recentSameIpCount = 0;

  for (const item of (allRecent || []).map(toPlainReview)) {
    if (!item || item.deletedAt) continue;
    const ageMs = item.createdAt ? now - new Date(item.createdAt).getTime() : 0;
    if (ageMs > DUPLICATE_CONTENT_WINDOW_MS) continue;
    if (item.contentHash && item.contentHash === contentHash) {
      hasRecentDuplicate = true;
    } else if (!item.contentHash && buildContentHash(item.customerName, item.reviewText) === contentHash) {
      hasRecentDuplicate = true;
    }
    if (ipHash && item.ipHash === ipHash && ageMs <= 15 * 60 * 1000) {
      recentSameIpCount += 1;
    }
  }

  return {
    hasRecentDuplicate,
    ...analyzeSpamRisk({
      rawName,
      rawText: rawMessage,
      sanitizedName: customerName,
      sanitizedText: reviewText,
      hasRecentDuplicate,
      recentSameIpCount
    })
  };
}

function buildReviewLookupQuery(idOrSlug) {
  const clean = String(idOrSlug || '').trim();
  if (mongoose.Types.ObjectId.isValid(clean)) {
    return { $or: [{ _id: clean }, { slug: clean.toLowerCase() }] };
  }
  return { slug: clean.toLowerCase() };
}

function filterAdminReviewsList(docs = [], { status = 'all', readState = 'all', search = '', includeDeleted = false } = {}) {
  const statusNorm = String(status || 'all').trim().toLowerCase();
  const readNorm = String(readState || 'all').trim().toLowerCase();
  const queryNorm = String(search || '').trim().toLowerCase();

  return (docs || [])
    .map(serializeAdminReview)
    .filter(Boolean)
    .filter((item) => {
      const isDeleted = Boolean(item.deletedAt);
      if (statusNorm === 'deleted' || statusNorm === 'archived') {
        if (!isDeleted) return false;
      } else if (!includeDeleted && isDeleted) {
        return false;
      }

      if (['pending', 'approved', 'hidden'].includes(statusNorm) && item.status !== statusNorm) {
        return false;
      }

      if (readNorm === 'unread' || readNorm === 'new') {
        if (item.isRead) return false;
      } else if (readNorm === 'seen' || readNorm === 'read') {
        if (!item.isRead) return false;
      }

      if (queryNorm) {
        const haystack = [
          item.customerName,
          item.reviewText,
          item.city,
          item.country,
          item.location,
          item.serviceType,
          item.trip,
          item.verification?.bookingNumber
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(queryNorm)) return false;
      }

      return true;
    });
}

async function migrateLegacyReviews({ ReviewModel, dryRun = false } = {}) {
  const rawQuery = ReviewModel.find({});
  const fetched = typeof rawQuery?.lean === 'function' ? await rawQuery.lean() : await rawQuery;
  const list = Array.isArray(fetched)
    ? fetched.map((d) => (typeof d?.toObject === 'function' ? d.toObject() : { ...d }))
    : [];
  let updated = 0;
  let skipped = 0;

  for (const doc of list) {
    const patch = {};
    const inferredStatus = ['pending', 'approved', 'hidden'].includes(doc.status)
      ? doc.status
      : (doc.approved ? 'approved' : 'pending');
    const inferredApproved = inferredStatus === 'approved';

    if (doc.status !== inferredStatus) patch.status = inferredStatus;
    if (Boolean(doc.approved) !== inferredApproved) patch.approved = inferredApproved;

    // Pre-existing reviews should default to seen (isRead: true) so they never appear as NEW
    if (doc.isRead === undefined || doc.isRead === null) {
      patch.isRead = true;
      patch.readAt = doc.readAt || doc.createdAt || new Date();
    }

    if (doc.deletedAt === undefined) {
      patch.deletedAt = null;
    }

    // Legacy or seeded reviews without a legitimate booking linkage must NOT claim booking verification
    const hasBookingProof = Boolean(doc.verification?.status === 'booking_verified' && doc.verification?.bookingId);
    if (!hasBookingProof) {
      if (doc.verified !== false) {
        patch.verified = false;
      }
      const expectedVerStatus = String(doc.slug || '').startsWith('guest-') ? 'legacy_seed' : 'none';
      if (!doc.verification || doc.verification.status !== expectedVerStatus || doc.verification.bookingId) {
        patch.verification = {
          status: expectedVerStatus,
          bookingId: null,
          bookingNumber: null,
          bookingStatus: null,
          verifiedAt: null
        };
      }
    }

    if (!doc.city && doc.location && doc.location !== 'India') {
      const parts = String(doc.location).split(',').map((s) => s.trim()).filter(Boolean);
      if (parts[0]) patch.city = parts[0];
      if (!doc.country && parts.length > 1) patch.country = parts.slice(1).join(', ');
    }

    if (!doc.serviceType && doc.trip) {
      patch.serviceType = doc.trip;
    }

    if (Object.keys(patch).length === 0) {
      skipped += 1;
      continue;
    }

    updated += 1;
    if (!dryRun) {
      await ReviewModel.findOneAndUpdate(
        { _id: doc._id },
        { $set: patch },
        { new: true }
      );
    }
  }

  return {
    total: list.length,
    updated,
    skipped
  };
}

module.exports = {
  IDEMPOTENCY_CONFLICT_WINDOW_MS,
  serializePublicReview,
  serializeAdminReview,
  calculateRatingSummary,
  getApprovedRatingSummary,
  computeAdminStatsFromList,
  extractIdempotencyKey,
  verifyCustomerBookingForReview,
  createReviewNotification,
  assessSubmissionRiskAndDuplicates,
  buildReviewLookupQuery,
  filterAdminReviewsList,
  migrateLegacyReviews,
  validateAndSanitizeReviewPayload,
  buildContentHash,
  hashClientIp,
  toSlug
};
