const express = require('express');
const mongoose = require('mongoose');
const { sendSuccess } = require('../utils/apiResponse');
const { getPublicMailConfig } = require('../config/mailer');

const router = express.Router();
const { version } = require('../package.json');
const DB_STATUS_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

router.get('/', (_req, res) => {
  const database = DB_STATUS_MAP[mongoose.connection.readyState] || 'unknown';
  const payload = {
    status: 'ok',
    availability: 'online',
    service: 'Sawariya Tour and Travels API',
    version,
    brand: 'Sawariya Tour and Travels',
    product: {
      category: 'Travel and chauffeur services',
      features: [
        'Tour packages and destinations',
        'Vehicle rentals and outstation routes',
        'Bookings, inquiries, and pricing'
      ]
    },
    integrations: {
      database,
      translationProvider: process.env.GOOGLE_TRANSLATE_API_KEY ? 'Google Cloud Translation' : 'MyMemory',
      emailAutomation: getPublicMailConfig().configured ? 'configured' : 'not_configured'
    },
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    db: database,
    database,
    dbName: mongoose.connection.name || null
  };
  return sendSuccess(res, {
    data: payload,
    message: 'Service healthy',
    legacy: payload
  });
});

module.exports = router;
