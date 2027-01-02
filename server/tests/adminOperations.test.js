const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const { Inquiry, Booking, Vehicle, Package, State, City, Mood, Route, Review, AdminNotification, PricingConfig } = require('../models');
const { vehiclesSeed } = require('../scripts/seeds/seedVehicles');
const { packagesSeed } = require('../scripts/seeds/seedPackages');
const { statesSeed, citiesSeed } = require('../scripts/seeds/seedDestinations');
const { moodsSeed } = require('../scripts/seeds/seedMoods');
const { routesSeed, pricingConfigSeed } = require('../scripts/seeds/seedRoutesPricing');
const { reviewsSeed } = require('../scripts/seeds/seedReviews');
const { createApp } = require('../server');

test('Admin overview and catalog listing endpoints enforce admin RBAC and return full data', async () => {
  const origJwtSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-for-admin-overview';

  const orig = {
    iFind: Inquiry.find,
    bFind: Booking.find,
    vFind: Vehicle.find,
    pFind: Package.find,
    sFind: State.find,
    cFind: City.find,
    mFind: Mood.find,
    rFind: Route.find,
    revFind: Review.find,
    anCount: AdminNotification.countDocuments,
    cfgFindOne: PricingConfig.findOne
  };

  const wrap = (items, Model) => ({
    sort: async () => items.map((d) => (Model ? new Model(d).toJSON() : { ...d }))
  });

  const vDocs = vehiclesSeed.map((v, i) => ({ ...v, _id: new mongoose.Types.ObjectId(), active: i !== 0 }));
  const pDocs = packagesSeed.map((p, i) => ({ ...p, _id: new mongoose.Types.ObjectId(), published: i !== 0 }));

  Inquiry.find = () => wrap([{ name: 'Guest', phone: '+91 9811111111', status: 'Inquiry Received' }], Inquiry);
  Booking.find = () => wrap([{ bookingNumber: 'STT-BK-1', bookingStatus: 'Pending Confirmation', finalAmountINR: 18500 }], Booking);
  Vehicle.find = () => wrap(vDocs, Vehicle);
  Package.find = () => wrap(pDocs, Package);
  State.find = () => wrap(statesSeed, State);
  City.find = () => wrap(citiesSeed.map((c) => ({ ...c, stateId: new mongoose.Types.ObjectId() })), City);
  Mood.find = () => wrap(moodsSeed, Mood);
  Route.find = () => wrap(routesSeed, Route);
  Review.find = () => wrap([...reviewsSeed, { customerName: 'Pending', rating: 5, reviewText: 'Wait', approved: false }], Review);
  AdminNotification.countDocuments = async () => 1;
  PricingConfig.findOne = async () => pricingConfigSeed[0];

  const server = http.createServer(createApp({ enableRateLimit: false }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const adminToken = jwt.sign({ id: 'adm-1', role: 'admin', email: 'admin@sawariya.test' }, process.env.JWT_SECRET);
  const customerToken = jwt.sign({ id: 'cust-1', role: 'customer', email: 'user@sawariya.test' }, process.env.JWT_SECRET);

  try {
    // Non-admin rejected across admin endpoints
    assert.equal((await fetch(`${baseUrl}/admin/overview`)).status, 401);
    assert.equal((await fetch(`${baseUrl}/admin/overview`, { headers: { Authorization: `Bearer ${customerToken}` } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/admin/packages`, { headers: { Authorization: `Bearer ${customerToken}` } })).status, 403);

    // Admin overview includes active + inactive counts accurately
    const ovRes = await fetch(`${baseUrl}/admin/overview`, { headers: { Authorization: `Bearer ${adminToken}` } });
    const ov = await ovRes.json();
    assert.equal(ovRes.status, 200);
    assert.equal(ov.data.stats.totalInquiries, 1);
    assert.equal(ov.data.stats.pendingInquiries, 1);
    assert.equal(ov.data.stats.totalBookings, 1);
    assert.equal(ov.data.stats.activeVehicles, 3);
    assert.equal(ov.data.stats.totalVehicles, 4);
    assert.equal(ov.data.stats.publishedPackages, 19);
    assert.equal(ov.data.stats.totalPackages, 20);
    assert.equal(ov.data.stats.pendingReviews, 1);
    assert.equal(ov.data.stats.approvedReviews, 15);

    // Full catalog admin endpoints include unpublished/inactive rows
    const adminVehRes = await fetch(`${baseUrl}/admin/vehicles`, { headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal((await adminVehRes.json()).data.items.length, 4);

    const adminPkgRes = await fetch(`${baseUrl}/admin/packages`, { headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal((await adminPkgRes.json()).data.items.length, 20);

    const adminStatesRes = await fetch(`${baseUrl}/admin/destinations/states`, { headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal((await adminStatesRes.json()).data.items.length, 8);

    const adminMoodsRes = await fetch(`${baseUrl}/admin/moods`, { headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal((await adminMoodsRes.json()).data.items.length, 10);

    const adminRoutesRes = await fetch(`${baseUrl}/admin/routes`, { headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal((await adminRoutesRes.json()).data.items.length, 10);

    const upRes = await fetch(`${baseUrl}/admin/upload-config`, { headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal(upRes.status, 200);
    assert.equal(typeof (await upRes.json()).data.cloudinaryEnabled, 'boolean');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    Inquiry.find = orig.iFind; Booking.find = orig.bFind; Vehicle.find = orig.vFind; Package.find = orig.pFind;
    State.find = orig.sFind; City.find = orig.cFind; Mood.find = orig.mFind; Route.find = orig.rFind;
    Review.find = orig.revFind; AdminNotification.countDocuments = orig.anCount; PricingConfig.findOne = orig.cfgFindOne;
    if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = origJwtSecret;
  }
});
