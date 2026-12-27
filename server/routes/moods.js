const express = require('express');
const {
  listMoods,
  getMood,
  createMood,
  updateMood,
  deleteMood
} = require('../controllers/moodController');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const createMoodSchema = {
  name: { type: 'string', required: true, min: 2, max: 100 },
  slug: { type: 'slug', min: 2, max: 100 },
  description: { type: 'string', max: 400 },
  eyebrow: { type: 'string', max: 120 },
  tagline: { type: 'string', max: 300 },
  image: { type: 'string', max: 500 },
  icon: { type: 'string', max: 60 },
  layout: { type: 'string', max: 60 },
  badge: { type: 'string', max: 120 },
  state: { type: 'string', max: 80 },
  stateId: { type: 'string', max: 80 },
  primaryCity: { type: 'string', max: 80 },
  cities: { type: 'string', max: 240 },
  days: { type: 'integer', coerce: true, min: 1, max: 60 },
  nights: { type: 'integer', coerce: true, min: 0, max: 60 },
  accommodation: { type: 'string', max: 100 },
  vehicle: { type: 'string', max: 120 },
  packageSlug: { type: 'string', max: 120 },
  details: { type: 'object' },
  sortOrder: { type: 'integer', coerce: true, min: 0 },
  active: { type: 'boolean', coerce: true }
};

const updateMoodSchema = {
  ...createMoodSchema,
  name: { type: 'string', min: 2, max: 100 }
};

router.get('/', listMoods);
router.get('/:slugOrId', getMood);
router.post('/', requireAuth(['admin']), validateBody(createMoodSchema), createMood);
router.put('/:slugOrId', requireAuth(['admin']), validateBody(updateMoodSchema), updateMood);
router.delete('/:slugOrId', requireAuth(['admin']), deleteMood);

module.exports = router;
