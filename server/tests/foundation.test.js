const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

const { validateMongoUri, maskMongoUri, resolveDbName } = require('../config/db');
const { normalizeError, errorHandler } = require('../middleware/errorHandler');
const { validateFields } = require('../middleware/validate');
const { toSlug } = require('../utils/slugify');
const { loadFrontendModule } = require('../scripts/lib/datasetLoader');
const { runDatasetSeed, parseCliFlags } = require('../scripts/lib/migrationRunner');
const { Package, User, Vehicle, Inquiry } = require('../models');
const { createApp, parseAllowedOrigins } = require('../server');
const { validateAdminEnv } = require('../scripts/seeds/seedAdmin');
const { upsertBySlug } = require('../scripts/seeds/seedHelper');

test('db helpers mask credentials and reject missing/malformed URIs', () => {
  assert.equal(
    maskMongoUri('mongodb+srv://rohit:SuperSecret123@cluster0.mongodb.net/sawariya'),
    'mongodb+srv://***:***@cluster0.mongodb.net/sawariya'
  );
  assert.equal(maskMongoUri(''), '<empty>');

  assert.throws(() => validateMongoUri(''), /required/i);
  assert.throws(() => validateMongoUri('http://localhost:27017/db'), /must start with/i);
  assert.throws(() => validateMongoUri('mongodb+srv://user:<password>@cluster0.mongodb.net/db'), /placeholder/i);
  assert.equal(
    validateMongoUri('  mongodb://127.0.0.1:27017/sawariya  '),
    'mongodb://127.0.0.1:27017/sawariya'
  );
  assert.equal(resolveDbName('mongodb+srv://user:pass@cluster.net/?retryWrites=true'), 'sawariya_tours');
  assert.equal(resolveDbName('mongodb+srv://user:pass@cluster.net/test?retryWrites=true'), 'sawariya_tours');
  assert.equal(resolveDbName('mongodb+srv://user:pass@cluster.net/sawariya_tours'), 'sawariya_tours');
});

test('toSlug normalizes names cleanly', () => {
  assert.equal(toSlug('Delhi & UP Heritage!'), 'delhi-and-up-heritage');
  assert.equal(toSlug('  Toyota Innova Crysta  '), 'toyota-innova-crysta');
});

test('validateFields checks required fields, types, ranges, and strips unknown fields', () => {
  const schema = {
    name: { type: 'string', required: true, min: 2, max: 40 },
    phone: { type: 'phone', required: true },
    days: { type: 'integer', coerce: true, min: 1, max: 30, default: 1 },
    price: { type: 'number', min: 0 }
  };

  const invalid = validateFields({ name: 'A', phone: 'bad', days: '0', price: -10, role: 'admin' }, schema);
  assert.equal(invalid.valid, false);
  assert.equal(invalid.errors.length, 4);

  const phoneLetter = validateFields({ name: 'Aarav', phone: '987654321a' }, schema);
  assert.equal(phoneLetter.valid, false);
  const phoneShort = validateFields({ name: 'Aarav', phone: '987654321' }, schema);
  assert.equal(phoneShort.valid, false);
  const phoneLong = validateFields({ name: 'Aarav', phone: '98765432101' }, schema);
  assert.equal(phoneLong.valid, false);
  const phonePlainTen = validateFields({ name: 'Aarav', phone: '9876543210' }, schema);
  assert.equal(phonePlainTen.valid, true);

  const phoneUkIntl = validateFields({ name: 'Oliver', phone: '+44 7700 900123' }, schema);
  assert.equal(phoneUkIntl.valid, true);

  const phoneUsIntl = validateFields({ name: 'claire', phone: '+1 212 555 0198' }, schema);
  assert.equal(phoneUsIntl.valid, true);

  const phoneTooShortIntl = validateFields({ name: 'Liam', phone: '+44 123' }, schema);
  assert.equal(phoneTooShortIntl.valid, false);

  const valid = validateFields({ name: '  Aarav  ', phone: '+91 9876543210', days: '5', injected: true }, schema);
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.data, { name: 'Aarav', phone: '+91 9876543210', days: 5 });
});

test('normalizeError and errorHandler return clean codes and never leak Mongo credentials', () => {
  const dupErr = new Error('E11000 duplicate key');
  dupErr.code = 11000;
  dupErr.keyPattern = { slug: 1 };
  assert.equal(normalizeError(dupErr).statusCode, 409);
  assert.equal(normalizeError(dupErr).code, 'DUPLICATE_RECORD');

  const castErr = new mongoose.Error.CastError('ObjectId', 'bad-id', '_id');
  assert.equal(normalizeError(castErr).statusCode, 400);
  assert.equal(normalizeError(castErr).code, 'CAST_ERROR');

  const secretCrash = new Error('Failed connecting to mongodb+srv://admin:SecretPass@cluster.net/prod');
  let capturedStatus = null;
  let capturedJson = null;
  const mockRes = {
    status(code) { capturedStatus = code; return this; },
    json(payload) { capturedJson = payload; return this; }
  };
  const origError = console.error;
  console.error = () => {};
  try {
    errorHandler(secretCrash, {}, mockRes, () => {});
  } finally {
    console.error = origError;
  }
  assert.equal(capturedStatus, 500);
  assert.equal(capturedJson.success, false);
  assert.equal(capturedJson.error, 'Internal server error.');
  assert.ok(!JSON.stringify(capturedJson).includes('SecretPass'));
});

test('datasetLoader safely loads ESM datasets from client/src and blocks traversal', async () => {
  const catalog = await loadFrontendModule('data/catalog.js');
  assert.ok(Array.isArray(catalog.FAQS) && catalog.FAQS.length >= 8);

  const brand = await loadFrontendModule('data/brand.js');
  assert.equal(brand.FOUNDER_PROFILE.name, 'Rohit Sawariya');

  await assert.rejects(() => loadFrontendModule('../../server/server.js'), /outside client\/src/i);
});

test('migrationRunner supports dry-run, idempotent upsert preserving admin edits, forceUpdate, and validation', async () => {
  assert.deepEqual(parseCliFlags(['--dry-run', '--only=packages,vehicles']), {
    dryRun: true,
    forceUpdate: false,
    only: ['packages', 'vehicles']
  });

  // In-memory Mongoose-compatible fake model to verify seed runner semantics deterministically
  const store = new Map();
  class FakePackageModel {
    constructor(doc) {
      this._doc = new Package(doc);
    }
    validateSync() {
      return this._doc.validateSync();
    }
    static findOne(filter) {
      return {
        lean: async () => store.get(filter.slug) || null
      };
    }
    static async updateOne(filter, update, options = {}) {
      const existing = store.get(filter.slug);
      if (!existing) {
        if (!options.upsert) return { upsertedCount: 0, modifiedCount: 0 };
        const inserted = update.$setOnInsert || update.$set || {};
        store.set(filter.slug, { ...inserted });
        return { upsertedCount: 1, modifiedCount: 0 };
      }
      if (update.$set) {
        const next = { ...existing, ...update.$set };
        const changed = JSON.stringify(existing) !== JSON.stringify(next);
        store.set(filter.slug, next);
        return { upsertedCount: 0, modifiedCount: changed ? 1 : 0 };
      }
      return { upsertedCount: 0, modifiedCount: 0 };
    }
  }

  const sampleItems = [
    { slug: 'golden-triangle', title: 'Golden Triangle', priceINR: 18500 },
    { slug: 'jaipur-day', title: 'Jaipur Sightseeing', priceINR: 2800 }
  ];

  // 1. Dry-run should simulate inserts without mutating store
  const dry = await runDatasetSeed({
    name: 'packages',
    items: sampleItems,
    Model: FakePackageModel,
    getFilter: (doc) => ({ slug: doc.slug }),
    dryRun: true
  });
  assert.equal(dry.inserted, 2);
  assert.equal(dry.failed, 0);
  assert.equal(store.size, 0);

  // 2. First apply inserts both
  const first = await runDatasetSeed({
    name: 'packages',
    items: sampleItems,
    Model: FakePackageModel,
    getFilter: (doc) => ({ slug: doc.slug })
  });
  assert.equal(first.inserted, 2);
  assert.equal(store.size, 2);

  // Simulate admin customizing price in MongoDB directly
  store.get('golden-triangle').priceINR = 21000;

  // 3. Repeat routine seed preserves admin edit and reports skipped=2, inserted=0, updated=0
  const repeat = await runDatasetSeed({
    name: 'packages',
    items: sampleItems,
    Model: FakePackageModel,
    getFilter: (doc) => ({ slug: doc.slug })
  });
  assert.equal(repeat.inserted, 0);
  assert.equal(repeat.updated, 0);
  assert.equal(repeat.skipped, 2);
  assert.equal(store.get('golden-triangle').priceINR, 21000);

  // 4. Explicit --force-update updates changed record
  const forced = await runDatasetSeed({
    name: 'packages',
    items: sampleItems,
    Model: FakePackageModel,
    getFilter: (doc) => ({ slug: doc.slug }),
    forceUpdate: true
  });
  assert.equal(forced.updated, 1);
  assert.equal(forced.skipped, 1);
  assert.equal(store.get('golden-triangle').priceINR, 18500);

  // 5. Validation + duplicate source slug failure accounting
  const withErrors = await runDatasetSeed({
    name: 'packages',
    items: [
      { slug: 'missing-title', priceINR: 1000 },
      { slug: 'golden-triangle', title: 'Dup 1', priceINR: 5000 },
      { slug: 'golden-triangle', title: 'Dup 2', priceINR: 5000 }
    ],
    Model: FakePackageModel,
    getFilter: (doc) => ({ slug: doc.slug })
  });
  assert.equal(withErrors.failed, 2); // missing required title + duplicate source slug
});

test('HTTP validation, 404, auth, and malformed JSON error responses', async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(typeof health.db, 'string');
    assert.equal(typeof health.database, 'string');

    const badInquiryRes = await fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', phone: '123', email: 'not-an-email' })
    });
    assert.equal(badInquiryRes.status, 400);
    const badInquiry = await badInquiryRes.json();
    assert.equal(badInquiry.success, false);
    assert.equal(badInquiry.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(badInquiry.details) && badInquiry.details.length === 3);

    const badEstimateRes = await fetch(`${baseUrl}/api/pricing/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ distanceKm: -50, days: 0 })
    });
    assert.equal(badEstimateRes.status, 400);

    const okEstimateRes = await fetch(`${baseUrl}/api/pricing/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ distanceKm: 240, days: 1, vehicle: 'Toyota Etios' })
    });
    assert.equal(okEstimateRes.status, 200);
    const okEstimate = await okEstimateRes.json();
    assert.ok(okEstimate.estimatedTotalINR > 0);

    const unauthRes = await fetch(`${baseUrl}/api/inquiries`);
    assert.equal(unauthRes.status, 401);
    const unauth = await unauthRes.json();
    assert.equal(unauth.code, 'UNAUTHORIZED');

    const malformedRes = await fetch(`${baseUrl}/api/pricing/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json'
    });
    assert.equal(malformedRes.status, 400);
    const malformed = await malformedRes.json();
    assert.equal(malformed.code, 'INVALID_JSON');

    const notFoundRes = await fetch(`${baseUrl}/api/non-existent-endpoint`);
    assert.equal(notFoundRes.status, 404);
    const notFound = await notFoundRes.json();
    assert.equal(notFound.code, 'ROUTE_NOT_FOUND');
    assert.equal(notFound.success, false);
    assert.equal(notFound.data, null);
    assert.equal(typeof notFound.message, 'string');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('CORS strict allowlist supports comma-separated origins & blocks unlisted origins', async () => {
  assert.deepEqual(
    parseAllowedOrigins('http://localhost:5173, https://sawariya.vercel.app/', 'production'),
    ['http://localhost:5173', 'https://sawariya.vercel.app']
  );
  assert.deepEqual(
    parseAllowedOrigins('', 'production'),
    ['https://sawariya-tours-travels.vercel.app', 'http://localhost:5173']
  );
  const devMerged = parseAllowedOrigins('https://sawariya-tours-travels.vercel.app/', 'development');
  assert.ok(devMerged.includes('https://sawariya-tours-travels.vercel.app'));
  assert.ok(devMerged.includes('http://localhost:5173'));

  const app = createApp({
    clientOrigin: 'http://localhost:5173,https://sawariya-tours-travels.vercel.app',
    nodeEnv: 'production'
  });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const preflightRes = await fetch(`${baseUrl}/api/vehicles`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://sawariya-tours-travels.vercel.app',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'Content-Type, Authorization'
      }
    });
    assert.equal(preflightRes.status, 204);
    assert.equal(preflightRes.headers.get('access-control-allow-origin'), 'https://sawariya-tours-travels.vercel.app');

    const allowedRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://sawariya-tours-travels.vercel.app' }
    });
    assert.equal(allowedRes.status, 200);
    assert.equal(allowedRes.headers.get('access-control-allow-origin'), 'https://sawariya-tours-travels.vercel.app');
    assert.equal(allowedRes.headers.get('x-robots-tag'), 'noindex, nofollow');
    const health = await allowedRes.json();
    assert.equal(health.success, true);
    assert.equal(health.error, null);
    assert.equal(health.data.status, 'ok');

    const blockedRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil.example.com' }
    });
    assert.equal(blockedRes.status, 403);
    const blocked = await blockedRes.json();
    assert.equal(blocked.code, 'CORS_FORBIDDEN');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('split models re-export cleanly and seedAdmin validates env vars', () => {
  assert.ok(User && Vehicle && Package && Inquiry);
  assert.equal(typeof upsertBySlug, 'function');

  assert.throws(() => validateAdminEnv({ ADMIN_EMAIL: 'bad', ADMIN_PASSWORD: 'secret' }), /ADMIN_EMAIL/i);
  assert.throws(() => validateAdminEnv({ ADMIN_EMAIL: 'admin@test.com', ADMIN_PASSWORD: '123' }), /at least 8/i);
  assert.deepEqual(
    validateAdminEnv({ ADMIN_NAME: 'Admin', ADMIN_EMAIL: ' Admin@Test.com ', ADMIN_PASSWORD: 'StrongPassword123' }),
    { name: 'Admin', email: 'admin@test.com', password: 'StrongPassword123' }
  );
});
