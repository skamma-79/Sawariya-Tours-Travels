const mongoose = require('mongoose');
const { Route, OneWayFare } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { toSlug } = require('../utils/slugify');
const { getActivePricingConfig, computeRouteFaresFromConfig } = require('../services/pricingEngine');

function buildRouteLookup(slugOrId) {
  const clean = String(slugOrId || '').trim();
  if (mongoose.Types.ObjectId.isValid(clean)) {
    return { $or: [{ slug: clean.toLowerCase() }, { _id: clean }] };
  }
  return { slug: clean.toLowerCase() };
}

function toPlain(doc) {
  return doc && typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
}

function enrichRouteWithFares(doc, config) {
  const plain = toPlain(doc);
  const { oneWayFareINR, roundTripFareINR } = computeRouteFaresFromConfig(plain, config);
  return {
    ...plain,
    fareINR: oneWayFareINR,
    oneWayFareINR,
    roundTripFareINR
  };
}

function normalizeRoutePayload(body = {}, { isUpdate = false } = {}) {
  const next = { ...body };
  if (!next.route && next.from && next.to) {
    next.route = `${next.from.trim()} → ${next.to.trim()}`;
  }
  if (!next.slug && next.from && next.to && !isUpdate) {
    next.slug = toSlug(`${next.from}-to-${next.to}`);
  }
  if (next.slug) {
    next.slug = toSlug(next.slug);
  }
  if (next.distanceKm !== undefined && !next.distance) {
    next.distance = `${Number(next.distanceKm)} km`;
  }
  return next;
}

const listRoutes = asyncHandler(async (_req, res) => {
  const [routeDocs, config] = await Promise.all([
    Route.find({ active: true }).sort({ sortOrder: 1, from: 1 }),
    getActivePricingConfig()
  ]);

  const items = routeDocs.map((doc) => enrichRouteWithFares(doc, config));

  return sendSuccess(res, {
    data: { items, pricingConfig: config },
    message: 'Routes fetched',
    legacy: { items }
  });
});

const getRouteBySlug = asyncHandler(async (req, res) => {
  const lookup = buildRouteLookup(req.params.slug);
  const [routeDoc, config] = await Promise.all([
    Route.findOne({ ...lookup, active: true }),
    getActivePricingConfig()
  ]);

  if (!routeDoc) {
    throw AppError.notFound('Route not found.');
  }

  const route = enrichRouteWithFares(routeDoc, config);
  return sendSuccess(res, {
    data: { route },
    message: 'Route fetched',
    legacy: { route }
  });
});

const createRoute = asyncHandler(async (req, res) => {
  const payload = normalizeRoutePayload(req.body);
  const [created, config] = await Promise.all([
    Route.create(payload),
    getActivePricingConfig()
  ]);
  const route = enrichRouteWithFares(created, config);
  return sendSuccess(res, {
    statusCode: 201,
    data: { route },
    message: 'Route created',
    legacy: { route }
  });
});

const updateRoute = asyncHandler(async (req, res) => {
  const lookup = buildRouteLookup(req.params.slugOrId);
  const payload = normalizeRoutePayload(req.body, { isUpdate: true });
  const [updated, config] = await Promise.all([
    Route.findOneAndUpdate(lookup, { $set: payload }, { new: true, runValidators: true }),
    getActivePricingConfig()
  ]);
  if (!updated) {
    throw AppError.notFound('Route not found.');
  }
  const route = enrichRouteWithFares(updated, config);
  return sendSuccess(res, {
    data: { route },
    message: 'Route updated',
    legacy: { route }
  });
});

const deleteRoute = asyncHandler(async (req, res) => {
  const lookup = buildRouteLookup(req.params.slugOrId);
  const route = await Route.findOneAndDelete(lookup);
  if (!route) {
    throw AppError.notFound('Route not found.');
  }
  return sendSuccess(res, {
    data: { slug: route.slug, id: route._id },
    message: 'Route deleted'
  });
});

const listOneWayFares = asyncHandler(async (req, res) => {
  const filter = { active: true };
  if (req.query.hub) {
    filter.hub = String(req.query.hub).trim().toLowerCase();
  }
  const docs = await OneWayFare.find(filter).sort({ sortOrder: 1 });
  const items = docs.map(toPlain);

  return sendSuccess(res, {
    data: { items },
    message: 'All-inclusive one-way cab fares fetched',
    legacy: { items }
  });
});

module.exports = {
  listRoutes,
  listOneWayFares,
  getRouteBySlug,
  createRoute,
  updateRoute,
  deleteRoute
};
