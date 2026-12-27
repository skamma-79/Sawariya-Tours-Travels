const express = require('express');
const rateLimit = require('express-rate-limit');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { validateBody } = require('../middleware/validate');
const { SUPPORTED_LANGUAGES, translateTexts } = require('../services/translationService');
const { sendSuccess } = require('../utils/apiResponse');

const router = express.Router();

const translationRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false
});

const translateBodySchema = {
  target: {
    type: 'string',
    required: true,
    enum: Array.from(SUPPORTED_LANGUAGES)
  },
  texts: {
    type: 'array',
    required: true,
    min: 1,
    max: 80,
    custom: (arr) => {
      if (arr.some((item) => typeof item !== 'string' || item.length > 10000)) {
        return 'Each entry in texts must be a string up to 10000 characters.';
      }
      return true;
    }
  }
};

router.post('/', translationRateLimit, validateBody(translateBodySchema), asyncHandler(async (req, res) => {
  const { target, texts } = req.body;
  if (texts.reduce((total, text) => total + text.length, 0) > 40000) {
    throw new AppError(413, 'Translation request is too large.', { code: 'PAYLOAD_TOO_LARGE' });
  }

  const result = await translateTexts(texts, target);
  return sendSuccess(res, {
    data: result,
    message: 'Translations generated',
    legacy: result
  });
}));

module.exports = router;
