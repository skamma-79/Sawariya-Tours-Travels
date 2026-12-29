const express = require('express');
const {
  listVehicles,
  getVehicle,
  createVehicle,
  updateVehicle,
  deleteVehicle
} = require('../controllers/vehicleController');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const createVehicleSchema = {
  slug: { type: 'slug', min: 2, max: 80 },
  name: { type: 'string', required: true, min: 2, max: 120 },
  shortName: { type: 'string', max: 80 },
  category: { type: 'string', required: true, max: 80 },
  heroImage: { type: 'string', max: 500 },
  gallery: { type: 'array', max: 12 },
  specs: { type: 'object' },
  pricing: { type: 'object' },
  passengers: { type: 'string', max: 40 },
  luggage: { type: 'string', max: 40 },
  ac: { type: 'boolean', coerce: true },
  rental12h80kmINR: { type: 'number', coerce: true, min: 0 },
  basePackageHours: { type: 'integer', coerce: true, min: 1, max: 72 },
  basePackageKm: { type: 'number', coerce: true, min: 1, max: 2000 },
  chauffeurFee12hINR: { type: 'number', coerce: true, min: 0 },
  extraHourINR: { type: 'number', coerce: true, min: 0 },
  ratePerKmINR: { type: 'number', coerce: true, min: 0 },
  perDayMinINR: { type: 'number', coerce: true, min: 0 },
  idealFor: { type: 'string', max: 200 },
  cabinNote: { type: 'string', max: 400 },
  bestFor: { type: 'string', max: 200 },
  tags: { type: 'array', max: 20 },
  ownershipType: { type: 'string', enum: ['owned', 'contracted', 'partner'] },
  status: { type: 'string', enum: ['Available', 'Limited', 'Maintenance', 'Booked', 'Unavailable'] },
  active: { type: 'boolean', coerce: true },
  sortOrder: { type: 'integer', coerce: true, min: 0 }
};

const updateVehicleSchema = {
  ...createVehicleSchema,
  name: { type: 'string', min: 2, max: 120 },
  category: { type: 'string', max: 80 }
};

router.get('/', listVehicles);
router.get('/:slugOrId', getVehicle);
router.post('/', requireAuth(['admin']), validateBody(createVehicleSchema), createVehicle);
router.put('/:slugOrId', requireAuth(['admin']), validateBody(updateVehicleSchema), updateVehicle);
router.delete('/:slugOrId', requireAuth(['admin']), deleteVehicle);

module.exports = router;
