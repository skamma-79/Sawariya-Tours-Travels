const { Inquiry } = require('../models');

async function createInquiry(req, res, next) {
  try {
    const inquiry = await Inquiry.create(req.body);
    res.status(201).json({ message: 'Inquiry saved', inquiry });
  } catch (err) {
    next(err);
  }
}

async function listInquiries(req, res, next) {
  try {
    const items = await Inquiry.find().sort({ createdAt: -1 }).limit(100);
    res.json({ items });
  } catch (err) {
    next(err);
  }
}

module.exports = { createInquiry, listInquiries };
