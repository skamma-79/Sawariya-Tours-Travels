const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const { createApp } = require('../server');
const {
  User,
  Inquiry,
  Booking,
  Vehicle,
  Package,
  State,
  City,
  Mood,
  Route,
  Review,
  AdminNotification
} = require('../models');
const {
  calculateRatingSummary,
  migrateLegacyReviews
} = require('../services/reviewService');
const { countMeaningfulWords } = require('../utils/reviewValidation');
const reviewsSeed = require('../scripts/seeds/data/reviews.seed.json');

function makeMatcher() {
  const matches = (doc, q = {}) => {
    for (const [k, v] of Object.entries(q)) {
      if (k === '$or') {
        if (!v.some((sub) => matches(doc, sub))) return false;
        continue;
      }
      if (k === '_id' || k === 'customerId' || k === 'reviewId') {
        if (String(doc[k]) !== String(v)) return false;
        continue;
      }
      if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
        if ('$exists' in v) {
          const exists = doc[k] !== undefined;
          if (Boolean(v.$exists) !== exists) return false;
          continue;
        }
      }
      if (v === null && (doc[k] === null || doc[k] === undefined)) continue;
      if (doc[k] !== v) return false;
    }
    return true;
  };
  return matches;
}

function createInMemoryHarness({
  initialReviews = [],
  initialBookings = [],
  initialUsers = []
} = {}) {
  const matches = makeMatcher();
  let userDocs = [...initialUsers];
  let bookingDocs = [...initialBookings];
  let reviewDocs = [...initialReviews];
  let notifDocs = [];

  const originals = {
    uFindOne: User.findOne,
    uFindById: User.findById,
    iFind: Inquiry.find,
    bFind: Booking.find,
    bFindOne: Booking.findOne,
    vFind: Vehicle.find,
    pFind: Package.find,
    sFind: State.find,
    cFind: City.find,
    mFind: Mood.find,
    rtFind: Route.find,
    rFind: Review.find,
    rFindOne: Review.findOne,
    rCreate: Review.create,
    rFindOneAndUpdate: Review.findOneAndUpdate,
    rFindOneAndDelete: Review.findOneAndDelete,
    nFind: AdminNotification.find,
    nFindOne: AdminNotification.findOne,
    nCreate: AdminNotification.create,
    nFindOneAndUpdate: AdminNotification.findOneAndUpdate,
    nUpdateMany: AdminNotification.updateMany,
    nDeleteMany: AdminNotification.deleteMany,
    nCount: AdminNotification.countDocuments
  };

  const wrapList = (docs, Model) => ({
    sort: () => ({
      limit: async (n) => docs.slice(0, n).map((d) => (Model ? new Model(d).toJSON() : { ...d })),
      then: (res, rej) => Promise.resolve(docs.map((d) => (Model ? new Model(d).toJSON() : { ...d }))).then(res, rej)
    }),
    lean: async () => docs.map((d) => ({ ...d })),
    then: (res, rej) => Promise.resolve(docs.map((d) => (Model ? new Model(d).toJSON() : { ...d }))).then(res, rej)
  });

  User.findOne = async (q = {}) => {
    const f = userDocs.find((d) => matches(d, q));
    return f ? new User(f) : null;
  };
  User.findById = async (id) => {
    const f = userDocs.find((d) => String(d._id) === String(id));
    return f ? new User(f) : null;
  };

  Inquiry.find = () => wrapList([]);
  Booking.find = (q = {}) => wrapList(bookingDocs.filter((d) => matches(d, q)));
  Booking.findOne = async (q = {}) => {
    const f = bookingDocs.find((d) => matches(d, q));
    return f ? { ...f } : null;
  };
  Vehicle.find = () => wrapList([]);
  Package.find = () => wrapList([]);
  State.find = () => wrapList([]);
  City.find = () => wrapList([]);
  Mood.find = () => wrapList([]);
  Route.find = () => wrapList([]);

  Review.find = (q = {}) => wrapList(reviewDocs.filter((d) => matches(d, q)), Review);
  Review.findOne = async (q = {}) => {
    const f = reviewDocs.find((d) => matches(d, q));
    return f ? new Review(f).toJSON() : null;
  };
  Review.create = async (payload) => {
    const instance = new Review(payload);
    await instance.validate();
    const doc = {
      _id: instance._id || new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      updatedAt: new Date(),
      ...instance.toObject()
    };
    reviewDocs.push(doc);
    return new Review(doc).toJSON();
  };
  Review.findOneAndUpdate = async (q, u) => {
    const i = reviewDocs.findIndex((d) => matches(d, q));
    if (i < 0) return null;
    reviewDocs[i] = { ...reviewDocs[i], ...(u.$set || {}), updatedAt: new Date() };
    return new Review(reviewDocs[i]).toJSON();
  };
  Review.findOneAndDelete = async (q) => {
    const i = reviewDocs.findIndex((d) => matches(d, q));
    if (i < 0) return null;
    const [removed] = reviewDocs.splice(i, 1);
    return new Review(removed).toJSON();
  };

  AdminNotification.find = (q = {}) => wrapList(
    [...notifDocs].filter((d) => matches(d, q)).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    AdminNotification
  );
  AdminNotification.findOne = async (q = {}) => {
    const f = notifDocs.find((d) => matches(d, q));
    return f ? new AdminNotification(f).toJSON() : null;
  };
  AdminNotification.create = async (payload) => {
    const doc = {
      _id: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      updatedAt: new Date(),
      ...payload
    };
    notifDocs.push(doc);
    return new AdminNotification(doc).toJSON();
  };
  AdminNotification.findOneAndUpdate = async (q, u) => {
    const i = notifDocs.findIndex((d) => matches(d, q));
    if (i < 0) return null;
    notifDocs[i] = { ...notifDocs[i], ...(u.$set || {}), updatedAt: new Date() };
    return new AdminNotification(notifDocs[i]).toJSON();
  };
  AdminNotification.updateMany = async (q = {}, u = {}) => {
    let modified = 0;
    notifDocs.forEach((doc, idx) => {
      if (matches(doc, q)) {
        notifDocs[idx] = { ...doc, ...(u.$set || {}), updatedAt: new Date() };
        modified += 1;
      }
    });
    return { modifiedCount: modified };
  };
  AdminNotification.deleteMany = async (q = {}) => {
    const before = notifDocs.length;
    notifDocs = notifDocs.filter((doc) => !matches(doc, q));
    return { deletedCount: before - notifDocs.length };
  };
  AdminNotification.countDocuments = async (q = {}) => notifDocs.filter((d) => matches(d, q)).length;

  return {
    getReviews: () => reviewDocs,
    getNotifications: () => notifDocs,
    setReviews: (next) => { reviewDocs = next; },
    restore: () => {
      User.findOne = originals.uFindOne;
      User.findById = originals.uFindById;
      Inquiry.find = originals.iFind;
      Booking.find = originals.bFind;
      Booking.findOne = originals.bFindOne;
      Vehicle.find = originals.vFind;
      Package.find = originals.pFind;
      State.find = originals.sFind;
      City.find = originals.cFind;
      Mood.find = originals.mFind;
      Route.find = originals.rtFind;
      Review.find = originals.rFind;
      Review.findOne = originals.rFindOne;
      Review.create = originals.rCreate;
      Review.findOneAndUpdate = originals.rFindOneAndUpdate;
      Review.findOneAndDelete = originals.rFindOneAndDelete;
      AdminNotification.find = originals.nFind;
      AdminNotification.findOne = originals.nFindOne;
      AdminNotification.create = originals.nCreate;
      AdminNotification.findOneAndUpdate = originals.nFindOneAndUpdate;
      AdminNotification.updateMany = originals.nUpdateMany;
      AdminNotification.deleteMany = originals.nDeleteMany;
      AdminNotification.countDocuments = originals.nCount;
    }
  };
}

test('Review submission validation, idempotency, rate limiting, anti-abuse & booking verification (Cases 1–10)', async () => {
  const origJwt = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-review-mod-secret';

  const user1Id = new mongoose.Types.ObjectId();
  const user2Id = new mongoose.Types.ObjectId();
  const confirmedBookingId = new mongoose.Types.ObjectId();
  const cancelledBookingId = new mongoose.Types.ObjectId();

  const harness = createInMemoryHarness({
    initialUsers: [
      { _id: user1Id, name: 'Ananya Sharma', email: 'ananya@example.com', role: 'customer', isActive: true },
      { _id: user2Id, name: 'Vikram Patel', email: 'vikram@example.com', role: 'customer', isActive: true }
    ],
    initialBookings: [
      {
        _id: confirmedBookingId,
        bookingNumber: 'STT-BK-VERIFIED-101',
        customerId: user1Id,
        customerEmail: 'ananya@example.com',
        bookingStatus: 'Completed'
      },
      {
        _id: cancelledBookingId,
        bookingNumber: 'STT-BK-CANCEL-999',
        customerId: user1Id,
        customerEmail: 'ananya@example.com',
        bookingStatus: 'Cancelled'
      }
    ]
  });

  // Disable rate limiter for exhaustive Cases 1–9 validation checks; Case 10 tests rate limiting in an isolated test
  const app = createApp({
    enableRateLimit: false,
    enableReviewRateLimit: false
  });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const user1Token = jwt.sign({ id: String(user1Id), email: 'ananya@example.com', role: 'customer' }, process.env.JWT_SECRET);
  const user2Token = jwt.sign({ id: String(user2Id), email: 'vikram@example.com', role: 'customer' }, process.env.JWT_SECRET);

  try {
    // Word count helper sanity
    assert.equal(countMeaningfulWords('Great   trip  !'), 2);
    assert.equal(countMeaningfulWords('Smooth ride across Jaipur and Udaipur!'), 6);

    // 2. Missing name -> 400
    const missingName = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rating: 5,
        reviewText: 'Punctual chauffeur and spotless car for Agra trip'
      })
    });
    assert.equal(missingName.status, 400);

    // 3. Missing rating -> 400
    const missingRating = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Rohan Mehta',
        reviewText: 'Punctual chauffeur and spotless car for Agra trip'
      })
    });
    assert.equal(missingRating.status, 400);

    // 4. Out-of-range & non-integer rating (0, 6, 4.5) -> 400
    for (const badRating of [0, 6, 4.5, 'five']) {
      const res = await fetch(`${baseUrl}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Rohan Mehta',
          rating: badRating,
          reviewText: 'Punctual chauffeur and spotless car for Agra trip'
        })
      });
      assert.equal(res.status, 400, `Expected rating=${badRating} to be rejected`);
    }

    // 5. Fewer than 5 meaningful words -> 400
    const shortWords = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Rohan Mehta',
        rating: 5,
        reviewText: 'Very   good   driver   !!'
      })
    });
    assert.equal(shortWords.status, 400);

    // 6. Exceeds 500 characters -> 400
    const tooLong = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Rohan Mehta',
        rating: 5,
        reviewText: 'Wonderful clean chauffeur car service across Rajasthan highways. '.repeat(12)
      })
    });
    assert.equal(tooLong.status, 400);

    // 7. Whitespace-only input -> 400
    const blankRes = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: '   ',
        rating: 5,
        reviewText: '          '
      })
    });
    assert.equal(blankRes.status, 400);

    // 8. Honeypot trap & invalid email -> 400
    const honeypotRes = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Spam Bot',
        rating: 5,
        reviewText: 'Best SEO discount backlink service for everyone online today',
        website: 'http://bot-trap.example'
      })
    });
    assert.equal(honeypotRes.status, 400);

    const badEmailRes = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Rohan Mehta',
        customerEmail: 'not-an-email',
        rating: 5,
        reviewText: 'Punctual chauffeur and spotless car for Agra trip'
      })
    });
    assert.equal(badEmailRes.status, 400);

    // 1. Valid submission #1 with verified booking + forced status/approved/verified spoof defense + sanitization
    const validRes = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user1Token}`,
        'Idempotency-Key': 'rev-idem-11111111'
      },
      body: JSON.stringify({
        customerName: 'Ananya <b>Sharma</b>',
        customerEmail: 'ananya@example.com',
        city: 'Jaipur',
        country: 'India',
        serviceType: 'Golden Triangle Private Tour',
        bookingNumber: 'STT-BK-VERIFIED-101',
        rating: 5,
        reviewText: 'Our chauffeur was punctual throughout the entire <script>alert(1)</script> Rajasthan road trip.',
        approved: true,
        status: 'approved',
        isRead: true
      })
    });
    assert.equal(validRes.status, 201);
    const validJson = await validRes.json();
    assert.equal(validJson.data.review.customerName, 'Ananya Sharma');
    assert.ok(!validJson.data.review.reviewText.includes('<script>'));
    assert.equal(validJson.data.review.status, 'pending');
    assert.equal(validJson.data.review.approved, false);
    assert.equal(validJson.data.review.verified, true);
    assert.equal(validJson.data.review.verificationLabel, 'Verified Traveller');
    assert.equal(validJson.data.review.customerEmail, undefined);
    assert.equal(validJson.data.review.riskScore, undefined);
    assert.equal(validJson.data.review.ipHash, undefined);
    assert.equal(harness.getReviews().length, 1);
    assert.equal(harness.getNotifications().length, 1);

    // 9. Idempotency-Key duplicate submission does NOT create a second record or second notification
    const replayRes = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user1Token}`,
        'Idempotency-Key': 'rev-idem-11111111'
      },
      body: JSON.stringify({
        customerName: 'Ananya Sharma',
        customerEmail: 'ananya@example.com',
        rating: 5,
        reviewText: 'Our chauffeur was punctual throughout the entire Rajasthan road trip.'
      })
    });
    assert.equal(replayRes.status, 200);
    const replayJson = await replayRes.json();
    assert.equal(replayJson.data.deduplicated, true);
    assert.equal(harness.getReviews().length, 1);
    assert.equal(harness.getNotifications().length, 1);

    // Booking verification anti-spoof checks: duplicate booking claim & wrong owner & cancelled booking
    const dupClaimRes = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user2Token}`
      },
      body: JSON.stringify({
        customerName: 'Vikram Patel',
        customerEmail: 'vikram@example.com',
        bookingNumber: 'STT-BK-VERIFIED-101',
        rating: 5,
        reviewText: 'Trying to reuse another traveller booking reference here today.'
      })
    });
    assert.equal(dupClaimRes.status, 201);
    const dupClaimJson = await dupClaimRes.json();
    assert.equal(dupClaimJson.data.review.verified, false);
    assert.equal(dupClaimJson.data.review.verificationLabel, null);

    // Cancelled booking does NOT earn Verified Traveller badge, and promotional URL flags riskScore
    const cancelledClaimRes = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user1Token}`
      },
      body: JSON.stringify({
        customerName: 'Ananya Sharma',
        customerEmail: 'ananya@example.com',
        bookingNumber: 'STT-BK-CANCEL-999',
        rating: 4,
        reviewText: 'Nice car support visit https://promo.example for deals right now.'
      })
    });
    assert.equal(cancelledClaimRes.status, 201);
    const cancelledClaimJson = await cancelledClaimRes.json();
    assert.equal(cancelledClaimJson.data.review.verified, false);
    const storedFlagged = harness.getReviews()[2];
    assert.ok(storedFlagged.riskScore > 0);
    assert.ok(storedFlagged.riskFlags.includes('contains_url'));
    assert.ok(storedFlagged.riskFlags.includes('ineligible_booking_status'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    harness.restore();
    if (origJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = origJwt;
  }
});

test('Dedicated review rate limiter enforces max submission window with 429 RATE_LIMIT_EXCEEDED (Case 10)', async () => {
  const harness = createInMemoryHarness();
  const app = createApp({
    enableRateLimit: false,
    enableReviewRateLimit: true,
    reviewRateLimitMax: 2,
    reviewRateLimitWindowMs: 60_000
  });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  try {
    for (let idx = 1; idx <= 2; idx += 1) {
      const okRes = await fetch(`${baseUrl}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: `Guest ${idx}`,
          customerEmail: 'burst@example.com',
          rating: 5,
          reviewText: `Genuine Rajasthan road trip review number ${idx} with spotless car.`
        })
      });
      assert.equal(okRes.status, 201);
    }

    const rateLimitedRes = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Guest 3',
        customerEmail: 'burst@example.com',
        rating: 5,
        reviewText: 'Third rapid submission should trigger dedicated review submission throttle cleanly.'
      })
    });
    assert.equal(rateLimitedRes.status, 429);
    const rlJson = await rateLimitedRes.json();
    assert.equal(rlJson.code, 'RATE_LIMIT_EXCEEDED');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    harness.restore();
  }
});

test('Moderation, New/Seen states, Dynamic Rating, Soft-Delete/Undo/Purge & Notifications (Cases 11–31)', async () => {
  const origJwt = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-review-mod-secret';

  const adminId = new mongoose.Types.ObjectId();
  const custId = new mongoose.Types.ObjectId();
  const rApprovedId = new mongoose.Types.ObjectId();
  const rPendingAId = new mongoose.Types.ObjectId();
  const rPendingBId = new mongoose.Types.ObjectId();

  const harness = createInMemoryHarness({
    initialUsers: [
      { _id: adminId, name: 'Rohit Sawariya', email: 'admin@sawariya.test', role: 'admin', isActive: true },
      { _id: custId, name: 'Guest User', email: 'guest@sawariya.test', role: 'customer', isActive: true }
    ],
    initialReviews: [
      {
        _id: rApprovedId,
        slug: 'existing-approved-one',
        customerName: 'Claire Bennett',
        city: 'Jaipur',
        country: 'UK',
        serviceType: 'Rajasthan Heritage Circuit',
        rating: 5,
        reviewText: 'Spotless Innova Crysta and calm chauffeur throughout our six-day Rajasthan tour.',
        status: 'approved',
        approved: true,
        isRead: true,
        readAt: new Date('2026-12-01T10:00:00Z'),
        deletedAt: null,
        verified: false,
        verification: { status: 'legacy_seed' },
        createdAt: new Date('2026-12-01T10:00:00Z')
      },
      {
        _id: rPendingAId,
        slug: 'pending-unread-alpha',
        customerName: 'Marcus Weber',
        customerEmail: 'marcus@private.example',
        city: 'Delhi',
        country: 'Germany',
        serviceType: 'Golden Triangle Private Tour',
        rating: 4,
        reviewText: 'Very smooth Delhi Airport pickup and comfortable driving all way to Agra.',
        status: 'pending',
        approved: false,
        isRead: false,
        readAt: null,
        deletedAt: null,
        verified: false,
        verification: { status: 'none' },
        createdAt: new Date('2027-01-01T08:00:00Z')
      },
      {
        _id: rPendingBId,
        slug: 'pending-unread-beta',
        customerName: 'Neha Kapoor',
        city: 'Udaipur',
        country: 'India',
        serviceType: 'Udaipur City Tour',
        rating: 3,
        reviewText: 'Pleasant sightseeing around Lake Pichola and helpful pickup timing overall.',
        status: 'pending',
        approved: false,
        isRead: false,
        readAt: null,
        deletedAt: null,
        verified: false,
        verification: { status: 'none' },
        createdAt: new Date('2027-01-02T09:00:00Z')
      }
    ]
  });

  const app = createApp({ enableRateLimit: false });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const adminToken = jwt.sign({ id: String(adminId), email: 'admin@sawariya.test', role: 'admin' }, process.env.JWT_SECRET);
  const custToken = jwt.sign({ id: String(custId), email: 'guest@sawariya.test', role: 'customer' }, process.env.JWT_SECRET);

  try {
    // 16 & 30. Unauthorized / non-admin RBAC checks on admin review & notification endpoints
    const unauthReviews = await fetch(`${baseUrl}/admin/reviews`);
    assert.equal(unauthReviews.status, 401);
    const custReviews = await fetch(`${baseUrl}/admin/reviews`, {
      headers: { Authorization: `Bearer ${custToken}` }
    });
    assert.equal(custReviews.status, 403);
    const custNotifs = await fetch(`${baseUrl}/admin/notifications`, {
      headers: { Authorization: `Bearer ${custToken}` }
    });
    assert.equal(custNotifs.status, 403);

    // 29 & 31. Submitting a new review triggers an AdminNotification + unread count on /admin/overview
    const subRes = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Daniel Brooks',
        customerEmail: 'daniel@example.com',
        city: 'Agra',
        country: 'USA',
        serviceType: 'Taj Mahal Sunrise Tour',
        rating: 5,
        reviewText: 'Prompt sunrise arrival at Taj Mahal with courteous English-speaking chauffeur.'
      })
    });
    assert.equal(subRes.status, 201);
    const subJson = await subRes.json();
    const newId = subJson.data.review._id;

    const overviewRes = await fetch(`${baseUrl}/admin/overview`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const overviewJson = await overviewRes.json();
    assert.equal(overviewRes.status, 200);
    assert.equal(overviewJson.data.stats.totalReviews, 4);
    assert.equal(overviewJson.data.stats.unreadReviews, 3);
    assert.equal(overviewJson.data.stats.pendingReviews, 3);
    assert.equal(overviewJson.data.stats.approvedReviews, 1);
    assert.equal(overviewJson.data.stats.unreadNotifications, 1);
    assert.equal(overviewJson.data.stats.avgApprovedReviewRating, 5);

    const notifRes = await fetch(`${baseUrl}/admin/notifications`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const notifJson = await notifRes.json();
    assert.equal(notifRes.status, 200);
    assert.equal(notifJson.data.unreadCount, 1);
    assert.equal(notifJson.data.items.length, 1);
    const notifId = notifJson.data.items[0]._id;

    // 18. Public endpoint returns ONLY approved non-deleted reviews & accurate summary
    const pub1 = await fetch(`${baseUrl}/reviews`);
    const pub1Json = await pub1.json();
    assert.equal(pub1Json.data.items.length, 1);
    assert.equal(pub1Json.data.summary.totalApproved, 1);
    assert.equal(pub1Json.data.summary.averageRating, 5);
    assert.equal(pub1Json.data.summary.distribution[5], 1);
    assert.equal(pub1Json.data.summary.breakdown[0].percentage, 100);
    assert.equal(pub1Json.data.items[0].verified, false);

    // 12. Admin opens ONE review detail modal -> ONLY that review becomes isRead: true (status stays 'pending'!)
    const detailRes = await fetch(`${baseUrl}/admin/reviews/${rPendingAId}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const detailJson = await detailRes.json();
    assert.equal(detailRes.status, 200);
    assert.equal(detailJson.data.review.isRead, true);
    assert.equal(detailJson.data.review.status, 'pending');
    assert.equal(detailJson.data.review.approved, false);

    // Other pending unread reviews remain unread (only 1 marked read, not the entire list)
    const unreadListRes = await fetch(`${baseUrl}/admin/reviews?readState=unread`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const unreadListJson = await unreadListRes.json();
    assert.equal(unreadListJson.data.items.length, 2);
    assert.ok(unreadListJson.data.items.every((item) => item.id !== 'pending-unread-alpha'));

    // Toggle back to unread via PATCH /admin/reviews/:id/read
    const markUnreadRes = await fetch(`${baseUrl}/admin/reviews/${rPendingAId}/read`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isRead: false })
    });
    assert.equal((await markUnreadRes.json()).data.review.isRead, false);

    // 14 & 19 & 20. Approve 4-star & 3-star reviews -> public list updates to 3 items and averageRating = (5+4+3)/3 = 4.0
    await fetch(`${baseUrl}/admin/reviews/${rPendingAId}/moderate`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'approved' })
    });
    await fetch(`${baseUrl}/admin/reviews/${rPendingBId}/moderate`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'approved' })
    });

    const pub2 = await fetch(`${baseUrl}/reviews`);
    const pub2Json = await pub2.json();
    assert.equal(pub2Json.data.items.length, 3);
    assert.equal(pub2Json.data.summary.totalApproved, 3);
    assert.equal(pub2Json.data.summary.averageRating, 4);
    assert.equal(pub2Json.data.summary.distribution[5], 1);
    assert.equal(pub2Json.data.summary.distribution[4], 1);
    assert.equal(pub2Json.data.summary.distribution[3], 1);
    assert.equal(pub2Json.data.summary.breakdown[0].percentage, 33.3);

    // 15 & 21. Hide 3-star review -> disappears from public & average becomes (5+4)/2 = 4.5
    const hideRes = await fetch(`${baseUrl}/admin/reviews/${rPendingBId}/moderate`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'hidden' })
    });
    assert.equal(hideRes.status, 200);
    assert.equal((await hideRes.json()).data.review.status, 'hidden');

    const pub3 = await fetch(`${baseUrl}/reviews`);
    const pub3Json = await pub3.json();
    assert.equal(pub3Json.data.items.length, 2);
    assert.equal(pub3Json.data.summary.totalApproved, 2);
    assert.equal(pub3Json.data.summary.averageRating, 4.5);

    // 24 & 25. Soft-delete approved 4-star review -> excluded from public (summary -> 5.0 / 1), visible in deleted filter
    const softDelRes = await fetch(`${baseUrl}/admin/reviews/${rPendingAId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const softDelJson = await softDelRes.json();
    assert.equal(softDelRes.status, 200);
    assert.equal(softDelJson.data.summary.averageRating, 5);
    assert.equal(softDelJson.data.summary.totalApproved, 1);

    const trashRes = await fetch(`${baseUrl}/admin/reviews?status=deleted`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const trashJson = await trashRes.json();
    assert.equal(trashJson.data.items.length, 1);
    assert.equal(trashJson.data.items[0].customerName, 'Marcus Weber');

    // 26 & 23. Restore soft-deleted review -> restores exact original status ('approved'), rating, message & summary back to 4.5
    const restoreRes = await fetch(`${baseUrl}/admin/reviews/${rPendingAId}/restore`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const restoreJson = await restoreRes.json();
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreJson.data.review.status, 'approved');
    assert.equal(restoreJson.data.review.rating, 4);
    assert.equal(restoreJson.data.review.deletedAt, null);
    assert.equal(restoreJson.data.summary.averageRating, 4.5);
    assert.equal(restoreJson.data.summary.totalApproved, 2);

    // Search & pagination verification
    const searchRes = await fetch(`${baseUrl}/admin/reviews?search=Daniel&page=1&limit=1`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const searchJson = await searchRes.json();
    assert.equal(searchJson.data.items.length, 1);
    assert.equal(searchJson.data.items[0].customerName, 'Daniel Brooks');
    assert.equal(searchJson.data.pagination.total, 1);

    // Mark notification single read + mark all read
    const markOneNotif = await fetch(`${baseUrl}/admin/notifications/${notifId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(markOneNotif.status, 200);
    assert.equal((await markOneNotif.json()).data.notification.isRead, true);

    const markAllNotif = await fetch(`${baseUrl}/admin/notifications/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(markAllNotif.status, 200);

    // 27 & 28. Permanent delete -> completely purged and cannot be restored afterward (returns 404)
    const permDelRes = await fetch(`${baseUrl}/admin/reviews/${newId}/permanent`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(permDelRes.status, 200);
    assert.equal((await permDelRes.json()).data.permanentlyDeleted, true);

    const restorePurgedRes = await fetch(`${baseUrl}/admin/reviews/${newId}/restore`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(restorePurgedRes.status, 404);

    // Zero approved reviews edge case (hide/soft-delete all approved -> averageRating must be null, never 0.0)
    await fetch(`${baseUrl}/admin/reviews/${rApprovedId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    await fetch(`${baseUrl}/admin/reviews/${rPendingAId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const zeroPub = await fetch(`${baseUrl}/reviews`);
    const zeroPubJson = await zeroPub.json();
    assert.equal(zeroPubJson.data.items.length, 0);
    assert.equal(zeroPubJson.data.summary.totalApproved, 0);
    assert.equal(zeroPubJson.data.summary.averageRating, null);
    assert.deepEqual(zeroPubJson.data.summary.distribution, { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    harness.restore();
    if (origJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = origJwt;
  }
});

test('Zero-review and rating distribution calculation handles all edge cases accurately (Case 22–23)', () => {
  const zeroSummary = calculateRatingSummary([]);
  assert.equal(zeroSummary.totalApproved, 0);
  assert.equal(zeroSummary.averageRating, null);

  const mixedSummary = calculateRatingSummary([
    { rating: 5, approved: true, status: 'approved', deletedAt: null },
    { rating: 5, approved: true, status: 'approved', deletedAt: null },
    { rating: 4, approved: true, status: 'approved', deletedAt: null },
    { rating: 1, approved: false, status: 'pending', deletedAt: null },
    { rating: 2, approved: false, status: 'hidden', deletedAt: null },
    { rating: 1, approved: true, status: 'approved', deletedAt: new Date() }
  ]);

  assert.equal(mixedSummary.totalApproved, 3);
  assert.equal(mixedSummary.averageRating, 4.7);
  assert.deepEqual(mixedSummary.distribution, { 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 });
  assert.equal(mixedSummary.breakdown.find((b) => b.stars === 5).percentage, 66.7);
  assert.equal(mixedSummary.breakdown.find((b) => b.stars === 4).percentage, 33.3);
});

test('Migration preserves existing reviews, marks legacy seen, strips fake verification & is idempotent (Cases 32–35)', async () => {
  const legacyCreatedAt = new Date('2025-05-10T12:00:00Z');
  const legacyDocs = [
    // Legacy pre-existing seed doc missing status, isRead, deletedAt, and carrying unbooked verified: true
    {
      _id: new mongoose.Types.ObjectId(),
      slug: 'guest-1',
      customerName: reviewsSeed[0].customerName,
      location: 'United Kingdom · London',
      trip: reviewsSeed[0].trip,
      rating: 5,
      reviewText: 'Pre-existing legacy review text must remain untouched.',
      approved: true,
      verified: true,
      createdAt: legacyCreatedAt
    },
    // New unread pending customer submission that already has explicit isRead: false
    {
      _id: new mongoose.Types.ObjectId(),
      slug: 'review-fresh-1',
      customerName: 'Asha Verma',
      city: 'Delhi',
      country: 'India',
      serviceType: 'Airport Transfer',
      rating: 5,
      reviewText: 'Unread recent submission should stay unread and pending after migration.',
      status: 'pending',
      approved: false,
      isRead: false,
      deletedAt: null,
      verified: false,
      verification: { status: 'none', bookingId: null, bookingNumber: null, bookingStatus: null, verifiedAt: null }
    },
    // Legitimately booking-verified review should retain verification
    {
      _id: new mongoose.Types.ObjectId(),
      slug: 'review-verified-legit',
      customerName: 'Ramesh Iyer',
      city: 'Jaipur',
      country: 'India',
      serviceType: 'Rajasthan Tour',
      rating: 5,
      reviewText: 'Legitimately booking-verified review retains its verified status safely.',
      status: 'approved',
      approved: true,
      isRead: true,
      readAt: legacyCreatedAt,
      deletedAt: null,
      verified: true,
      verification: {
        status: 'booking_verified',
        bookingId: new mongoose.Types.ObjectId(),
        bookingNumber: 'STT-BK-777',
        bookingStatus: 'Completed',
        verifiedAt: legacyCreatedAt
      }
    }
  ];

  const mockReviewModel = {
    find: () => ({
      lean: async () => legacyDocs.map((d) => ({ ...d }))
    }),
    findOneAndUpdate: async (q, u) => {
      const idx = legacyDocs.findIndex((d) => String(d._id) === String(q._id));
      if (idx < 0) return null;
      legacyDocs[idx] = { ...legacyDocs[idx], ...(u.$set || {}) };
      return legacyDocs[idx];
    }
  };

  // Dry run reports planned updates without mutating docs
  const dry = await migrateLegacyReviews({ ReviewModel: mockReviewModel, dryRun: true });
  assert.equal(dry.total, 3);
  assert.equal(dry.updated, 1);
  assert.equal(dry.skipped, 2);
  assert.equal(legacyDocs[0].isRead, undefined);

  // First live apply migrates legacy doc safely
  const apply1 = await migrateLegacyReviews({ ReviewModel: mockReviewModel, dryRun: false });
  assert.equal(apply1.total, 3);
  assert.equal(apply1.updated, 1);
  assert.equal(legacyDocs[0].status, 'approved');
  assert.equal(legacyDocs[0].approved, true);
  assert.equal(legacyDocs[0].isRead, true);
  assert.equal(legacyDocs[0].verified, false);
  assert.equal(legacyDocs[0].verification.status, 'legacy_seed');
  assert.equal(legacyDocs[0].rating, 5);
  assert.equal(legacyDocs[0].reviewText, 'Pre-existing legacy review text must remain untouched.');
  assert.equal(legacyDocs[0].createdAt, legacyCreatedAt);

  // Unread pending customer review kept unread; booking-verified review kept verified
  assert.equal(legacyDocs[1].isRead, false);
  assert.equal(legacyDocs[1].status, 'pending');
  assert.equal(legacyDocs[2].verified, true);
  assert.equal(legacyDocs[2].verification.status, 'booking_verified');

  // Second apply is 100% idempotent
  const apply2 = await migrateLegacyReviews({ ReviewModel: mockReviewModel, dryRun: false });
  assert.equal(apply2.total, 3);
  assert.equal(apply2.updated, 0);
  assert.equal(apply2.skipped, 3);
});
