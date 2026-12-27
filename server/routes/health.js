const express = require('express');
const mongoose = require('mongoose');
const { sendSuccess } = require('../utils/apiResponse');

const router = express.Router();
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
    brand: 'Sawariya Tour and Travels',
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
