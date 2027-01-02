const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const { User, Inquiry, Booking, Review, AdminNotification, Package, Vehicle, Route, PricingConfig } = require('../models');
const { seedReviews, reviewsSeed } = require('../scripts/seeds/seedReviews');
const { packagesSeed } = require('../scripts/seeds/seedPackages');
const { vehiclesSeed } = require('../scripts/seeds/seedVehicles');
const { routesSeed, pricingConfigSeed } = require('../scripts/seeds/seedRoutesPricing');
const { createApp } = require('../server');

test('Review seed snapshot contains all 15 reviews with valid Mongoose schemas and runs idempotently', async () => {
  assert.equal(reviewsSeed.length, 15);
  for (const r of reviewsSeed) {
    assert.ok(r.slug && r.customerName && r.reviewText && r.rating >= 1 && r.rating <= 5);
    assert.equal(r.approved, true);
    assert.equal(new Review(r).validateSync(), undefined);
  }

  const store = new Map();
  const origReview = { findOne: Review.findOne, updateOne: Review.updateOne };
  Review.findOne = (f = {}) => ({
    lean: async () => (f.slug ? (store.get(f.slug) || null) : null),
    then: (res, rej) => Promise.resolve(f.slug ? (store.get(f.slug) || null) : null).then(res, rej)
  });
  Review.updateOne = async (f, u, opts = {}) => {
    const existing = store.get(f.slug);
    if (!existing) {
      if (!opts.upsert) return { upsertedCount: 0, modifiedCount: 0 };
      store.set(f.slug, { _id: new mongoose.Types.ObjectId(), ...(u.$setOnInsert || u.$set || {}) });
      return { upsertedCount: 1, modifiedCount: 0 };
    }
    return { upsertedCount: 0, modifiedCount: 0 };
  };

  try {
    const dry = await seedReviews({ dryRun: true });
    assert.equal(dry.inserted, 15);
    assert.equal(store.size, 0);

    const first = await seedReviews({ dryRun: false });
    assert.equal(first.inserted, 15);

    store.get('guest-1').reviewText = 'Admin edited text preserved';
    const second = await seedReviews({ dryRun: false });
    assert.equal(second.inserted, 0);
    assert.equal(second.skipped, 15);
    assert.equal(store.get('guest-1').reviewText, 'Admin edited text preserved');
  } finally {
    Object.assign(Review, origReview);
  }
});

test('Auth (forced customer role), Bookings (server pricing & owner cancel), Admin Inquiries & Reviews moderation', async () => {
  const origJwtSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-for-prompt-6';

  const orig = {
    uFindOne: User.findOne, uFindById: User.findById, uCreate: User.create,
    iFind: Inquiry.find, iCreate: Inquiry.create, iUpdate: Inquiry.findOneAndUpdate, iDelete: Inquiry.findOneAndDelete,
    bFind: Booking.find, bFindOne: Booking.findOne, bCreate: Booking.create, bUpdate: Booking.findOneAndUpdate, bDelete: Booking.findOneAndDelete,
    rFind: Review.find, rFindOne: Review.findOne, rCreate: Review.create, rUpdate: Review.findOneAndUpdate, rDelete: Review.findOneAndDelete,
    anFind: AdminNotification.find, anFindOne: AdminNotification.findOne, anCreate: AdminNotification.create, anUpdateMany: AdminNotification.updateMany, anCount: AdminNotification.countDocuments,
    pFindOne: Package.findOne, vFind: Vehicle.find, rtFindOne: Route.findOne, cfgFindOne: PricingConfig.findOne
  };

  const userDocs = [];
  const inquiryDocs = [];
  const bookingDocs = [];
  let reviewDocs = reviewsSeed.map((r) => ({ _id: new mongoose.Types.ObjectId(), ...r }));
  const adminNotifDocs = [];
  const pkgDocs = packagesSeed.map((p) => ({ _id: new mongoose.Types.ObjectId(), ...p }));
  const vehDocs = vehiclesSeed.map((v) => ({ _id: new mongoose.Types.ObjectId(), ...v }));
  const rtDocs = routesSeed.map((r) => ({ _id: new mongoose.Types.ObjectId(), ...r }));

  const matches = (doc, q = {}) => {
    for (const [k, v] of Object.entries(q)) {
      if (k === '$or') { if (!v.some((s) => matches(doc, s))) return false; continue; }
      if (k === '_id' || k === 'customerId' || k === 'reviewId') { if (String(doc[k]) !== String(v)) return false; continue; }
      if (v === null && (doc[k] === null || doc[k] === undefined)) continue;
      if (doc[k] !== v) return false;
    }
    return true;
  };

  User.findOne = async (q = {}) => {
    const f = userDocs.find((d) => matches(d, q));
    return f ? new User(f) : null;
  };
  User.findById = async (id) => {
    const f = userDocs.find((d) => String(d._id) === String(id));
    return f ? new User(f) : null;
  };
  User.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...payload };
    userDocs.push(doc);
    return new User(doc);
  };

  const wrapList = (docs, Model) => ({
    sort: () => ({
      limit: async (n) => docs.slice(0, n).map((d) => (Model ? new Model(d).toJSON() : { ...d })),
      then: (res, rej) => Promise.resolve(docs.map((d) => (Model ? new Model(d).toJSON() : { ...d }))).then(res, rej)
    }),
    then: (res, rej) => Promise.resolve(docs.map((d) => (Model ? new Model(d).toJSON() : { ...d }))).then(res, rej)
  });

  Inquiry.find = (q = {}) => wrapList(inquiryDocs.filter((d) => matches(d, q)), Inquiry);
  Inquiry.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...payload };
    inquiryDocs.push(doc);
    return new Inquiry(doc).toJSON();
  };
  Inquiry.findOneAndUpdate = async (q, u) => {
    const i = inquiryDocs.findIndex((d) => matches(d, q));
    if (i < 0) return null;
    inquiryDocs[i] = { ...inquiryDocs[i], ...(u.$set || {}) };
    return new Inquiry(inquiryDocs[i]).toJSON();
  };
  Inquiry.findOneAndDelete = async (q) => {
    const i = inquiryDocs.findIndex((d) => matches(d, q));
    if (i < 0) return null;
    const [removed] = inquiryDocs.splice(i, 1);
    return new Inquiry(removed).toJSON();
  };

  Booking.find = (q = {}) => wrapList(bookingDocs.filter((d) => matches(d, q)), Booking);
  Booking.findOne = async (q = {}) => {
    const f = bookingDocs.find((d) => matches(d, q));
    return f ? new Booking(f).toJSON() : null;
  };
  Booking.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...payload };
    bookingDocs.push(doc);
    return new Booking(doc).toJSON();
  };
  Booking.findOneAndUpdate = async (q, u) => {
    const i = bookingDocs.findIndex((d) => matches(d, q));
    if (i < 0) return null;
    bookingDocs[i] = { ...bookingDocs[i], ...(u.$set || {}) };
    return new Booking(bookingDocs[i]).toJSON();
  };
  Booking.findOneAndDelete = async (q) => {
    const i = bookingDocs.findIndex((d) => matches(d, q));
    if (i < 0) return null;
    const [removed] = bookingDocs.splice(i, 1);
    return new Booking(removed).toJSON();
  };

  Review.find = (q = {}) => wrapList(reviewDocs.filter((d) => matches(d, q)), Review);
  Review.findOne = async (q = {}) => {
    const f = reviewDocs.find((d) => matches(d, q));
    return f ? new Review(f).toJSON() : null;
  };
  Review.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...payload };
    reviewDocs.push(doc);
    return new Review(doc).toJSON();
  };
  Review.findOneAndUpdate = async (q, u) => {
    const i = reviewDocs.findIndex((d) => matches(d, q));
    if (i < 0) return null;
    reviewDocs[i] = { ...reviewDocs[i], ...(u.$set || {}) };
    return new Review(reviewDocs[i]).toJSON();
  };
  Review.findOneAndDelete = async (q) => {
    const i = reviewDocs.findIndex((d) => matches(d, q));
    if (i < 0) return null;
    const [removed] = reviewDocs.splice(i, 1);
    reviewDocs = reviewDocs.filter((r) => String(r._id) !== String(removed._id));
    return new Review(removed).toJSON();
  };

  AdminNotification.find = (q = {}) => wrapList(adminNotifDocs.filter((d) => matches(d, q)));
  AdminNotification.findOne = async (q = {}) => adminNotifDocs.find((d) => matches(d, q)) || null;
  AdminNotification.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...payload };
    adminNotifDocs.push(doc);
    return doc;
  };
  AdminNotification.updateMany = async (q = {}, u = {}) => {
    for (let i = 0; i < adminNotifDocs.length; i += 1) {
      if (matches(adminNotifDocs[i], q)) adminNotifDocs[i] = { ...adminNotifDocs[i], ...(u.$set || {}) };
    }
  };
  AdminNotification.countDocuments = async (q = {}) => adminNotifDocs.filter((d) => matches(d, q)).length;

  Package.findOne = async (q = {}) => {
    const f = pkgDocs.find((d) => matches(d, q));
    return f ? new Package(f).toJSON() : null;
  };
  Vehicle.find = (q = {}) => ({ sort: async () => vehDocs.filter((d) => matches(d, q)).map((d) => new Vehicle(d).toJSON()) });
  Route.findOne = async (q = {}) => {
    const f = rtDocs.find((d) => matches(d, q));
    return f ? new Route(f).toJSON() : null;
  };
  PricingConfig.findOne = async () => pricingConfigSeed[0];

  const server = http.createServer(createApp({ enableRateLimit: false }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const adminToken = jwt.sign({ id: '65a000000000000000009999', role: 'admin', email: 'admin@sawariya.test' }, process.env.JWT_SECRET);

  try {
    // 1. POST /api/auth/register ALWAYS assigns role: 'customer' even if client passes role: 'admin'
    const reg1Res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Priya Guest',
        email: 'priya@example.com',
        phone: '+91 9811122233',
        password: 'Password123!',
        role: 'admin' // privilege escalation attempt
      })
    });
    const reg1 = await reg1Res.json();
    assert.equal(reg1Res.status, 201);
    assert.equal(reg1.data.user.role, 'customer');
    assert.equal(reg1.data.user.passwordHash, undefined);
    assert.ok(reg1.data.token);
    const token1 = reg1.data.token;

    // Duplicate email -> 409
    const dupRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Priya 2', email: 'priya@example.com', password: 'Password123!' })
    });
    assert.equal(dupRes.status, 409);

    // Login & GET /api/auth/me
    const badLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'priya@example.com', password: 'wrong' })
    });
    assert.equal(badLoginRes.status, 401);

    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'priya@example.com', password: 'Password123!' })
    });
    const loginJson = await loginRes.json();
    assert.equal(loginRes.status, 200);
    assert.equal(loginJson.data.user.passwordHash, undefined);

    const meRes = await fetch(`${baseUrl}/auth/me`, { headers: { Authorization: `Bearer ${token1}` } });
    const meJson = await meRes.json();
    assert.equal(meRes.status, 200);
    assert.equal(meJson.data.user.email, 'priya@example.com');
    assert.equal(meJson.data.user.passwordHash, undefined);

    // Second customer for ownership isolation test
    const reg2Res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Other Guest', email: 'other@example.com', password: 'Password123!' })
    });
    const token2 = (await reg2Res.json()).data.token;

    // 2. Inquiry creation + admin PATCH/DELETE
    const inqRes = await fetch(`${baseUrl}/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        name: 'Priya Guest',
        phone: '+91 9811122233',
        serviceCategory: 'General Contact',
        message: 'Need heritage driver',
        status: 'Confirmed' // spoof attempt
      })
    });
    const inqJson = await inqRes.json();
    assert.equal(inqRes.status, 201);
    assert.equal(inqJson.data.inquiry.status, 'Inquiry Received');
    assert.ok(inqJson.data.inquiry.referenceId.startsWith('STT-INQ-'));

    const adminInqPatch = await fetch(`${baseUrl}/admin/inquiries/${inqJson.data.inquiry._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'Quotation Sent' })
    });
    assert.equal(adminInqPatch.status, 200);
    assert.equal((await adminInqPatch.json()).data.inquiry.status, 'Quotation Sent');

    // 3. Bookings: POST (server pricing), GET /my, GET /:id (RBAC), PATCH /:id/cancel (owner-only), Admin PATCH
    const bkRes = await fetch(`${baseUrl}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        bookingType: 'package',
        packageSlug: 'golden-triangle-classic',
        finalAmountINR: 1, // tampered amount must be ignored
        bookingStatus: 'Confirmed' // must stay Pending Confirmation
      })
    });
    const bkJson = await bkRes.json();
    assert.equal(bkRes.status, 201);
    assert.equal(bkJson.data.booking.finalAmountINR, 26000);
    assert.equal(bkJson.data.booking.bookingStatus, 'Pending Confirmation');
    assert.ok(bkJson.data.booking.bookingNumber.startsWith('STT-BK-'));

    const myBookingsRes = await fetch(`${baseUrl}/bookings/my`, { headers: { Authorization: `Bearer ${token1}` } });
    assert.equal((await myBookingsRes.json()).data.items.length, 1);

    const bookingId = bkJson.data.booking._id;
    // Other user cannot view or cancel
    assert.equal((await fetch(`${baseUrl}/bookings/${bookingId}`, { headers: { Authorization: `Bearer ${token2}` } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/bookings/${bookingId}/cancel`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token2}` }, body: '{}' })).status, 403);
    // Even admin cannot hit customer owner-only cancel route for another user's booking -> must use /api/admin/bookings/:id
    assert.equal((await fetch(`${baseUrl}/bookings/${bookingId}/cancel`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` }, body: '{}' })).status, 403);

    // Owner cancels cleanly
    const ownerCancel = await fetch(`${baseUrl}/bookings/${bookingId}/cancel`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({ reason: 'Dates shifted' })
    });
    assert.equal(ownerCancel.status, 200);
    assert.equal((await ownerCancel.json()).data.booking.bookingStatus, 'Cancelled');

    // Tiered package booking uses server-side tier tariff & validates invalid tier
    const tierBkRes = await fetch(`${baseUrl}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token2}` },
      body: JSON.stringify({
        bookingType: 'package',
        packageSlug: 'classic-golden-triangle-private-tour',
        packageTier: 'superior',
        finalAmountINR: 100
      })
    });
    const tierBkJson = await tierBkRes.json();
    assert.equal(tierBkRes.status, 201);
    assert.equal(tierBkJson.data.booking.finalAmountINR, 45000);
    assert.equal(tierBkJson.data.booking.pricingBreakdown.packageTier, 'Superior');

    const badTierRes = await fetch(`${baseUrl}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token2}` },
      body: JSON.stringify({
        bookingType: 'package',
        packageSlug: 'classic-golden-triangle-private-tour',
        packageTier: 'nonexistent-tier'
      })
    });
    assert.equal(badTierRes.status, 400);

    // 4. Reviews: GET approved-only, POST pending moderation, Admin approve & delete
    const pubReviews1 = await fetch(`${baseUrl}/reviews`);
    assert.equal((await pubReviews1.json()).data.items.length, 15);

    const postRevRes = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        customerName: 'Priya Guest',
        rating: 5,
        reviewText: 'Wonderful Golden Triangle chauffeur trip!',
        approved: true // spoof attempt
      })
    });
    const postRev = await postRevRes.json();
    assert.equal(postRevRes.status, 201);
    assert.equal(postRev.data.review.approved, false);

    // Still only 15 public approved reviews until admin approves
    const pubReviews2 = await fetch(`${baseUrl}/reviews`);
    assert.equal((await pubReviews2.json()).data.items.length, 15);

    const approveRes = await fetch(`${baseUrl}/admin/reviews/${postRev.data.review._id}/approve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ approved: true })
    });
    assert.equal(approveRes.status, 200);

    const pubReviews3 = await fetch(`${baseUrl}/reviews`);
    assert.equal((await pubReviews3.json()).data.items.length, 16);

    const delRev = await fetch(`${baseUrl}/admin/reviews/${postRev.data.review._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(delRev.status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    User.findOne = orig.uFindOne; User.findById = orig.uFindById; User.create = orig.uCreate;
    Inquiry.find = orig.iFind; Inquiry.create = orig.iCreate; Inquiry.findOneAndUpdate = orig.iUpdate; Inquiry.findOneAndDelete = orig.iDelete;
    Booking.find = orig.bFind; Booking.findOne = orig.bFindOne; Booking.create = orig.bCreate; Booking.findOneAndUpdate = orig.bUpdate; Booking.findOneAndDelete = orig.bDelete;
    Review.find = orig.rFind; Review.findOne = orig.rFindOne; Review.create = orig.rCreate; Review.findOneAndUpdate = orig.rUpdate; Review.findOneAndDelete = orig.rDelete;
    AdminNotification.find = orig.anFind; AdminNotification.findOne = orig.anFindOne; AdminNotification.create = orig.anCreate; AdminNotification.updateMany = orig.anUpdateMany; AdminNotification.countDocuments = orig.anCount;
    Package.findOne = orig.pFindOne; Vehicle.find = orig.vFind; Route.findOne = orig.rtFindOne; PricingConfig.findOne = orig.cfgFindOne;
    if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = origJwtSecret;
  }
});
