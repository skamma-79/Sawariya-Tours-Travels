const express = require('express');
const { PricingConfig } = require('../models');
const { estimateFareFromDb, getActivePricingConfig } = require('../services/pricingEngine');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { sendSuccess } = require('../utils/apiResponse');

const router = express.Router();

const pricingEstimateSchema = {
  mode: { type: 'string', enum: ['route', 'fixed_one_way', 'rental_12h', 'custom_trip', 'standard'] },
  fixedRouteSlug: { type: 'string', max: 140 },
  routeSlug: { type: 'string', max: 140 },
  selectedRoute: { type: 'string', max: 200 },
  tripType: { type: 'string', max: 40 },
  tripDays: { type: 'integer', coerce: true, min: 1, max: 90 },
  includeOptionalStop: { type: 'boolean', coerce: true },
  extraKm: { type: 'number', coerce: true, default: 0, min: 0, max: 5000 },
  hours: { type: 'number', coerce: true, min: 1, max: 72 },
  kilometers: { type: 'number', coerce: true, min: 1, max: 5000 },
  withChauffeur: { type: 'boolean', coerce: true },
  accommodation: { type: 'string', max: 100 },
  nights: { type: 'integer', coerce: true, min: 0, max: 90 },
  cities: { type: 'string', max: 500 },
  citiesCount: { type: 'integer', coerce: true, min: 1, max: 30 },
  distanceKm: { type: 'number', coerce: true, min: 0, max: 25000 },
  days: { type: 'integer', coerce: true, min: 1, max: 90 },
  vehicle: { type: 'string', default: 'Swift Dzire', max: 120 },
  currency: { type: 'string', default: 'INR', max: 8 },
  exchangeRate: { type: 'number', coerce: true, min: 0.0001, max: 10000 },
  tollINR: { type: 'number', coerce: true, default: 0, min: 0, max: 500000 },
  parkingINR: { type: 'number', coerce: true, default: 0, min: 0, max: 500000 },
  permitsINR: { type: 'number', coerce: true, default: 0, min: 0, max: 500000 },
  accommodationINR: { type: 'number', coerce: true, default: 0, min: 0, max: 5000000 },
  additionalServicesINR: { type: 'number', coerce: true, default: 0, min: 0, max: 5000000 },
  discountINR: { type: 'number', coerce: true, default: 0, min: 0, max: 5000000 },
  enforceMinimumDailyKm: { type: 'boolean', coerce: true }
};

const updateConfigSchema = {
  driverAllowancePerDayINR: { type: 'number', coerce: true, min: 0, max: 10000 },
  gstRatePercent: { type: 'number', coerce: true, min: 0, max: 50 },
  minimumDailyKm: { type: 'number', coerce: true, min: 50, max: 1000 },
  roundTripMultiplier: { type: 'number', coerce: true, min: 1, max: 3 },
  oneWayIncludedDays: { type: 'integer', coerce: true, min: 1, max: 30 },
  roundTripIncludedDays: { type: 'integer', coerce: true, min: 1, max: 30 },
  rentalBaseHours: { type: 'integer', coerce: true, min: 1, max: 48 },
  rentalBaseKm: { type: 'integer', coerce: true, min: 10, max: 1000 },
  defaultSedanRatePerKmINR: { type: 'number', coerce: true, min: 1, max: 500 },
  customTripDailyVehicleINR: { type: 'number', coerce: true, min: 500, max: 50000 },
  customTripNightlyHotelINR: { type: 'number', coerce: true, min: 0, max: 100000 }
};

router.get('/config', asyncHandler(async (_req, res) => {
  const config = await getActivePricingConfig();
  return sendSuccess(res, {
    data: { config },
    message: 'Pricing configuration fetched',
    legacy: { config }
  });
}));

router.put('/config', requireAuth(['admin']), validateBody(updateConfigSchema), asyncHandler(async (req, res) => {
  const updated = await PricingConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: { ...req.body, active: true, updatedBy: req.user?.email || 'admin' } },
    { new: true, upsert: true, runValidators: true }
  );
  return sendSuccess(res, {
    data: { config: updated },
    message: 'Pricing configuration updated',
    legacy: { config: updated }
  });
}));

router.post('/estimate', validateBody(pricingEstimateSchema), asyncHandler(async (req, res) => {
  const estimate = await estimateFareFromDb(req.body);
  return sendSuccess(res, {
    data: estimate,
    message: 'Fare estimated',
    legacy: estimate
  });
}));

module.exports = router;
