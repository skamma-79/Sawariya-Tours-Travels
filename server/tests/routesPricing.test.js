const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const { Route, PricingConfig, Vehicle, Inquiry, OneWayFare } = require('../models');
const { seedRoutesPricing, routesSeed, pricingConfigSeed } = require('../scripts/seeds/seedRoutesPricing');
const oneWayFaresSeed = require('../scripts/seeds/data/oneWayFares.seed.json');
const { vehiclesSeed } = require('../scripts/seeds/seedVehicles');
const { createApp } = require('../server');

test('Route and PricingConfig seeds match canonical dataset counts and pass schema validation', () => {
  assert.equal(routesSeed.length, 10);
  assert.equal(pricingConfigSeed.length, 1);

  for (const r of routesSeed) {
    assert.ok(r.slug && r.from && r.to && r.distanceKm > 0 && r.estimatedDuration);
    assert.equal(new Route(r).validateSync(), undefined);
  }

  const cfg = pricingConfigSeed[0];
  assert.equal(cfg.driverAllowancePerDayINR, 300);
  assert.equal(cfg.minimumDailyKm, 250);
  assert.equal(cfg.gstRatePercent, 0);
  assert.equal(new PricingConfig(cfg).validateSync(), undefined);
});

test('seedRoutesPricing runs idempotently with dry-run and preserves admin edits', async () => {
  const routeStore = new Map();
  const configStore = new Map();

  const origRoute = { findOne: Route.findOne, updateOne: Route.updateOne };
  const origCfg = { findOne: PricingConfig.findOne, updateOne: PricingConfig.updateOne };

  const wrap = (Model, doc) => ({
    lean: async () => (doc ? { ...doc } : null),
    then: (resolve, reject) => Promise.resolve(doc ? new Model(doc).toJSON() : null).then(resolve, reject)
  });

  Route.findOne = (f = {}) => wrap(Route, f.slug ? routeStore.get(f.slug) : null);
  Route.updateOne = async (f, u, opts = {}) => {
    const existing = routeStore.get(f.slug);
    if (!existing) {
      if (!opts.upsert) return { upsertedCount: 0, modifiedCount: 0 };
      routeStore.set(f.slug, { _id: new mongoose.Types.ObjectId(), ...(u.$setOnInsert || u.$set || {}) });
      return { upsertedCount: 1, modifiedCount: 0 };
    }
    return { upsertedCount: 0, modifiedCount: 0 };
  };

  PricingConfig.findOne = (f = {}) => wrap(PricingConfig, f.key ? configStore.get(f.key) : null);
  PricingConfig.updateOne = async (f, u, opts = {}) => {
    const existing = configStore.get(f.key);
    if (!existing) {
      if (!opts.upsert) return { upsertedCount: 0, modifiedCount: 0 };
      configStore.set(f.key, { _id: new mongoose.Types.ObjectId(), ...(u.$setOnInsert || u.$set || {}) });
      return { upsertedCount: 1, modifiedCount: 0 };
    }
    return { upsertedCount: 0, modifiedCount: 0 };
  };

  try {
    const dry = await seedRoutesPricing({ dryRun: true });
    assert.equal(dry.routesSummary.inserted, 10);
    assert.equal(dry.configSummary.inserted, 1);
    assert.equal(routeStore.size, 0);
    assert.equal(configStore.size, 0);

    const first = await seedRoutesPricing({ dryRun: false });
    assert.equal(first.routesSummary.inserted, 10);
    assert.equal(first.configSummary.inserted, 1);

    // Admin edits route distance & pricing config allowance in DB
    routeStore.get('delhi-to-jaipur').distanceKm = 290;
    configStore.get('default').driverAllowancePerDayINR = 350;

    const second = await seedRoutesPricing({ dryRun: false });
    assert.equal(second.routesSummary.inserted, 0);
    assert.equal(second.routesSummary.skipped, 10);
    assert.equal(second.configSummary.inserted, 0);
    assert.equal(second.configSummary.skipped, 1);
    assert.equal(routeStore.get('delhi-to-jaipur').distanceKm, 290);
    assert.equal(configStore.get('default').driverAllowancePerDayINR, 350);
  } finally {
    Object.assign(Route, origRoute);
    Object.assign(PricingConfig, origCfg);
  }
});

test('Routes API, centralized pricing engine (all modes), and Inquiry anti-tampering', async () => {
  const origJwtSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-for-routes-pricing';

  const origRoute = {
    find: Route.find,
    findOne: Route.findOne,
    create: Route.create,
    findOneAndUpdate: Route.findOneAndUpdate,
    findOneAndDelete: Route.findOneAndDelete
  };
  const origCfg = {
    findOne: PricingConfig.findOne,
    findOneAndUpdate: PricingConfig.findOneAndUpdate
  };
  const origVehicle = { find: Vehicle.find };
  const origInquiry = { create: Inquiry.create };

  let routeDocs = routesSeed.map((r) => ({ _id: new mongoose.Types.ObjectId(), ...r }));
  let activeConfig = { _id: new mongoose.Types.ObjectId(), ...pricingConfigSeed[0] };
  const vehicleDocs = vehiclesSeed.map((v) => ({ _id: new mongoose.Types.ObjectId(), ...v }));
  const savedInquiries = [];

  const matchesQuery = (doc, query = {}) => {
    for (const [k, v] of Object.entries(query)) {
      if (k === '$or') {
        if (!v.some((sub) => matchesQuery(doc, sub))) return false;
        continue;
      }
      if (k === '_id') {
        if (String(doc[k]) !== String(v)) return false;
        continue;
      }
      if (doc[k] !== v) return false;
    }
    return true;
  };

  Route.find = (q = {}) => ({
    sort: async () => routeDocs.filter((d) => matchesQuery(d, q)).map((d) => new Route(d).toJSON())
  });
  Route.findOne = async (q = {}) => {
    const found = routeDocs.find((d) => matchesQuery(d, q));
    return found ? new Route(found).toJSON() : null;
  };
  Route.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...payload };
    routeDocs.push(doc);
    return new Route(doc).toJSON();
  };
  Route.findOneAndUpdate = async (q, u) => {
    const idx = routeDocs.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    routeDocs[idx] = { ...routeDocs[idx], ...(u.$set || {}) };
    return new Route(routeDocs[idx]).toJSON();
  };
  Route.findOneAndDelete = async (q) => {
    const idx = routeDocs.findIndex((d) => matchesQuery(d, q));
    if (idx < 0) return null;
    const [removed] = routeDocs.splice(idx, 1);
    return new Route(removed).toJSON();
  };

  PricingConfig.findOne = async () => activeConfig;
  PricingConfig.findOneAndUpdate = async (_q, u) => {
    activeConfig = { ...activeConfig, ...(u.$set || {}) };
    return activeConfig;
  };

  Vehicle.find = (q = {}) => ({
    sort: async () => vehicleDocs.filter((d) => matchesQuery(d, q)).map((d) => new Vehicle(d).toJSON())
  });

  Inquiry.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...payload };
    savedInquiries.push(doc);
    return doc;
  };

  const server = http.createServer(createApp({ enableRateLimit: false }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const adminToken = jwt.sign({ id: 'admin-1', role: 'admin', email: 'admin@sawariya.test' }, process.env.JWT_SECRET);
  const customerToken = jwt.sign({ id: 'cust-1', role: 'customer', email: 'user@sawariya.test' }, process.env.JWT_SECRET);

  try {
    // 1. GET /api/routes & GET /api/routes/:slug
    const routesRes = await fetch(`${baseUrl}/routes`);
    const routesJson = await routesRes.json();
    assert.equal(routesRes.status, 200);
    assert.equal(routesJson.data.items.length, 10);
    const d2j = routesJson.data.items.find((r) => r.slug === 'delhi-to-jaipur');
    assert.ok(d2j);
    assert.equal(d2j.oneWayFareINR, 3660); // 280 * 12 + 300
    assert.equal(d2j.roundTripFareINR, Math.round(3660 * 1.8));

    const singleRouteRes = await fetch(`${baseUrl}/routes/jaipur-to-agra`);
    const singleRouteJson = await singleRouteRes.json();
    assert.equal(singleRouteRes.status, 200);
    assert.equal(singleRouteJson.data.route.distanceKm, 240);
    assert.equal(singleRouteJson.data.route.oneWayFareINR, 3180);

    // 2. POST /api/pricing/estimate (route mode overrides spoofed distanceKm from Route doc!)
    const routeEstRes = await fetch(`${baseUrl}/pricing/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'route',
        routeSlug: 'delhi-to-jaipur',
        distanceKm: 1, // attempt to spoof distance
        vehicle: 'Maruti Suzuki Ertiga', // 15/km in Vehicle DB
        tripType: 'One-way',
        includeOptionalStop: true, // +30 km from Route DB
        currency: 'INR'
      })
    });
    const routeEst = await routeEstRes.json();
    assert.equal(routeEstRes.status, 200);
    assert.equal(routeEst.data.base, 280 * 15 + 300);
    assert.equal(routeEst.data.driverAllowance, 0);
    assert.equal(routeEst.data.breakdown.waivedChauffeurAllowanceINR, 300);
    assert.equal(routeEst.data.breakdown.chauffeurAllowanceIncludedInBase, true);
    assert.equal(routeEst.data.extras, 30 * 15);
    assert.equal(routeEst.data.subtotal, 4950);
    assert.equal(routeEst.data.gst, 0);
    assert.equal(routeEst.data.estimatedTotal, 4950);
    assert.equal(routeEst.data.currency, 'INR');

    // 3. POST /api/pricing/estimate (rental_12h mode for Innova Crysta — driver included, no extra ₹500 fee)
    const rentalEstRes = await fetch(`${baseUrl}/pricing/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'rental_12h',
        vehicle: 'innova-crysta',
        withChauffeur: true,
        hours: 14, // +2h * 250 = 500
        kilometers: 100 // +20km * 19 = 380
      })
    });
    const rentalEst = await rentalEstRes.json();
    assert.equal(rentalEstRes.status, 200);
    assert.equal(rentalEst.data.base, 3400);
    assert.equal(rentalEst.data.driverAllowance, 0);
    assert.equal(rentalEst.data.breakdown.chauffeurIncluded, true);
    assert.equal(rentalEst.data.extras, 880);
    assert.equal(rentalEst.data.estimatedTotalINR, 4280);

    // 3b. Swift Dzire (6h/60km = ₹1,599 base + ₹249/hr + ₹12/km) & standard fleet duration tiers (Toyota Etios)
    for (const [h, km, extraHrExpected, extraKmExpected] of [
      [6, 60, 0, 0],
      [6, 80, 0, 20],
      [7, 60, 1, 0],
      [8, 60, 2, 0],
      [8, 80, 2, 20],
      [10, 100, 4, 40]
    ]) {
      const dzireRes = await fetch(`${baseUrl}/pricing/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'rental_12h',
          vehicle: 'swift-dzire',
          hours: h,
          kilometers: km
        })
      });
      const dzireJson = await dzireRes.json();
      assert.equal(dzireRes.status, 200);
      assert.equal(dzireJson.data.base, 1599);
      assert.equal(dzireJson.data.driverAllowance, 0);
      assert.equal(dzireJson.data.breakdown.rentalBaseHours, 6);
      assert.equal(dzireJson.data.breakdown.rentalBaseKm, 60);
      assert.equal(dzireJson.data.breakdown.extraHours, extraHrExpected);
      assert.equal(dzireJson.data.breakdown.extraKm, extraKmExpected);
      const expectedTotal = Math.round((1599 + extraHrExpected * 249 + extraKmExpected * 12) * 100) / 100;
      assert.equal(dzireJson.data.estimatedTotalINR, expectedTotal);
    }

    for (const [h, km, extraKmExpected] of [
      [6, 60, 0],
      [8, 80, 0],
      [10, 100, 0],
      [10, 120, 20]
    ]) {
      const tierRes = await fetch(`${baseUrl}/pricing/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'rental_12h',
          vehicle: 'toyota-etios',
          hours: h,
          kilometers: km
        })
      });
      const tierJson = await tierRes.json();
      assert.equal(tierRes.status, 200);
      assert.equal(tierJson.data.base, 1900);
      assert.equal(tierJson.data.driverAllowance, 0);
      assert.equal(tierJson.data.breakdown.rentalBaseHours, h);
      assert.equal(tierJson.data.breakdown.extraKm, extraKmExpected);
      assert.equal(tierJson.data.estimatedTotalINR, 1900 + extraKmExpected * 12);
    }

    // 3c. Round trip route fare verification (Delhi -> Jaipur = 280 km * 2 = 560 km)
    const roundTripRes = await fetch(`${baseUrl}/pricing/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'route',
        routeSlug: 'delhi-to-jaipur',
        vehicle: 'swift-dzire',
        tripType: 'Round trip',
        tripDays: 2
      })
    });
    const roundTripJson = await roundTripRes.json();
    assert.equal(roundTripRes.status, 200);
    assert.equal(roundTripJson.data.breakdown.totalBillableKm, 560);
    assert.equal(roundTripJson.data.driverAllowance, 0);
    assert.equal(roundTripJson.data.breakdown.waivedChauffeurAllowanceINR, Math.round(300 * 1.8));
    assert.equal(roundTripJson.data.estimatedTotalINR, Math.round((280 * 12 + 300) * 1.8));

    // 4. POST /api/pricing/estimate (custom_trip mode: baseline + ALL accommodation, vehicle & city tiers)
    const customEstRes = await fetch(`${baseUrl}/pricing/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'custom_trip',
        days: 5,
        nights: 4,
        accommodation: 'Standard Stay'
      })
    });
    const customEst = await customEstRes.json();
    assert.equal(customEstRes.status, 200);
    assert.equal(customEst.data.base, 19000);
    assert.equal(customEst.data.extras, 11200);
    assert.equal(customEst.data.estimatedTotalINR, 30200);

    // 4b. Hotel stay tiers must change price dynamically (Car-Only < Budget < 3-Star < 4-Star < 5-Star)
    const expectedTierTotals = [
      { accommodation: 'No hotel required', expectedExtras: 0, expectedTotal: 19000 },
      { accommodation: 'Budget stay', expectedExtras: 7200, expectedTotal: 26200 },
      { accommodation: 'Standard Stay', expectedExtras: 11200, expectedTotal: 30200 },
      { accommodation: 'Premium hotel', expectedExtras: 21200, expectedTotal: 40200 },
      { accommodation: 'Luxury hotel', expectedExtras: 44800, expectedTotal: 63800 }
    ];
    for (const tierSpec of expectedTierTotals) {
      const res = await fetch(`${baseUrl}/pricing/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'custom_trip',
          days: 5,
          nights: 4,
          vehicle: 'Maruti Suzuki Swift Dzire',
          accommodation: tierSpec.accommodation
        })
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.data.baseINR, 19000, `Unexpected car base for ${tierSpec.accommodation}`);
      assert.equal(json.data.extrasINR, tierSpec.expectedExtras, `Unexpected hotel total for ${tierSpec.accommodation}`);
      assert.equal(json.data.estimatedTotalINR, tierSpec.expectedTotal, `Unexpected total for ${tierSpec.accommodation}`);
    }

    // 4c. Vehicle tier & city count adjustments must recalculate custom_trip price dynamically
    const ertigaRes = await fetch(`${baseUrl}/pricing/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'custom_trip',
        days: 5,
        nights: 4,
        vehicle: 'Maruti Suzuki Ertiga',
        accommodation: 'Premium hotel',
        citiesCount: 3
      })
    });
    assert.equal(ertigaRes.status, 200);
    const ertigaJson = await ertigaRes.json();
    // 5 * 4750 + 1150 (3rd city hop) = 24900 vehicle/route + 4 * 5300 (21200) hotel = 46100
    assert.equal(ertigaJson.data.breakdown.dailyVehicleINR, 4750);
    assert.equal(ertigaJson.data.breakdown.extraCityCostINR, 1150);
    assert.equal(ertigaJson.data.baseINR, 24900);
    assert.equal(ertigaJson.data.extrasINR, 21200);
    assert.equal(ertigaJson.data.estimatedTotalINR, 46100);

    const crystaRes = await fetch(`${baseUrl}/pricing/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'custom_trip',
        days: 7,
        nights: 6,
        vehicle: 'Toyota Innova Crysta',
        accommodation: 'Luxury hotel',
        citiesCount: 4
      })
    });
    assert.equal(crystaRes.status, 200);
    const crystaJson = await crystaRes.json();
    // dailyVehicleINR=6000 -> 7*6000=42000; extra cities (4-2)*1450=2900 -> base=44900; luxury=6*11200=67200 -> 112100
    assert.equal(crystaJson.data.breakdown.dailyVehicleINR, 6000);
    assert.equal(crystaJson.data.breakdown.extraCityCostINR, 2900);
    assert.equal(crystaJson.data.baseINR, 44900);
    assert.equal(crystaJson.data.extrasINR, 67200);
    assert.equal(crystaJson.data.estimatedTotalINR, 112100);

    // 5. Security: Inquiry submission NEVER trusts client-supplied estimatedAmountINR
    const inqRes = await fetch(`${baseUrl}/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Guest',
        phone: '+91 9876543210',
        serviceCategory: 'Flexible Car Rental',
        vehicle: 'Toyota Innova Crysta',
        withChauffeur: false,
        plannedHours: 14,
        plannedKilometers: 100,
        estimatedAmountINR: 1 // tampered client total
      })
    });
    const inqJson = await inqRes.json();
    assert.equal(inqRes.status, 201);
    assert.equal(inqJson.data.inquiry.estimatedAmountINR, 4280); // 3400 + 0 + 500 + 380

    // 6. Admin RBAC on PricingConfig & Routes
    const forbidCfgRes = await fetch(`${baseUrl}/pricing/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ driverAllowancePerDayINR: 400 })
    });
    assert.equal(forbidCfgRes.status, 403);

    const adminCfgRes = await fetch(`${baseUrl}/pricing/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ gstRatePercent: 5 })
    });
    assert.equal(adminCfgRes.status, 200);

    const gstEstRes = await fetch(`${baseUrl}/pricing/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'custom_trip', days: 1, nights: 0, accommodation: 'No hotel required' })
    });
    const gstEst = await gstEstRes.json();
    assert.equal(gstEst.data.subtotal, 3800);
    assert.equal(gstEst.data.gst, 190); // 5% applied dynamically from PricingConfig
    assert.equal(gstEst.data.estimatedTotalINR, 3990);

    const createRouteRes = await fetch(`${baseUrl}/routes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ from: 'Jaipur', to: 'Bikaner', distanceKm: 335, estimatedDuration: '~5.5 hrs' })
    });
    assert.equal(createRouteRes.status, 201);

    const delRouteRes = await fetch(`${baseUrl}/routes/jaipur-to-bikaner`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(delRouteRes.status, 200);

    // 7. All-Inclusive Fixed One-Way Cab Fares (Jaipur 10 + Delhi/NCR 5)
    assert.equal(oneWayFaresSeed.length, 15);
    const origOneWayFare = {
      find: OneWayFare.find,
      findOne: OneWayFare.findOne
    };
    try {
      OneWayFare.find = (filter = {}) => {
        const list = oneWayFaresSeed.filter((r) => {
          if (filter.active !== undefined && r.active !== filter.active) return false;
          if (filter.hub && r.hub !== filter.hub) return false;
          return true;
        });
        return {
          sort: () => Object.assign(Promise.resolve([...list]), {
            lean: async () => [...list]
          })
        };
      };
      OneWayFare.findOne = (filter = {}) => {
        const doc = oneWayFaresSeed.find((r) => r.slug === filter.slug && (filter.active === undefined || r.active === filter.active)) || null;
        return Object.assign(Promise.resolve(doc), {
          lean: async () => doc
        });
      };

      const allFixedRes = await fetch(`${baseUrl}/routes/one-way-fares`);
      assert.equal(allFixedRes.status, 200);
      const allFixedJson = await allFixedRes.json();
      assert.equal(allFixedJson.data.items.length, 15);

      const jaipurFixedRes = await fetch(`${baseUrl}/routes/one-way-fares?hub=jaipur`);
      const jaipurFixedJson = await jaipurFixedRes.json();
      assert.equal(jaipurFixedJson.data.items.length, 10);

      const delhiFixedRes = await fetch(`${baseUrl}/routes/one-way-fares?hub=delhi`);
      const delhiFixedJson = await delhiFixedRes.json();
      assert.equal(delhiFixedJson.data.items.length, 5);

      const ajmerSedanRes = await fetch(`${baseUrl}/pricing/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'fixed_one_way', fixedRouteSlug: 'jaipur-to-ajmer-one-way', vehicle: 'swift-dzire' })
      });
      assert.equal(ajmerSedanRes.status, 200);
      const ajmerSedan = await ajmerSedanRes.json();
      assert.equal(ajmerSedan.data.estimatedTotalINR, 2299);

      const ajmerCrystaRes = await fetch(`${baseUrl}/pricing/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'fixed_one_way', fixedRouteSlug: 'jaipur-to-ajmer-one-way', vehicle: 'innova-crysta' })
      });
      const ajmerCrysta = await ajmerCrystaRes.json();
      assert.equal(ajmerCrysta.data.estimatedTotalINR, 4399);

      const meerutErtigaRes = await fetch(`${baseUrl}/pricing/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'fixed_one_way', fixedRouteSlug: 'delhi-to-meerut-one-way', vehicle: 'maruti-ertiga' })
      });
      const meerutErtiga = await meerutErtigaRes.json();
      assert.equal(meerutErtiga.data.estimatedTotalINR, 2199);

      const meerutCrystaRes = await fetch(`${baseUrl}/pricing/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'fixed_one_way', fixedRouteSlug: 'delhi-to-meerut-one-way', vehicle: 'innova-crysta' })
      });
      const meerutCrysta = await meerutCrystaRes.json();
      assert.equal(meerutCrysta.data.estimatedTotalINR, 3999);
    } finally {
      Object.assign(OneWayFare, origOneWayFare);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    Object.assign(Route, origRoute);
    Object.assign(PricingConfig, origCfg);
    Object.assign(Vehicle, origVehicle);
    Object.assign(Inquiry, origInquiry);
    if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = origJwtSecret;
  }
});
