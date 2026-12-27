const mongoose = require('mongoose');
const { State, City } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { toSlug } = require('../utils/slugify');

function buildSlugOrIdLookup(slugOrId) {
  const clean = String(slugOrId || '').trim();
  if (mongoose.Types.ObjectId.isValid(clean)) {
    return { $or: [{ slug: clean.toLowerCase() }, { _id: clean }] };
  }
  return { slug: clean.toLowerCase() };
}

function buildCityLookup(idOrSlug, stateSlug) {
  const clean = String(idOrSlug || '').trim();
  if (mongoose.Types.ObjectId.isValid(clean)) {
    return { _id: clean };
  }
  const filter = { slug: toSlug(clean) };
  if (stateSlug) {
    filter.stateSlug = toSlug(stateSlug);
  }
  return filter;
}

function toPlain(doc) {
  return doc && typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
}

function normalizeStatePayload(body = {}, { isUpdate = false } = {}) {
  const next = { ...body };
  if (!next.slug && next.name && !isUpdate) {
    next.slug = toSlug(next.name);
  }
  if (next.slug) {
    next.slug = toSlug(next.slug);
  }
  if (!next.themeName && next.name && !isUpdate) {
    next.themeName = next.name;
  }
  return next;
}

async function resolveParentState({ stateId, stateSlug }) {
  if (stateId && mongoose.Types.ObjectId.isValid(String(stateId))) {
    const byId = await State.findById(stateId);
    if (byId) return byId;
  }
  if (stateSlug) {
    const bySlug = await State.findOne({ slug: toSlug(stateSlug) });
    if (bySlug) return bySlug;
  }
  return null;
}

function attachJaipurAliasCities(statePlain, allCitiesByState) {
  const ownCities = allCitiesByState.get(statePlain.slug) || [];
  if (ownCities.length > 0) {
    return { ...statePlain, cities: ownCities };
  }
  if (statePlain.slug === 'jaipur') {
    const rajasthanCities = allCitiesByState.get('rajasthan') || [];
    const jaipurCity = rajasthanCities.filter((city) => city.slug === 'jaipur');
    return { ...statePlain, cities: jaipurCity };
  }
  return { ...statePlain, cities: [] };
}

const listStates = asyncHandler(async (req, res) => {
  const filter = { active: true };
  if (req.query.explore === 'true') filter.showInExplore = true;
  if (req.query.ride === 'true') filter.showInRideBooking = true;

  const [stateDocs, cityDocs] = await Promise.all([
    State.find(filter).sort({ featuredOrder: 1, name: 1 }),
    City.find({ active: true }).sort({ sortOrder: 1, name: 1 })
  ]);

  const citiesByState = new Map();
  for (const cityDoc of cityDocs) {
    const plainCity = toPlain(cityDoc);
    const list = citiesByState.get(plainCity.stateSlug) || [];
    list.push(plainCity);
    citiesByState.set(plainCity.stateSlug, list);
  }

  const items = stateDocs.map((doc) => attachJaipurAliasCities(toPlain(doc), citiesByState));

  return sendSuccess(res, {
    data: { items },
    message: 'Destination states fetched',
    legacy: { items }
  });
});

const getStateBySlug = asyncHandler(async (req, res) => {
  const lookup = buildSlugOrIdLookup(req.params.slug);
  const stateDoc = await State.findOne({ ...lookup, active: true });
  if (!stateDoc) {
    throw AppError.notFound('Destination state not found.');
  }

  const statePlain = toPlain(stateDoc);
  let cityDocs = await City.find({ stateSlug: statePlain.slug, active: true }).sort({ sortOrder: 1, name: 1 });
  if (cityDocs.length === 0 && statePlain.slug === 'jaipur') {
    cityDocs = await City.find({ stateSlug: 'rajasthan', slug: 'jaipur', active: true }).sort({ sortOrder: 1, name: 1 });
  }

  const state = {
    ...statePlain,
    cities: cityDocs.map(toPlain)
  };

  return sendSuccess(res, {
    data: { state },
    message: 'Destination state fetched',
    legacy: { state }
  });
});

const getCityBySlugs = asyncHandler(async (req, res) => {
  const cleanStateSlug = toSlug(req.params.stateSlug);
  const cleanCitySlug = toSlug(req.params.citySlug);

  const stateDoc = await State.findOne({ slug: cleanStateSlug, active: true });
  if (!stateDoc) {
    throw AppError.notFound('Destination state not found.');
  }

  let cityDoc = await City.findOne({ stateSlug: stateDoc.slug, slug: cleanCitySlug, active: true });
  if (!cityDoc && stateDoc.slug === 'jaipur' && cleanCitySlug === 'jaipur') {
    cityDoc = await City.findOne({ stateSlug: 'rajasthan', slug: 'jaipur', active: true });
  }
  if (!cityDoc) {
    throw AppError.notFound('Destination city not found.');
  }

  const state = toPlain(stateDoc);
  const city = toPlain(cityDoc);

  return sendSuccess(res, {
    data: { state, city },
    message: 'Destination city fetched',
    legacy: { state, city }
  });
});

const createState = asyncHandler(async (req, res) => {
  const payload = normalizeStatePayload(req.body);
  const state = await State.create(payload);
  return sendSuccess(res, {
    statusCode: 201,
    data: { state: toPlain(state) },
    message: 'Destination state created',
    legacy: { state: toPlain(state) }
  });
});

const updateState = asyncHandler(async (req, res) => {
  const lookup = buildSlugOrIdLookup(req.params.slugOrId);
  const existing = await State.findOne(lookup);
  if (!existing) {
    throw AppError.notFound('Destination state not found.');
  }

  const previousSlug = existing.slug;
  const payload = normalizeStatePayload(req.body, { isUpdate: true });

  const state = await State.findOneAndUpdate(
    { _id: existing._id },
    { $set: payload },
    { new: true, runValidators: true }
  );

  if (payload.slug && payload.slug !== previousSlug) {
    await City.updateMany(
      { stateId: existing._id },
      { $set: { stateSlug: payload.slug } }
    );
  }

  return sendSuccess(res, {
    data: { state: toPlain(state) },
    message: 'Destination state updated',
    legacy: { state: toPlain(state) }
  });
});

const deleteState = asyncHandler(async (req, res) => {
  const lookup = buildSlugOrIdLookup(req.params.slugOrId);
  const state = await State.findOneAndDelete(lookup);
  if (!state) {
    throw AppError.notFound('Destination state not found.');
  }

  const deletedCitiesResult = await City.deleteMany({
    $or: [{ stateId: state._id }, { stateSlug: state.slug }]
  });

  return sendSuccess(res, {
    data: {
      id: state._id,
      slug: state.slug,
      deletedCitiesCount: deletedCitiesResult?.deletedCount || 0
    },
    message: 'Destination state deleted'
  });
});

const createCity = asyncHandler(async (req, res) => {
  const parentState = await resolveParentState({
    stateId: req.body.stateId,
    stateSlug: req.body.stateSlug
  });
  if (!parentState) {
    throw AppError.badRequest('A valid parent stateSlug or stateId is required.');
  }

  const slug = toSlug(req.body.slug || req.body.name);
  const city = await City.create({
    ...req.body,
    slug,
    stateId: parentState._id,
    stateSlug: parentState.slug
  });

  return sendSuccess(res, {
    statusCode: 201,
    data: { city: toPlain(city) },
    message: 'Destination city created',
    legacy: { city: toPlain(city) }
  });
});

const updateCity = asyncHandler(async (req, res) => {
  const stateSlugHint = req.query.stateSlug || req.body?.stateSlug;
  const lookup = buildCityLookup(req.params.idOrSlug, stateSlugHint);
  const next = { ...req.body };

  if (next.slug) {
    next.slug = toSlug(next.slug);
  }

  if (next.stateId || next.stateSlug) {
    const parentState = await resolveParentState({
      stateId: next.stateId,
      stateSlug: next.stateSlug
    });
    if (!parentState) {
      throw AppError.badRequest('Invalid parent stateSlug or stateId.');
    }
    next.stateId = parentState._id;
    next.stateSlug = parentState.slug;
  }

  const city = await City.findOneAndUpdate(lookup, { $set: next }, {
    new: true,
    runValidators: true
  });
  if (!city) {
    throw AppError.notFound('Destination city not found.');
  }

  return sendSuccess(res, {
    data: { city: toPlain(city) },
    message: 'Destination city updated',
    legacy: { city: toPlain(city) }
  });
});

const deleteCity = asyncHandler(async (req, res) => {
  const stateSlugHint = req.query.stateSlug;
  const lookup = buildCityLookup(req.params.idOrSlug, stateSlugHint);
  const city = await City.findOneAndDelete(lookup);
  if (!city) {
    throw AppError.notFound('Destination city not found.');
  }

  return sendSuccess(res, {
    data: { id: city._id, slug: city.slug, stateSlug: city.stateSlug },
    message: 'Destination city deleted'
  });
});

module.exports = {
  listStates,
  getStateBySlug,
  getCityBySlugs,
  createState,
  updateState,
  deleteState,
  createCity,
  updateCity,
  deleteCity
};
