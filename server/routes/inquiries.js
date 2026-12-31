const express = require('express');
const { createInquiry, listInquiries } = require('../controllers/inquiryController');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const createInquirySchema = {
  name: {
    type: 'string',
    required: true,
    min: 2,
    max: 120,
    custom: (val) => (/[A-Za-z]/.test(val) ? true : 'Name must contain valid letters.')
  },
  phone: { type: 'phone', required: true },
  email: { type: 'email', max: 160 },
  serviceCategory: { type: 'string', max: 80 },
  sourcePage: { type: 'string', max: 160 },
  destinationState: { type: 'string', max: 100 },
  state: { type: 'string', max: 100 },
  cities: { type: 'string', max: 300 },
  tripCategory: { type: 'string', max: 120 },
  pickup: { type: 'string', max: 300 },
  destination: { type: 'string', max: 200 },
  pickupType: { type: 'string', max: 60 },
  pickupDetails: { type: 'string', max: 240 },
  pickupDate: { type: 'string', max: 40 },
  pickupTime: { type: 'string', max: 40 },
  returnDate: { type: 'string', max: 40 },
  returnTime: { type: 'string', max: 40 },
  countryCode: { type: 'string', max: 16 },
  luggageCount: { type: 'integer', coerce: true, min: 0, max: 50 },
  days: { type: 'integer', coerce: true, min: 1, max: 90 },
  nights: { type: 'integer', coerce: true, min: 0, max: 90 },
  adults: { type: 'integer', coerce: true, min: 1, max: 100 },
  children: { type: 'integer', coerce: true, min: 0, max: 100 },
  passengers: { type: 'integer', coerce: true, min: 1, max: 100 },
  accommodation: { type: 'string', max: 100 },
  vehicle: { type: 'string', max: 120 },
  routeSlug: { type: 'string', max: 140 },
  fixedRouteSlug: { type: 'string', max: 140 },
  selectedRoute: { type: 'string', max: 200 },
  customRoute: { type: 'string', max: 200 },
  tripType: { type: 'string', max: 40 },
  distanceKm: { type: 'number', coerce: true, min: 0, max: 25000 },
  totalEstimatedKm: { type: 'number', coerce: true, min: 0, max: 50000 },
  tripDays: { type: 'integer', coerce: true, min: 1, max: 90 },
  includeOptionalStop: { type: 'boolean', coerce: true },
  enRouteStopover: { type: 'string', max: 240 },
  customStops: { type: 'string', max: 500 },
  withChauffeur: { type: 'boolean', coerce: true },
  rentalMode: { type: 'string', max: 120 },
  basePackage: { type: 'string', max: 120 },
  plannedHours: { type: 'number', coerce: true, min: 1, max: 72 },
  plannedKilometers: { type: 'number', coerce: true, min: 1, max: 5000 },
  extraHours: { type: 'number', coerce: true, min: 0, max: 72 },
  extraKm: { type: 'number', coerce: true, min: 0, max: 5000 },
  preferences: { type: 'string', max: 2000 },
  message: { type: 'string', max: 2000 },
  preferredLanguage: { type: 'string', default: 'en', max: 12 },
  preferredCurrency: { type: 'string', default: 'INR', max: 8 },
  estimatedAmountINR: { type: 'number', coerce: true, min: 0, max: 10000000 }
};

router.post('/', optionalAuth, validateBody(createInquirySchema), createInquiry);
router.get('/', requireAuth(['admin']), listInquiries);

module.exports = router;
