const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const { State, City } = require('../models');
const { seedDestinations, statesSeed, citiesSeed } = require('../scripts/seeds/seedDestinations');
const { runDatasetSeed } = require('../scripts/lib/migrationRunner');
const { createApp } = require('../server');

function createSeedHarness() {
  const stateStore = new Map();
  const cityStore = new Map();

  const wrapQuery = (RealModel, doc) => {
    const wrapped = doc ? new RealModel(doc).toJSON() : null;
    return {
      lean: async () => (doc ? { ...doc } : null),
      then: (resolve, reject) => Promise.resolve(wrapped).then(resolve, reject)
    };
  };

  class FakeState {
    constructor(doc) {
      this._real = new State(doc);
      Object.assign(this, doc);
    }
    validateSync() {
      return this._real.validateSync();
    }
    static find(filter = {}) {
      const slugs = filter?.slug?.$in;
      const docs = Array.from(stateStore.values()).filter((d) => !slugs || slugs.includes(d.slug));
      return {
        lean: async () => docs.map((d) => ({ ...d })),
        sort: async () => docs.map((d) => new State(d).toJSON()),
        then: (resolve, reject) => Promise.resolve(docs.map((d) => new State(d).toJSON())).then(resolve, reject)
      };
    }
    static findOne(filter = {}) {
      const target = filter.slug ? stateStore.get(filter.slug) : null;
      return wrapQuery(State, target);
    }
    static async updateOne(filter, update, options = {}) {
      const key = filter.slug;
      const existing = stateStore.get(key);
      if (!existing) {
        if (!options.upsert) return { upsertedCount: 0, modifiedCount: 0 };
        const inserted = {
          _id: new mongoose.Types.ObjectId(),
          ...(update.$setOnInsert || update.$set || {})
        };
        stateStore.set(key, inserted);
        return { upsertedCount: 1, modifiedCount: 0 };
      }
      if (update.$set) {
        const next = { ...existing, ...update.$set };
        const changed = JSON.stringify(existing) !== JSON.stringify(next);
        stateStore.set(key, next);
        return { upsertedCount: 0, modifiedCount: changed ? 1 : 0 };
      }
      return { upsertedCount: 0, modifiedCount: 0 };
    }
  }

  class FakeCity {
    constructor(doc) {
      this._real = new City(doc);
      Object.assign(this, doc);
    }
    validateSync() {
      return this._real.validateSync();
    }
    static findOne(filter = {}) {
      const key = `${filter.stateSlug}:${filter.slug}`;
      const target = cityStore.get(key) || null;
      return wrapQuery(City, target);
    }
    static async updateOne(filter, update, options = {}) {
      const key = `${filter.stateSlug}:${filter.slug}`;
      const existing = cityStore.get(key);
      if (!existing) {
        if (!options.upsert) return { upsertedCount: 0, modifiedCount: 0 };
        const inserted = {
          _id: new mongoose.Types.ObjectId(),
          ...(update.$setOnInsert || update.$set || {})
        };
        cityStore.set(key, inserted);
        return { upsertedCount: 1, modifiedCount: 0 };
      }
      if (update.$set) {
        const next = { ...existing, ...update.$set };
        const changed = JSON.stringify(existing) !== JSON.stringify(next);
        cityStore.set(key, next);
        return { upsertedCount: 0, modifiedCount: changed ? 1 : 0 };
      }
      return { upsertedCount: 0, modifiedCount: 0 };
    }
  }

  return { FakeState, FakeCity, stateStore, cityStore };
}

test('State & City seed snapshots contain expected counts and valid Mongoose schemas', () => {
  assert.equal(statesSeed.length, 8);
  assert.equal(statesSeed.filter((s) => s.showInExplore !== false).length, 7);
  assert.equal(statesSeed.filter((s) => s.showInRideBooking !== false).length, 7);
  assert.equal(citiesSeed.length, 24);

  const placeholderStateId = new mongoose.Types.ObjectId();
  for (const s of statesSeed) {
    assert.ok(s.slug && s.name && s.heroImage);
    assert.ok(Array.isArray(s.highlights) && s.highlights.length >= 1);
    assert.ok(Array.isArray(s.heroSlides) && s.heroSlides.length >= 1);
    assert.equal(new State(s).validateSync(), undefined);
  }

  for (const c of citiesSeed) {
    assert.ok(c.slug && c.stateSlug && c.name && c.image);
    assert.ok(Array.isArray(c.attractions) && c.attractions.length >= 1);
    assert.equal(new City({ ...c, stateId: placeholderStateId }).validateSync(), undefined);
  }
});

test('Destination seeders run idempotently, link stateId, and preserve admin edits', async () => {
  const { FakeState, FakeCity, stateStore, cityStore } = createSeedHarness();

  const origStateMethods = { find: State.find, findOne: State.findOne, updateOne: State.updateOne };
  const origCityMethods = { findOne: City.findOne, updateOne: City.updateOne };

  State.find = FakeState.find;
  State.findOne = FakeState.findOne;
  State.updateOne = FakeState.updateOne;
  City.findOne = FakeCity.findOne;
  City.updateOne = FakeCity.updateOne;

  try {
    const dryRun = await seedDestinations({ dryRun: true });
    assert.equal(dryRun.statesSummary.inserted, 8);
    assert.equal(dryRun.citiesSummary.inserted, 24);
    assert.equal(stateStore.size, 0);
    assert.equal(cityStore.size, 0);

    const firstRun = await seedDestinations({ dryRun: false });
    assert.equal(firstRun.statesSummary.inserted, 8);
    assert.equal(firstRun.citiesSummary.inserted, 24);
    assert.equal(stateStore.size, 8);
    assert.equal(cityStore.size, 24);

    // Verify resolved stateId links City -> State
    const jaipur = cityStore.get('rajasthan:jaipur');
    const rajasthan = stateStore.get('rajasthan');
    assert.ok(jaipur && rajasthan);
    assert.equal(String(jaipur.stateId), String(rajasthan._id));

    // Simulate admin edit in DB
    rajasthan.tagline = 'Admin Customized Royal Rajasthan Tagline';
    jaipur.subtitle = 'Admin Pink City Tagline';

    const secondRun = await seedDestinations({ dryRun: false });
    assert.equal(secondRun.statesSummary.inserted, 0);
    assert.equal(secondRun.statesSummary.skipped, 8);
    assert.equal(secondRun.citiesSummary.inserted, 0);
    assert.equal(secondRun.citiesSummary.skipped, 24);
    assert.equal(stateStore.get('rajasthan').tagline, 'Admin Customized Royal Rajasthan Tagline');
    assert.equal(cityStore.get('rajasthan:jaipur').subtitle, 'Admin Pink City Tagline');
  } finally {
    Object.assign(State, origStateMethods);
    Object.assign(City, origCityMethods);
  }
});

test('Destination public GET and Admin CRUD endpoints enforce RBAC and resolve jaipur alias', async () => {
  const origJwtSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-for-destination-routes';

  const origState = {
    find: State.find,
    findOne: State.findOne,
    findById: State.findById,
    create: State.create,
    findOneAndUpdate: State.findOneAndUpdate,
    findOneAndDelete: State.findOneAndDelete
  };
  const origCity = {
    find: City.find,
    findOne: City.findOne,
    create: City.create,
    findOneAndUpdate: City.findOneAndUpdate,
    findOneAndDelete: City.findOneAndDelete,
    updateMany: City.updateMany,
    deleteMany: City.deleteMany
  };

  let stateDocs = statesSeed.map((s) => ({ _id: new mongoose.Types.ObjectId(), ...s }));
  const stateBySlug = new Map(stateDocs.map((s) => [s.slug, s]));
  let cityDocs = citiesSeed.map((c) => ({
    _id: new mongoose.Types.ObjectId(),
    stateId: stateBySlug.get(c.stateSlug)._id,
    ...c
  }));

  const matchesQuery = (doc, query = {}) => {
    for (const [k, v] of Object.entries(query)) {
      if (k === '$or') {
        if (!v.some((sub) => matchesQuery(doc, sub))) return false;
        continue;
      }
      if (k === '_id' || k === 'stateId') {
        if (String(doc[k]) !== String(v)) return false;
        continue;
      }
      if (doc[k] !== v) return false;
    }
    return true;
  };

  State.find = (q = {}) => ({
    sort: async () => stateDocs.filter((d) => matchesQuery(d, q)).map((d) => new State(d).toJSON())
  });
  State.findOne = async (q = {}) => {
    const found = stateDocs.find((d) => matchesQuery(d, q));
    return found ? new State(found).toJSON() : null;
  };
  State.findById = async (id) => {
    const found = stateDocs.find((d) => String(d._id) === String(id));
    return found ? new State(found).toJSON() : null;
  };
  State.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...payload };
    stateDocs.push(doc);
    return new State(doc).toJSON();
  };
  State.findOneAndUpdate = async (q, u) => {
    const idx = stateDocs.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    stateDocs[idx] = { ...stateDocs[idx], ...(u.$set || {}) };
    return new State(stateDocs[idx]).toJSON();
  };
  State.findOneAndDelete = async (q) => {
    const idx = stateDocs.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    const [removed] = stateDocs.splice(idx, 1);
    return new State(removed).toJSON();
  };

  City.find = (q = {}) => ({
    sort: async () => cityDocs.filter((d) => matchesQuery(d, q)).map((d) => new City(d).toJSON())
  });
  City.findOne = async (q = {}) => {
    const found = cityDocs.find((d) => matchesQuery(d, q));
    return found ? new City(found).toJSON() : null;
  };
  City.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...payload };
    cityDocs.push(doc);
    return new City(doc).toJSON();
  };
  City.findOneAndUpdate = async (q, u) => {
    const idx = cityDocs.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    cityDocs[idx] = { ...cityDocs[idx], ...(u.$set || {}) };
    return new City(cityDocs[idx]).toJSON();
  };
  City.findOneAndDelete = async (q) => {
    const idx = cityDocs.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    const [removed] = cityDocs.splice(idx, 1);
    return new City(removed).toJSON();
  };
  City.updateMany = async (q, u) => {
    let modifiedCount = 0;
    for (let i = 0; i < cityDocs.length; i += 1) {
      if (matchesQuery(cityDocs[i], q)) {
        cityDocs[i] = { ...cityDocs[i], ...(u.$set || {}) };
        modifiedCount += 1;
      }
    }
    return { modifiedCount };
  };
  City.deleteMany = async (q) => {
    const before = cityDocs.length;
    cityDocs = cityDocs.filter((d) => !matchesQuery(d, q));
    return { deletedCount: before - cityDocs.length };
  };

  const server = http.createServer(createApp({ enableRateLimit: false }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const adminToken = jwt.sign(
    { id: 'admin-1', role: 'admin', email: 'admin@sawariya.test' },
    process.env.JWT_SECRET
  );
  const customerToken = jwt.sign(
    { id: 'cust-1', role: 'customer', email: 'user@sawariya.test' },
    process.env.JWT_SECRET
  );

  try {
    // 1. GET /api/destinations/states
    const statesRes = await fetch(`${baseUrl}/destinations/states`);
    const statesJson = await statesRes.json();
    assert.equal(statesRes.status, 200);
    assert.equal(statesJson.success, true);
    assert.equal(statesJson.data.items.length, 8);
    const expectedRajCount = citiesSeed.filter((c) => c.stateSlug === 'rajasthan').length;
    const raj = statesJson.data.items.find((s) => s.slug === 'rajasthan');
    assert.equal(expectedRajCount, 9);
    assert.ok(raj && Array.isArray(raj.cities) && raj.cities.length === expectedRajCount);

    // 2. GET /api/destinations/states/jaipur (alias resolves Jaipur city from Rajasthan)
    const jaipurAliasRes = await fetch(`${baseUrl}/destinations/states/jaipur`);
    const jaipurAliasJson = await jaipurAliasRes.json();
    assert.equal(jaipurAliasRes.status, 200);
    assert.equal(jaipurAliasJson.data.state.slug, 'jaipur');
    assert.equal(jaipurAliasJson.data.state.cities.length, 1);
    assert.equal(jaipurAliasJson.data.state.cities[0].slug, 'jaipur');

    // 3. GET /api/destinations/states/rajasthan/cities/jaipur & 404 checks
    const cityRes = await fetch(`${baseUrl}/destinations/states/rajasthan/cities/jaipur`);
    const cityJson = await cityRes.json();
    assert.equal(cityRes.status, 200);
    assert.equal(cityJson.data.state.slug, 'rajasthan');
    assert.equal(cityJson.data.city.slug, 'jaipur');

    const missingRes = await fetch(`${baseUrl}/destinations/states/unknown-state`);
    assert.equal(missingRes.status, 404);

    // 4. Customer cannot POST admin destination state
    const forbidRes = await fetch(`${baseUrl}/destinations/states`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({ name: 'Madhya Pradesh' })
    });
    assert.equal(forbidRes.status, 403);

    // 5. Admin creates state + child city, updates city, deletes state (cascades city)
    const createStateRes = await fetch(`${baseUrl}/destinations/states`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: 'Uttarakhand',
        tagline: 'Himalayan rivers & shrines',
        heroImage: '/images/home/zuhkpr568u58aeewylrr.webp'
      })
    });
    const createStateJson = await createStateRes.json();
    assert.equal(createStateRes.status, 201);
    assert.equal(createStateJson.data.state.slug, 'uttarakhand');

    const createCityRes = await fetch(`${baseUrl}/destinations/cities`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: 'Rishikesh',
        stateSlug: 'uttarakhand',
        subtitle: 'Yoga Capital',
        attractions: ['Laxman Jhula', 'Triveni Ghat']
      })
    });
    const createCityJson = await createCityRes.json();
    assert.equal(createCityRes.status, 201);
    assert.equal(createCityJson.data.city.stateSlug, 'uttarakhand');

    const updateCityRes = await fetch(`${baseUrl}/destinations/cities/${createCityJson.data.city._id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({ subtitle: 'Adventure & Ganga Aarti' })
    });
    const updateCityJson = await updateCityRes.json();
    assert.equal(updateCityRes.status, 200);
    assert.equal(updateCityJson.data.city.subtitle, 'Adventure & Ganga Aarti');

    const deleteStateRes = await fetch(`${baseUrl}/destinations/states/uttarakhand`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const deleteStateJson = await deleteStateRes.json();
    assert.equal(deleteStateRes.status, 200);
    assert.equal(deleteStateJson.data.deletedCitiesCount, 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    Object.assign(State, origState);
    Object.assign(City, origCity);
    if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = origJwtSecret;
  }
});
