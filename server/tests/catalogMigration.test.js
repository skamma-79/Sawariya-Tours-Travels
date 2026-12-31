const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');

const { Vehicle, Package, Mood } = require('../models');
const { seedVehicles, vehiclesSeed } = require('../scripts/seeds/seedVehicles');
const { seedPackages, packagesSeed } = require('../scripts/seeds/seedPackages');
const { seedMoods, moodsSeed } = require('../scripts/seeds/seedMoods');
const { runDatasetSeed } = require('../scripts/lib/migrationRunner');
const { createApp } = require('../server');

function createFakeCollection(RealModel, keyField = 'slug') {
  const store = new Map();

  class FakeModel {
    constructor(doc) {
      this._real = new RealModel(doc);
      Object.assign(this, doc);
    }
    validateSync() {
      return this._real.validateSync();
    }
    static findOne(filter) {
      const target = findMatch(store, filter);
      return {
        lean: async () => (target ? { ...target } : null),
        then: (resolve, reject) => Promise.resolve(target ? wrapDoc(RealModel, target) : null).then(resolve, reject)
      };
    }
    static async updateOne(filter, update, options = {}) {
      const key = filter[keyField];
      const existing = store.get(key);
      if (!existing) {
        if (!options.upsert) return { upsertedCount: 0, modifiedCount: 0 };
        const inserted = { _id: `id-${key}`, ...(update.$setOnInsert || update.$set || {}) };
        store.set(key, inserted);
        return { upsertedCount: 1, modifiedCount: 0 };
      }
      if (update.$set) {
        const next = { ...existing, ...update.$set };
        const changed = JSON.stringify(existing) !== JSON.stringify(next);
        store.set(key, next);
        return { upsertedCount: 0, modifiedCount: changed ? 1 : 0 };
      }
      return { upsertedCount: 0, modifiedCount: 0 };
    }
  }

  return { FakeModel, store };
}

function wrapDoc(RealModel, doc) {
  const instance = new RealModel(doc);
  return instance.toJSON();
}

function findMatch(store, filter) {
  for (const doc of store.values()) {
    if (filter.slug && doc.slug === filter.slug) return doc;
    if (filter.email && doc.email === filter.email) return doc;
  }
  return null;
}

test('seed snapshots contain complete real frontend counts and valid schema shapes', () => {
  assert.equal(vehiclesSeed.length, 4);
  assert.equal(packagesSeed.length, 20);
  assert.equal(packagesSeed.filter((p) => p.isCircuit).length, 6);
  assert.equal(moodsSeed.length, 10);

  for (const v of vehiclesSeed) {
    assert.ok(v.slug && v.name && v.heroImage);
    assert.ok(Array.isArray(v.gallery) && v.gallery.length === 4);
    assert.equal(new Vehicle(v).validateSync(), undefined);
  }

  for (const p of packagesSeed) {
    assert.ok(p.slug && p.title && p.heroImage);
    assert.ok(Array.isArray(p.images) && p.images.length === 3);
    assert.ok(Array.isArray(p.moodSlugs) && p.moodSlugs.length >= 1);
    assert.equal(new Package(p).validateSync(), undefined);
  }

  for (const m of moodsSeed) {
    assert.ok(m.slug && m.name && m.image && m.icon && m.layout);
    assert.equal(new Mood(m).validateSync(), undefined);
  }
});

test('vehicles, packages, and moods seeders are idempotent and preserve admin edits', async () => {
  const { FakeModel: FakeVehicle, store: vStore } = createFakeCollection(Vehicle);
  const { FakeModel: FakePackage, store: pStore } = createFakeCollection(Package);
  const { FakeModel: FakeMood, store: mStore } = createFakeCollection(Mood);

  // Dry run leaves store untouched
  const vDry = await runDatasetSeed({ name: 'vehicles', Model: FakeVehicle, items: vehiclesSeed, getFilter: (d) => ({ slug: d.slug }), dryRun: true });
  assert.equal(vDry.inserted, 4);
  assert.equal(vDry.failed, 0);
  assert.equal(vStore.size, 0);

  // Apply all 3
  const vRes1 = await runDatasetSeed({ name: 'vehicles', Model: FakeVehicle, items: vehiclesSeed, getFilter: (d) => ({ slug: d.slug }) });
  const pRes1 = await runDatasetSeed({ name: 'packages', Model: FakePackage, items: packagesSeed, getFilter: (d) => ({ slug: d.slug }) });
  const mRes1 = await runDatasetSeed({ name: 'moods', Model: FakeMood, items: moodsSeed, getFilter: (d) => ({ slug: d.slug }) });
  assert.equal(vRes1.inserted, 4);
  assert.equal(pRes1.inserted, 20);
  assert.equal(mRes1.inserted, 10);

  // Admin edits price in DB directly
  pStore.get('golden-triangle-classic').priceINR = 22999;

  // Repeat seed skips all and keeps admin edit
  const vRes2 = await runDatasetSeed({ name: 'vehicles', Model: FakeVehicle, items: vehiclesSeed, getFilter: (d) => ({ slug: d.slug }) });
  const pRes2 = await runDatasetSeed({ name: 'packages', Model: FakePackage, items: packagesSeed, getFilter: (d) => ({ slug: d.slug }) });
  const mRes2 = await runDatasetSeed({ name: 'moods', Model: FakeMood, items: moodsSeed, getFilter: (d) => ({ slug: d.slug }) });
  assert.equal(vRes2.inserted, 0);
  assert.equal(vRes2.skipped, 4);
  assert.equal(pRes2.inserted, 0);
  assert.equal(pRes2.skipped, 20);
  assert.equal(mRes2.inserted, 0);
  assert.equal(mRes2.skipped, 10);
  assert.equal(pStore.get('golden-triangle-classic').priceINR, 22999);
});

test('Vehicle, Package (with filters + :slug), and Mood public & admin HTTP routes', async () => {
  const origJwtSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-for-catalog-routes';

  // Patch Model static query methods temporarily with deterministic in-memory arrays
  const origFind = {
    vFind: Vehicle.find,
    vFindOne: Vehicle.findOne,
    vCreate: Vehicle.create,
    vUpdate: Vehicle.findOneAndUpdate,
    vDelete: Vehicle.findOneAndDelete,
    pFind: Package.find,
    pFindOne: Package.findOne,
    pCreate: Package.create,
    pUpdate: Package.findOneAndUpdate,
    pDelete: Package.findOneAndDelete,
    mFind: Mood.find,
    mFindOne: Mood.findOne,
    mCreate: Mood.create,
    mUpdate: Mood.findOneAndUpdate,
    mDelete: Mood.findOneAndDelete
  };

  let vList = vehiclesSeed.map((d, i) => ({ _id: `65a00000000000000000010${i}`, ...d }));
  let pList = packagesSeed.map((d, i) => ({ _id: `65a0000000000000000002${String(i).padStart(2, '0')}`, ...d }));
  let mList = moodsSeed.map((d, i) => ({ _id: `65a0000000000000000003${String(i).padStart(2, '0')}`, ...d }));

  const matchesQuery = (doc, query = {}) => {
    for (const [k, v] of Object.entries(query)) {
      if (k === '$or') {
        if (!v.some((sub) => matchesQuery(doc, sub))) return false;
        continue;
      }
      if (k === '$and') {
        if (!v.every((sub) => matchesQuery(doc, sub))) return false;
        continue;
      }
      if (v instanceof RegExp) {
        const val = doc[k];
        if (Array.isArray(val)) {
          if (!val.some((el) => v.test(String(el)))) return false;
        } else if (!v.test(String(val || ''))) {
          return false;
        }
        continue;
      }
      if (v && typeof v === 'object' && '$lte' in v) {
        if (!(Number(doc[k]) <= v.$lte)) return false;
        continue;
      }
      if (Array.isArray(doc[k])) {
        if (!doc[k].includes(v)) return false;
        continue;
      }
      if (doc[k] !== v) return false;
    }
    return true;
  };

  Vehicle.find = (q) => ({ sort: async () => vList.filter((d) => matchesQuery(d, q)).map((d) => new Vehicle(d).toJSON()) });
  Vehicle.findOne = async (q) => {
    const found = vList.find((d) => matchesQuery(d, q));
    return found ? new Vehicle(found).toJSON() : null;
  };
  Vehicle.create = async (doc) => {
    const created = { _id: '65a000000000000000000199', ...doc };
    vList.push(created);
    return new Vehicle(created).toJSON();
  };
  Vehicle.findOneAndUpdate = async (q, u) => {
    const idx = vList.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    if (u.$set) {
      for (const [k, val] of Object.entries(u.$set)) {
        if (k.startsWith('pricing.')) vList[idx].pricing[k.slice(8)] = val;
        else if (k.startsWith('specs.')) vList[idx].specs[k.slice(6)] = val;
        else vList[idx][k] = val;
      }
    }
    return new Vehicle(vList[idx]).toJSON();
  };
  Vehicle.findOneAndDelete = async (q) => {
    const idx = vList.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    const [removed] = vList.splice(idx, 1);
    return removed;
  };

  Package.find = (q) => ({ sort: async () => pList.filter((d) => matchesQuery(d, q)) });
  Package.findOne = async (q) => pList.find((d) => matchesQuery(d, q)) || null;
  Package.create = async (doc) => {
    const created = { _id: '65a000000000000000000299', ...doc };
    pList.push(created);
    return created;
  };
  Package.findOneAndUpdate = async (q, u) => {
    const idx = pList.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    pList[idx] = { ...pList[idx], ...(u.$set || {}) };
    return pList[idx];
  };
  Package.findOneAndDelete = async (q) => {
    const idx = pList.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    const [removed] = pList.splice(idx, 1);
    return removed;
  };

  Mood.find = (q) => ({ sort: async () => mList.filter((d) => matchesQuery(d, q)) });
  Mood.findOne = async (q) => mList.find((d) => matchesQuery(d, q)) || null;
  Mood.create = async (doc) => {
    const created = { _id: '65a000000000000000000399', ...doc };
    mList.push(created);
    return created;
  };
  Mood.findOneAndUpdate = async (q, u) => {
    const idx = mList.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    mList[idx] = { ...mList[idx], ...(u.$set || {}) };
    return mList[idx];
  };
  Mood.findOneAndDelete = async (q) => {
    const idx = mList.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    const [removed] = mList.splice(idx, 1);
    return removed;
  };

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const adminToken = jwt.sign({ id: 'admin-1', role: 'admin' }, process.env.JWT_SECRET);
  const customerToken = jwt.sign({ id: 'cust-1', role: 'customer' }, process.env.JWT_SECRET);

  try {
    // Public GET vehicles & vehicle by slug
    const vAll = await (await fetch(`${baseUrl}/api/vehicles`)).json();
    assert.equal(vAll.success, true);
    assert.equal(vAll.data.items.length, 4);
    assert.equal(vAll.data.items[0].rental12h80kmINR, 1599);

    const vOne = await fetch(`${baseUrl}/api/vehicles/innova-crysta`);
    assert.equal(vOne.status, 200);
    const vOneBody = await vOne.json();
    assert.equal(vOneBody.data.vehicle.name, 'Toyota Innova Crysta');

    const v404 = await fetch(`${baseUrl}/api/vehicles/nonexistent-car`);
    assert.equal(v404.status, 404);

    // Public GET packages + filters + slug
    const pFeatured = await (await fetch(`${baseUrl}/api/packages?featured=true`)).json();
    assert.equal(pFeatured.data.items.length, packagesSeed.filter((p) => p.published && p.featured).length);

    const pMood = await (await fetch(`${baseUrl}/api/packages?mood=romantic-escape`)).json();
    assert.equal(pMood.data.items.length, packagesSeed.filter((p) => p.published && (p.moodSlugs || []).includes('romantic-escape')).length);

    const pStateBudget = await (await fetch(`${baseUrl}/api/packages?state=rajasthan&maxBudget=20000`)).json();
    assert.equal(pStateBudget.data.items.length, packagesSeed.filter((p) => p.published && p.state === 'rajasthan' && p.priceINR <= 20000).length);

    const pRajCat = await (await fetch(`${baseUrl}/api/packages?category=Rajasthan`)).json();
    for (const slug of [
      'royal-rajasthan-blue-city-tour',
      'painted-havelis-thar-desert-experience',
      'rajasthan-wildlife-leopard-safari-escape',
      'jaipur-offbeat-heritage-artisan-tour'
    ]) {
      assert.ok(pRajCat.data.items.some((p) => p.slug === slug), `Rajasthan category missing ${slug}`);
    }

    const pGtCat = await (await fetch(`${baseUrl}/api/packages?category=Golden%20Triangle`)).json();
    assert.ok(pGtCat.data.items.some((p) => p.slug === 'classic-golden-triangle-private-tour'));

    const pBespoke = await (await fetch(`${baseUrl}/api/packages/classic-golden-triangle-private-tour`)).json();
    assert.equal(pBespoke.data.package.tiers.length, 3);
    assert.ok(pBespoke.data.package.tiers[0].vehicle.includes('Swift Dzire / Hyundai Aura / Honda Amaze'));
    assert.ok(pBespoke.data.package.tiers[1].vehicle.includes('Maruti Ertiga / Kia Carens'));
    assert.ok(pBespoke.data.package.tiers[2].vehicle.includes('Innova Crysta / Innova Hycross'));

    const pSearch = await (await fetch(`${baseUrl}/api/packages?search=Taj`)).json();
    assert.ok(pSearch.data.items.some((p) => p.slug === 'agra-taj-same-day'));

    const pSlug = await fetch(`${baseUrl}/api/packages/golden-triangle-classic`);
    assert.equal(pSlug.status, 200);
    const pSlugBody = await pSlug.json();
    assert.equal(pSlugBody.data.package.title, 'Golden Triangle Classic (Delhi – Agra – Jaipur)');

    const p404 = await fetch(`${baseUrl}/api/packages/missing-package`);
    assert.equal(p404.status, 404);

    // Public GET moods
    const mAll = await (await fetch(`${baseUrl}/api/moods`)).json();
    assert.equal(mAll.data.items.length, 10);

    // Admin protection: customer rejected (403), unauth rejected (401)
    const unauthPost = await fetch(`${baseUrl}/api/vehicles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Force Urbania', category: 'Luxury Van', ratePerKmINR: 28, rental12h80kmINR: 5500, chauffeurFee12hINR: 600, extraHourINR: 350, perDayMinINR: 7000 })
    });
    assert.equal(unauthPost.status, 401);

    const custPost = await fetch(`${baseUrl}/api/packages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ title: 'Test Tour', priceINR: 5000 })
    });
    assert.equal(custPost.status, 403);

    // Admin CRUD works
    const adminCreateVehicle = await fetch(`${baseUrl}/api/vehicles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: 'Force Urbania', category: 'Luxury Van', ratePerKmINR: 28, rental12h80kmINR: 5500, chauffeurFee12hINR: 600, extraHourINR: 350, perDayMinINR: 7000 })
    });
    assert.equal(adminCreateVehicle.status, 201);

    const adminUpdateVehicle = await fetch(`${baseUrl}/api/vehicles/innova-crysta`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ pricing: { ratePerKmINR: 20 }, status: 'Limited' })
    });
    assert.equal(adminUpdateVehicle.status, 200);
    const updatedV = await adminUpdateVehicle.json();
    assert.equal(updatedV.data.vehicle.ratePerKmINR, 20);
    assert.equal(updatedV.data.vehicle.rental12h80kmINR, 3400); // sibling pricing preserved!
    assert.equal(updatedV.data.vehicle.status, 'Limited');
    assert.equal(new Vehicle({ ...vehiclesSeed[0], status: 'Limited' }).validateSync(), undefined);

    const adminDeleteMood = await fetch(`${baseUrl}/api/moods/group-trip`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(adminDeleteMood.status, 200);
  } finally {
    Object.assign(Vehicle, { find: origFind.vFind, findOne: origFind.vFindOne, create: origFind.vCreate, findOneAndUpdate: origFind.vUpdate, findOneAndDelete: origFind.vDelete });
    Object.assign(Package, { find: origFind.pFind, findOne: origFind.pFindOne, create: origFind.pCreate, findOneAndUpdate: origFind.pUpdate, findOneAndDelete: origFind.pDelete });
    Object.assign(Mood, { find: origFind.mFind, findOne: origFind.mFindOne, create: origFind.mCreate, findOneAndUpdate: origFind.mUpdate, findOneAndDelete: origFind.mDelete });
    if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = origJwtSecret;
    await new Promise((resolve) => server.close(resolve));
  }
});
