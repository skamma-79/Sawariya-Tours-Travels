const mongoose = require('mongoose');
const { Vehicle } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { toSlug } = require('../utils/slugify');

function buildVehicleLookup(slugOrId) {
  const clean = String(slugOrId || '').trim();
  if (mongoose.Types.ObjectId.isValid(clean)) {
    return { $or: [{ slug: clean.toLowerCase() }, { _id: clean }] };
  }
  return { slug: clean.toLowerCase() };
}

function normalizeVehiclePayload(body = {}, { isUpdate = false } = {}) {
  const next = { ...body };
  if (!next.slug && next.name && !isUpdate) {
    next.slug = toSlug(next.name);
  }
  if (next.slug) {
    next.slug = toSlug(next.slug);
  }

  const rawSpecs = next.specs || {};
  const specInputs = {
    passengers: rawSpecs.passengers ?? next.passengers,
    luggage: rawSpecs.luggage ?? next.luggage,
    acRaw: rawSpecs.ac ?? next.ac,
    acLabel: rawSpecs.acLabel
  };

  if (isUpdate) {
    delete next.specs;
    delete next.passengers;
    delete next.luggage;
    delete next.ac;
    if (specInputs.passengers !== undefined) next['specs.passengers'] = specInputs.passengers;
    if (specInputs.luggage !== undefined) next['specs.luggage'] = specInputs.luggage;
    if (specInputs.acRaw !== undefined) {
      const isAcBool = typeof specInputs.acRaw === 'string'
        ? specInputs.acRaw.toLowerCase() !== 'non-ac'
        : specInputs.acRaw !== false;
      next['specs.ac'] = isAcBool;
      next['specs.acLabel'] = specInputs.acLabel || (typeof specInputs.acRaw === 'string' ? specInputs.acRaw : isAcBool ? 'AC' : 'Non-AC');
    }
  } else if (
    specInputs.passengers !== undefined ||
    specInputs.luggage !== undefined ||
    specInputs.acRaw !== undefined
  ) {
    const isAcBool = typeof specInputs.acRaw === 'string'
      ? specInputs.acRaw.toLowerCase() !== 'non-ac'
      : specInputs.acRaw !== false;
    next.specs = {
      passengers: specInputs.passengers,
      luggage: specInputs.luggage,
      ac: isAcBool,
      acLabel: specInputs.acLabel || (typeof specInputs.acRaw === 'string' ? specInputs.acRaw : isAcBool ? 'AC' : 'Non-AC')
    };
  }

  const rawPricing = next.pricing || {};
  const pricingFields = ['rental12h80kmINR', 'basePackageHours', 'basePackageKm', 'chauffeurFee12hINR', 'extraHourINR', 'ratePerKmINR', 'perDayMinINR'];

  if (isUpdate) {
    delete next.pricing;
    for (const key of pricingFields) {
      const val = rawPricing[key] ?? next[key];
      delete next[key];
      if (val !== undefined) next[`pricing.${key}`] = Number(val);
    }
  } else if (pricingFields.some((key) => rawPricing[key] !== undefined || next[key] !== undefined)) {
    next.pricing = {};
    for (const key of pricingFields) {
      const val = rawPricing[key] ?? next[key];
      if (val !== undefined) next.pricing[key] = Number(val);
    }
  }

  return next;
}

const listVehicles = asyncHandler(async (req, res) => {
  const filter = { active: true };
  if (req.query.category) filter.category = String(req.query.category).trim();
  if (req.query.status) filter.status = String(req.query.status).trim();

  const items = await Vehicle.find(filter).sort({ sortOrder: 1, createdAt: 1 });
  return sendSuccess(res, {
    data: { items },
    message: 'Vehicles fetched',
    legacy: { items }
  });
});

const getVehicle = asyncHandler(async (req, res) => {
  const lookup = buildVehicleLookup(req.params.slugOrId);
  const vehicle = await Vehicle.findOne({ ...lookup, active: true });
  if (!vehicle) {
    throw AppError.notFound('Vehicle not found.');
  }
  return sendSuccess(res, {
    data: { vehicle },
    message: 'Vehicle fetched',
    legacy: { vehicle }
  });
});

const createVehicle = asyncHandler(async (req, res) => {
  const payload = normalizeVehiclePayload(req.body);
  const vehicle = await Vehicle.create(payload);
  return sendSuccess(res, {
    statusCode: 201,
    data: { vehicle },
    message: 'Vehicle created',
    legacy: { vehicle }
  });
});

const updateVehicle = asyncHandler(async (req, res) => {
  const lookup = buildVehicleLookup(req.params.slugOrId);
  const payload = normalizeVehiclePayload(req.body, { isUpdate: true });
  const vehicle = await Vehicle.findOneAndUpdate(lookup, { $set: payload }, {
    new: true,
    runValidators: true
  });
  if (!vehicle) {
    throw AppError.notFound('Vehicle not found.');
  }
  return sendSuccess(res, {
    data: { vehicle },
    message: 'Vehicle updated',
    legacy: { vehicle }
  });
});

const deleteVehicle = asyncHandler(async (req, res) => {
  const lookup = buildVehicleLookup(req.params.slugOrId);
  const vehicle = await Vehicle.findOneAndDelete(lookup);
  if (!vehicle) {
    throw AppError.notFound('Vehicle not found.');
  }
  return sendSuccess(res, {
    data: { slug: vehicle.slug, id: vehicle._id },
    message: 'Vehicle deleted'
  });
});

module.exports = {
  listVehicles,
  getVehicle,
  createVehicle,
  updateVehicle,
  deleteVehicle
};
