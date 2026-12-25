const express = require('express');
const { createInquiry, listInquiries } = require('../controllers/inquiryController');
const { calculateEstimatedFare } = require('../services/pricingEngine');
const { Package, Vehicle } = require('../models');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/health', (_req, res) => res.json({ status: 'ok', brand: 'Sawariya Tours and Travels' }));
router.post('/inquiries', createInquiry);
router.get('/inquiries', requireAuth(['admin']), listInquiries);

router.post('/pricing/estimate', (req, res) => {
  res.json(calculateEstimatedFare(req.body || {}));
});

router.get('/packages', async (_req, res, next) => {
  try {
    const items = await Package.find({ published: true }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (err) { next(err); }
});

router.get('/vehicles', async (_req, res, next) => {
  try {
    const items = await Vehicle.find({ active: true });
    res.json({ items });
  } catch (err) { next(err); }
});

module.exports = router;
