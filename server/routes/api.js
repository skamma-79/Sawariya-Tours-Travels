const express = require('express');
const { createInquiry, listInquiries } = require('../controllers/inquiryController');
const { calculateEstimatedFare } = require('../services/pricingEngine');
const { Package, Vehicle } = require('../models');
const { requireAuth } = require('../middleware/auth');
const translationRateLimit = require('express-rate-limit')({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false
});

const router = express.Router();

const SUPPORTED_LANGUAGES = new Set(['hi', 'fr', 'it', 'de', 'es', 'ru', 'ja', 'ko', 'pt', 'nl', 'zh', 'ar']);
const LANG_CODE_MAP = { zh: 'zh-CN' };
const serverTranslationCache = new Map();
const MAX_CACHE_ENTRIES = 15000;
const INVALID_PROVIDER_TEXT = /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID TARGET|NO QUERY SPECIFIED/i;

const cacheSet = (key, value) => {
  if (serverTranslationCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = serverTranslationCache.keys().next().value;
    serverTranslationCache.delete(firstKey);
  }
  serverTranslationCache.set(key, value);
};

async function translateViaCloudApi(texts, target, apiKey) {
  const upstream = await fetch('https://translation.googleapis.com/language/translate/v2', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({ q: texts, source: 'en', target, format: 'text' })
  });
  const payload = await upstream.json();
  if (!upstream.ok) {
    const error = new Error(payload.error?.message || 'Translation provider request failed.');
    error.status = upstream.status === 429 ? 429 : 502;
    throw error;
  }
  const translations = payload.data?.translations?.map((item) => item.translatedText);
  if (!Array.isArray(translations) || translations.length !== texts.length) {
    throw new Error('Translation provider returned an incomplete result.');
  }
  return translations;
}

async function fetchGtxSingle(text, target) {
  const tl = LANG_CODE_MAP[target] || target;
  const response = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(tl)}&dt=t`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      'User-Agent': 'Mozilla/5.0'
    },
    body: new URLSearchParams({ q: text }).toString()
  });
  if (!response.ok) {
    throw new Error(`GTX returned ${response.status}`);
  }
  const data = await response.json();
  if (!Array.isArray(data?.[0])) {
    throw new Error('Unexpected GTX payload');
  }
  return data[0].map((part) => part?.[0] || '').join('');
}

async function fetchChromeExtSingle(text, target) {
  const tl = LANG_CODE_MAP[target] || target;
  const response = await fetch(`https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(text)}`, {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  if (!response.ok) {
    throw new Error(`dict-chrome-ex returned ${response.status}`);
  }
  const data = await response.json();
  if (Array.isArray(data) && typeof data[0] === 'string') return data[0];
  if (Array.isArray(data?.sentences)) return data.sentences.map((s) => s?.trans || '').join('');
  throw new Error('Unexpected dict-chrome-ex payload');
}

async function fetchMyMemorySingle(text, target) {
  if (text.length > 480) throw new Error('Text exceeds MyMemory safe limit');
  const tl = LANG_CODE_MAP[target] || target;
  const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${encodeURIComponent(tl)}`);
  if (!response.ok) throw new Error(`MyMemory returned ${response.status}`);
  const data = await response.json();
  const translated = data?.responseData?.translatedText;
  if (
    data?.responseStatus !== 200 ||
    typeof translated !== 'string' ||
    !translated.trim() ||
    INVALID_PROVIDER_TEXT.test(translated)
  ) {
    throw new Error('Invalid MyMemory translation');
  }
  return translated;
}

async function translateSingleFallback(text, target) {
  try {
    return await fetchGtxSingle(text, target);
  } catch {
    try {
      return await fetchChromeExtSingle(text, target);
    } catch {
      return fetchMyMemorySingle(text, target);
    }
  }
}

async function translateChunkWithGtx(chunk, target) {
  if (chunk.length === 1) {
    return [await translateSingleFallback(chunk[0], target)];
  }
  const sanitized = chunk.map((text) => text.replace(/\r?\n/g, ' {{STT_NL}} '));
  try {
    const translatedCombined = await fetchGtxSingle(sanitized.join('\n'), target);
    const lines = translatedCombined.split(/\r?\n/);
    if (lines.length === chunk.length && lines.every((line, idx) => !chunk[idx].trim() || line.trim())) {
      return lines.map((line) => line.replace(/\s*\{\{STT_NL\}\}\s*/g, '\n').trim());
    }
  } catch {
    // Fall through to per-item translation to preserve exact 1-to-1 alignment.
  }

  const results = new Array(chunk.length);
  const concurrency = 4;
  let cursor = 0;
  const worker = async () => {
    while (cursor < chunk.length) {
      const idx = cursor++;
      try {
        results[idx] = await translateSingleFallback(chunk[idx], target);
      } catch {
        results[idx] = '';
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, chunk.length) }, worker));
  return results;
}

async function translateFree(texts, target) {
  const output = new Array(texts.length);
  const uncachedIndices = [];
  texts.forEach((text, index) => {
    const cached = serverTranslationCache.get(`${target}:${text}`);
    if (typeof cached === 'string') output[index] = cached;
    else uncachedIndices.push(index);
  });

  const chunks = [];
  let currentChunk = [];
  let currentLen = 0;
  for (const idx of uncachedIndices) {
    const text = texts[idx];
    if (currentChunk.length && (currentChunk.length >= 8 || currentLen + text.length > 900)) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentLen = 0;
    }
    currentChunk.push({ idx, text });
    currentLen += text.length + 1;
  }
  if (currentChunk.length) chunks.push(currentChunk);

  for (const chunk of chunks) {
    const translated = await translateChunkWithGtx(chunk.map((item) => item.text), target);
    chunk.forEach((item, pos) => {
      const value = translated[pos];
      if (value && !INVALID_PROVIDER_TEXT.test(value)) {
        output[item.idx] = value;
        cacheSet(`${target}:${item.text}`, value);
      } else {
        output[item.idx] = '';
      }
    });
  }
  return output;
}

router.get('/health', (_req, res) => res.json({ status: 'ok', brand: 'Sawariya Tour and Travels' }));

router.post('/translate', translationRateLimit, async (req, res, next) => {
  const { target, texts } = req.body || {};
  if (
    !SUPPORTED_LANGUAGES.has(target) ||
    !Array.isArray(texts) ||
    texts.length < 1 ||
    texts.length > 80 ||
    texts.some((text) => typeof text !== 'string' || text.length > 10000)
  ) {
    return res.status(400).json({ error: 'Provide a supported target language and up to 80 text strings.' });
  }
  if (texts.reduce((total, text) => total + text.length, 0) > 40000) {
    return res.status(413).json({ error: 'Translation request is too large.' });
  }

  const apiKey = process.env.GOOGLE_TRANSLATE_API_KEY;
  try {
    if (apiKey) {
      const uncached = [];
      const output = new Array(texts.length);
      texts.forEach((text, index) => {
        const cached = serverTranslationCache.get(`${target}:${text}`);
        if (typeof cached === 'string') output[index] = cached;
        else uncached.push({ index, text });
      });
      if (uncached.length) {
        const translated = await translateViaCloudApi(uncached.map((item) => item.text), target, apiKey);
        uncached.forEach((item, pos) => {
          output[item.index] = translated[pos];
          cacheSet(`${target}:${item.text}`, translated[pos]);
        });
      }
      return res.json({ translations: output, provider: 'google-cloud' });
    }

    const translations = await translateFree(texts, target);
    return res.json({ translations, provider: 'google-free' });
  } catch (error) {
    return next(error);
  }
});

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
