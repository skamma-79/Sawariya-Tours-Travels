const express = require('express');
const healthRoutes = require('./health');
const translateRoutes = require('./translate');
const authRoutes = require('./auth');
const vehicleRoutes = require('./vehicles');
const packageRoutes = require('./packages');
const moodRoutes = require('./moods');
const destinationRoutes = require('./destinations');
const routeRoutes = require('./routes');
const pricingRoutes = require('./pricing');
const inquiryRoutes = require('./inquiries');
const bookingRoutes = require('./bookings');
const reviewRoutes = require('./reviews');
const adminRoutes = require('./admin');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/translate', translateRoutes);
router.use('/auth', authRoutes);
router.use('/vehicles', vehicleRoutes);
router.use('/packages', packageRoutes);
router.use('/moods', moodRoutes);
router.use('/destinations', destinationRoutes);
router.use('/routes', routeRoutes);
router.use('/pricing', pricingRoutes);
router.use('/inquiries', inquiryRoutes);
router.use('/bookings', bookingRoutes);
router.use('/reviews', reviewRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
