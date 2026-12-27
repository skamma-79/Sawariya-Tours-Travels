const mongoose = require('mongoose');
const { Mood } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { toSlug } = require('../utils/slugify');

function buildMoodLookup(slugOrId) {
  const clean = String(slugOrId || '').trim();
  if (mongoose.Types.ObjectId.isValid(clean)) {
    return { $or: [{ slug: clean.toLowerCase() }, { _id: clean }] };
  }
  return { slug: clean.toLowerCase() };
}

function normalizeMoodPayload(body = {}, { isUpdate = false } = {}) {
  const next = { ...body };
  if (!next.slug && next.name && !isUpdate) {
    next.slug = toSlug(next.name);
  }
  if (next.slug) {
    next.slug = toSlug(next.slug);
  }
  if (!next.description && next.tagline) {
    next.description = next.tagline;
  }
  return next;
}

const listMoods = asyncHandler(async (req, res) => {
  const filter = { active: true };
  if (req.query.slug && String(req.query.slug).toLowerCase() !== 'all') {
    filter.slug = toSlug(req.query.slug);
  }
  const items = await Mood.find(filter).sort({ sortOrder: 1, name: 1 });
  return sendSuccess(res, {
    data: { items },
    message: 'Moods fetched',
    legacy: { items }
  });
});

const getMood = asyncHandler(async (req, res) => {
  const lookup = buildMoodLookup(req.params.slugOrId);
  const mood = await Mood.findOne({ ...lookup, active: true });
  if (!mood) {
    throw AppError.notFound('Mood not found.');
  }
  return sendSuccess(res, {
    data: { mood },
    message: 'Mood fetched',
    legacy: { mood }
  });
});

const createMood = asyncHandler(async (req, res) => {
  const payload = normalizeMoodPayload(req.body);
  const mood = await Mood.create(payload);
  return sendSuccess(res, {
    statusCode: 201,
    data: { mood },
    message: 'Mood created',
    legacy: { mood }
  });
});

const updateMood = asyncHandler(async (req, res) => {
  const lookup = buildMoodLookup(req.params.slugOrId);
  const payload = normalizeMoodPayload(req.body, { isUpdate: true });
  const mood = await Mood.findOneAndUpdate(lookup, { $set: payload }, {
    new: true,
    runValidators: true
  });
  if (!mood) {
    throw AppError.notFound('Mood not found.');
  }
  return sendSuccess(res, {
    data: { mood },
    message: 'Mood updated',
    legacy: { mood }
  });
});

const deleteMood = asyncHandler(async (req, res) => {
  const lookup = buildMoodLookup(req.params.slugOrId);
  const mood = await Mood.findOneAndDelete(lookup);
  if (!mood) {
    throw AppError.notFound('Mood not found.');
  }
  return sendSuccess(res, {
    data: { slug: mood.slug, id: mood._id },
    message: 'Mood deleted'
  });
});

module.exports = {
  listMoods,
  getMood,
  createMood,
  updateMood,
  deleteMood
};
