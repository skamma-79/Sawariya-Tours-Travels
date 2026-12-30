const express = require('express');
const {
  listRoutes,
  listOneWayFares,
  getRouteBySlug,
  createRoute,
  updateRoute,
  deleteRoute
} = require('../controllers/routeController');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const createRouteSchema = {
  from: { type: 'string', required: true, min: 2, max: 100 },
  to: { type: 'string', required: true, min: 2, max: 100 },
  slug: { type: 'slug', min: 2, max: 140 },
  route: { type: 'string', max: 200 },
  destinationStateSlug: { type: 'slug', max: 100 },
  distanceKm: { type: 'number', required: true, coerce: true, min: 1, max: 10000 },
  distance: { type: 'string', max: 40 },
  estimatedDuration: { type: 'string', required: true, min: 1, max: 60 },
  durationHours: { type: 'string', max: 20 },
  optionalStops: { type: 'array' },
  sortOrder: { type: 'integer', coerce: true, min: 0 },
  active: { type: 'boolean', coerce: true }
};

const updateRouteSchema = {
  ...createRouteSchema,
  from: { type: 'string', min: 2, max: 100 },
  to: { type: 'string', min: 2, max: 100 },
  distanceKm: { type: 'number', coerce: true, min: 1, max: 10000 },
  estimatedDuration: { type: 'string', min: 1, max: 60 }
};

router.get('/', listRoutes);
router.get('/one-way-fares', listOneWayFares);
router.get('/:slug', getRouteBySlug);
router.post('/', requireAuth(['admin']), validateBody(createRouteSchema), createRoute);
router.put('/:slugOrId', requireAuth(['admin']), validateBody(updateRouteSchema), updateRoute);
router.delete('/:slugOrId', requireAuth(['admin']), deleteRoute);

module.exports = router;
