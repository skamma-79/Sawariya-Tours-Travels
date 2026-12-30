const express = require('express');
const {
  listPackages,
  getPackageBySlug,
  createPackage,
  updatePackage,
  deletePackage
} = require('../controllers/packageController');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const createPackageSchema = {
  slug: { type: 'slug', min: 2, max: 120 },
  title: { type: 'string', required: true, min: 3, max: 200 },
  state: { type: 'string', max: 80 },
  cities: { type: 'array', max: 30 },
  duration: { type: 'string', max: 80 },
  days: { type: 'integer', coerce: true, min: 1, max: 60 },
  nights: { type: 'integer', coerce: true, min: 0, max: 60 },
  arrival: { type: 'string', max: 160 },
  departure: { type: 'string', max: 160 },
  routeSummary: { type: 'string', max: 240 },
  snapshot: { type: 'string', max: 300 },
  highlights: { type: 'array', max: 20 },
  category: { type: 'string', max: 80 },
  mood: { type: 'string', max: 80 },
  moodSlugs: { type: 'array', max: 12 },
  vehicle: { type: 'string', max: 200 },
  priceINR: { type: 'number', required: true, coerce: true, min: 0 },
  priceBasis: { type: 'string', max: 260 },
  hotelInfo: { type: 'string', max: 260 },
  tiers: { type: 'array', max: 10 },
  groupUpgrade: { type: 'string', max: 300 },
  goodToKnow: { type: 'array', max: 20 },
  inclusions: { type: 'array', max: 30 },
  exclusions: { type: 'array', max: 30 },
  itinerary: { type: 'array', max: 60 },
  heroImage: { type: 'string', max: 500 },
  images: { type: 'array', max: 20 },
  isCircuit: { type: 'boolean', coerce: true },
  circuitMeta: { type: 'object' },
  popular: { type: 'boolean', coerce: true },
  featured: { type: 'boolean', coerce: true },
  published: { type: 'boolean', coerce: true },
  sortOrder: { type: 'integer', coerce: true, min: 0 }
};

const updatePackageSchema = {
  ...createPackageSchema,
  title: { type: 'string', min: 3, max: 200 },
  priceINR: { type: 'number', coerce: true, min: 0 }
};

router.get('/', listPackages);
router.get('/:slug', getPackageBySlug);
router.post('/', requireAuth(['admin']), validateBody(createPackageSchema), createPackage);
router.put('/:slug', requireAuth(['admin']), validateBody(updatePackageSchema), updatePackage);
router.delete('/:slug', requireAuth(['admin']), deletePackage);

module.exports = router;
