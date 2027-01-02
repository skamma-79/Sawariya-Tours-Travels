require('dotenv').config();
const express = require('express');
const compression = require('compression');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { connectDB, disconnectDB, maskMongoUri } = require('./config/db');
const apiRoutes = require('./routes');
const { createReviewRateLimiter } = require('./routes/reviews');
const { AppError, notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const DEFAULT_PRODUCTION_ORIGINS = [
  'https://sawariya-tours-travels.vercel.app',
  'http://localhost:5173'
];

const LOCAL_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173'
];

function parseAllowedOrigins(rawOrigin = process.env.CLIENT_ORIGIN, nodeEnv = process.env.NODE_ENV) {
  const entries = String(rawOrigin || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (entries.length > 0) {
    if (nodeEnv === 'production' || entries.includes('*')) {
      return entries;
    }
    return Array.from(new Set([...entries, ...LOCAL_DEV_ORIGINS]));
  }

  if (nodeEnv === 'production') {
    return [...DEFAULT_PRODUCTION_ORIGINS];
  }

  return Array.from(new Set([...LOCAL_DEV_ORIGINS, 'https://sawariya-tours-travels.vercel.app']));
}

function buildCorsOptions(rawOrigin = process.env.CLIENT_ORIGIN, nodeEnv = process.env.NODE_ENV) {
  const allowedOrigins = parseAllowedOrigins(rawOrigin, nodeEnv);
  const allowAll = allowedOrigins.includes('*');

  return {
    origin(origin, callback) {
      if (!origin || allowAll) {
        return callback(null, true);
      }
      const normalizedOrigin = origin.trim().replace(/\/+$/, '');
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(AppError.forbidden(`Origin "${origin}" is not allowed by CORS.`, 'CORS_FORBIDDEN'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Idempotency-Key'],
    credentials: !allowAll,
    optionsSuccessStatus: 204
  };
}

function createApp(options = {}) {
  const app = express();
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV;
  const corsOptions = buildCorsOptions(options.clientOrigin ?? process.env.CLIENT_ORIGIN, nodeEnv);

  app.set('trust proxy', 1);
  app.locals.enableReviewRateLimit = options.enableReviewRateLimit ?? options.enableRateLimit !== false;
  if (options.reviewRateLimitMax || options.reviewRateLimitWindowMs) {
    app.locals.customReviewRateLimiter = createReviewRateLimiter({
      max: options.reviewRateLimitMax,
      windowMs: options.reviewRateLimitWindowMs
    });
  }
  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  if (options.enableRateLimit !== false) {
    app.use(
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: nodeEnv === 'production' ? 1000 : 5000,
        skip: (req) => req.path === '/api/health',
        standardHeaders: true,
        legacyHeaders: false
      })
    );
  }

  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });
  app.use('/api', apiRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

async function startServer() {
  const PORT = Number(process.env.PORT) || 5000;

  try {
    await connectDB();
  } catch (err) {
    console.error('[Startup Error]', maskMongoUri(err?.message || String(err)));
    process.exit(1);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sawariya API running on port ${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`[Server] ${signal} received; shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = {
  app,
  createApp,
  startServer,
  parseAllowedOrigins,
  buildCorsOptions
};
