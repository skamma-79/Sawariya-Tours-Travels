const express = require('express');
const {
  createBooking,
  listMyBookings,
  getBookingById,
  cancelMyBooking
} = require('../controllers/bookingController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const createBookingSchema = {
  bookingType: { type: 'string', enum: ['package', 'route', 'rental_12h', 'custom_trip'] },
  customerName: { type: 'string', min: 2, max: 120 },
  customerPhone: { type: 'phone' },
  customerEmail: { type: 'email', max: 160 },
  inquiryId: { type: 'string', max: 64 },
  packageId: { type: 'string', max: 64 },
  packageSlug: { type: 'string', max: 140 },
  packageTier: { type: 'string', max: 60 },
  vehicleId: { type: 'string', max: 64 },
  vehicle: { type: 'string', max: 120 },
  routeSlug: { type: 'string', max: 140 },
  pickupCity: { type: 'string', max: 120 },
  destinationCity: { type: 'string', max: 120 },
  pickupDate: { type: 'string', max: 40 },
  pickupTime: { type: 'string', max: 40 },
  days: { type: 'integer', coerce: true, min: 1, max: 90 },
  nights: { type: 'integer', coerce: true, min: 0, max: 90 },
  adults: { type: 'integer', coerce: true, min: 1, max: 100 },
  children: { type: 'integer', coerce: true, min: 0, max: 100 },
  accommodation: { type: 'string', max: 100 },
  withChauffeur: { type: 'boolean', coerce: true },
  plannedHours: { type: 'number', coerce: true, min: 1, max: 72 },
  plannedKilometers: { type: 'number', coerce: true, min: 1, max: 5000 },
  includeOptionalStop: { type: 'boolean', coerce: true },
  tripType: { type: 'string', max: 40 },
  distanceKm: { type: 'number', coerce: true, min: 0, max: 25000 },
  specialRequests: { type: 'string', max: 2000 },
  preferredCurrency: { type: 'string', default: 'INR', max: 8 }
};

const cancelBookingSchema = {
  reason: { type: 'string', max: 500 }
};

router.post('/', protect, validateBody(createBookingSchema), createBooking);
router.get('/my', protect, listMyBookings);
router.get('/:id', protect, getBookingById);
router.patch('/:id/cancel', protect, validateBody(cancelBookingSchema), cancelMyBooking);

module.exports = router;
