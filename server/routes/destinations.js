const express = require('express');
const {
  listStates,
  getStateBySlug,
  getCityBySlugs,
  createState,
  updateState,
  deleteState,
  createCity,
  updateCity,
  deleteCity
} = require('../controllers/destinationController');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const createStateSchema = {
  name: { type: 'string', required: true, min: 2, max: 100 },
  slug: { type: 'slug', min: 2, max: 100 },
  themeName: { type: 'string', max: 100 },
  tagline: { type: 'string', max: 200 },
  eyebrow: { type: 'string', max: 160 },
  heroImage: { type: 'string', max: 500 },
  cardImage: { type: 'string', max: 500 },
  intro: { type: 'string', max: 2000 },
  bestTime: { type: 'string', max: 160 },
  idealDuration: { type: 'string', max: 160 },
  suggestedDays: { type: 'integer', coerce: true, min: 1, max: 60 },
  suggestedNights: { type: 'integer', coerce: true, min: 0, max: 60 },
  suggestedCitiesText: { type: 'string', max: 300 },
  defaultAccommodation: { type: 'string', max: 120 },
  recommendedVehicle: { type: 'string', max: 160 },
  arrivalHubs: { type: 'string', max: 300 },
  travelTip: { type: 'string', max: 1000 },
  highlights: { type: 'array' },
  hotelTiers: { type: 'array' },
  sampleRoute: { type: 'array' },
  relatedPackageSlugs: { type: 'array' },
  heroSlides: { type: 'array' },
  showInExplore: { type: 'boolean', coerce: true },
  showInRideBooking: { type: 'boolean', coerce: true },
  featuredOrder: { type: 'integer', coerce: true, min: 0 },
  active: { type: 'boolean', coerce: true }
};

const updateStateSchema = {
  ...createStateSchema,
  name: { type: 'string', min: 2, max: 100 }
};

const createCitySchema = {
  name: { type: 'string', required: true, min: 2, max: 100 },
  slug: { type: 'slug', min: 2, max: 100 },
  stateId: { type: 'string', max: 64 },
  stateSlug: { type: 'slug', min: 2, max: 100 },
  subtitle: { type: 'string', max: 200 },
  description: { type: 'string', max: 2000 },
  image: { type: 'string', max: 500 },
  homeCardImage: { type: 'string', max: 500 },
  attractions: { type: 'array' },
  highlights: { type: 'array' },
  idealStay: { type: 'string', max: 160 },
  hotelNote: { type: 'string', max: 600 },
  isFeaturedHome: { type: 'boolean', coerce: true },
  sortOrder: { type: 'integer', coerce: true, min: 0 },
  active: { type: 'boolean', coerce: true }
};

const updateCitySchema = {
  ...createCitySchema,
  name: { type: 'string', min: 2, max: 100 }
};

// Public routes
router.get('/states', listStates);
router.get('/states/:slug', getStateBySlug);
router.get('/states/:stateSlug/cities/:citySlug', getCityBySlugs);

// Admin CRUD routes
router.post('/states', requireAuth(['admin']), validateBody(createStateSchema), createState);
router.put('/states/:slugOrId', requireAuth(['admin']), validateBody(updateStateSchema), updateState);
router.delete('/states/:slugOrId', requireAuth(['admin']), deleteState);

router.post('/cities', requireAuth(['admin']), validateBody(createCitySchema), createCity);
router.put('/cities/:idOrSlug', requireAuth(['admin']), validateBody(updateCitySchema), updateCity);
router.delete('/cities/:idOrSlug', requireAuth(['admin']), deleteCity);

module.exports = router;
