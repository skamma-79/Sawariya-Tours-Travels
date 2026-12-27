const mongoose = require('mongoose');
const { Package } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { toSlug } = require('../utils/slugify');

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildPackageLookup(slugOrId) {
  const clean = String(slugOrId || '').trim();
  if (mongoose.Types.ObjectId.isValid(clean)) {
    return { $or: [{ slug: clean.toLowerCase() }, { _id: clean }] };
  }
  return { slug: clean.toLowerCase() };
}

function normalizePackagePayload(body = {}, { isUpdate = false } = {}) {
  const next = { ...body };
  if (!next.slug && next.title && !isUpdate) {
    next.slug = toSlug(next.title);
  }
  if (next.slug) {
    next.slug = toSlug(next.slug);
  }
  if (next.mood && !Array.isArray(next.moodSlugs)) {
    next.moodSlugs = [toSlug(next.mood)];
  }
  if (Array.isArray(next.moodSlugs)) {
    next.moodSlugs = Array.from(new Set(next.moodSlugs.map((m) => toSlug(m)).filter(Boolean)));
  }
  return next;
}

const listPackages = asyncHandler(async (req, res) => {
  const { state, category, mood, featured, circuit, isCircuit, popular, maxBudget, search } = req.query;
  const filter = { published: true };

  if (state && String(state).toLowerCase() !== 'all') {
    filter.state = new RegExp(`^${escapeRegex(String(state).trim())}$`, 'i');
  }

  if (category && String(category).toLowerCase() !== 'all') {
    const cleanCategory = String(category).trim();
    const altCategory = cleanCategory.includes('&')
      ? cleanCategory.replace(/&/g, 'and')
      : cleanCategory.replace(/\band\b/gi, '&');
    filter.$or = [
      { category: new RegExp(`^${escapeRegex(cleanCategory)}$`, 'i') },
      { category: new RegExp(`^${escapeRegex(altCategory)}$`, 'i') }
    ];
  }

  if (mood && String(mood).toLowerCase() !== 'all') {
    const cleanMood = String(mood).trim();
    const moodSlug = toSlug(cleanMood);
    const moodClause = [
      { moodSlugs: moodSlug },
      { mood: new RegExp(`^${escapeRegex(cleanMood)}$`, 'i') }
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: moodClause }];
      delete filter.$or;
    } else {
      filter.$or = moodClause;
    }
  }

  if (featured === 'true') filter.featured = true;
  if (popular === 'true') filter.popular = true;
  if (circuit === 'true' || isCircuit === 'true') filter.isCircuit = true;

  if (maxBudget !== undefined && maxBudget !== '') {
    const budget = Number(maxBudget);
    if (Number.isFinite(budget) && budget >= 0) {
      filter.priceINR = { $lte: budget };
    }
  }

  if (search && String(search).trim()) {
    const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
    const searchClause = [
      { title: rx },
      { cities: rx },
      { state: rx },
      { category: rx },
      { vehicle: rx },
      { mood: rx }
    ];
    if (filter.$or) {
      filter.$and = [...(filter.$and || []), { $or: filter.$or }, { $or: searchClause }];
      delete filter.$or;
    } else {
      filter.$or = searchClause;
    }
  }

  const sortOrder = (circuit === 'true' || isCircuit === 'true')
    ? { 'circuitMeta.sortOrder': 1, sortOrder: 1 }
    : { sortOrder: 1, createdAt: -1 };

  const items = await Package.find(filter).sort(sortOrder);
  return sendSuccess(res, {
    data: { items },
    message: 'Packages fetched',
    legacy: { items }
  });
});

const getPackageBySlug = asyncHandler(async (req, res) => {
  const lookup = buildPackageLookup(req.params.slug);
  const pkg = await Package.findOne({ ...lookup, published: true });
  if (!pkg) {
    throw AppError.notFound('Package not found.');
  }
  return sendSuccess(res, {
    data: { package: pkg },
    message: 'Package fetched',
    legacy: { package: pkg }
  });
});

const createPackage = asyncHandler(async (req, res) => {
  const payload = normalizePackagePayload(req.body);
  const pkg = await Package.create(payload);
  return sendSuccess(res, {
    statusCode: 201,
    data: { package: pkg },
    message: 'Package created',
    legacy: { package: pkg }
  });
});

const updatePackage = asyncHandler(async (req, res) => {
  const lookup = buildPackageLookup(req.params.slug);
  const payload = normalizePackagePayload(req.body, { isUpdate: true });
  const pkg = await Package.findOneAndUpdate(lookup, { $set: payload }, {
    new: true,
    runValidators: true
  });
  if (!pkg) {
    throw AppError.notFound('Package not found.');
  }
  return sendSuccess(res, {
    data: { package: pkg },
    message: 'Package updated',
    legacy: { package: pkg }
  });
});

const deletePackage = asyncHandler(async (req, res) => {
  const lookup = buildPackageLookup(req.params.slug);
  const pkg = await Package.findOneAndDelete(lookup);
  if (!pkg) {
    throw AppError.notFound('Package not found.');
  }
  return sendSuccess(res, {
    data: { slug: pkg.slug, id: pkg._id },
    message: 'Package deleted'
  });
});

module.exports = {
  listPackages,
  getPackageBySlug,
  createPackage,
  updatePackage,
  deletePackage
};
