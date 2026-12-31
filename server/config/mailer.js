const crypto = require('node:crypto');
const nodemailer = require('nodemailer');

const DEFAULT_BUSINESS_EMAIL = 'info@sawariyatourtravels.in';
const DEFAULT_FROM_NAME = 'Sawariya Tour and Travels';
const DEFAULT_SMTP_HOST = 'smtp.zoho.in';

let cachedTransporter = null;
let cachedSignature = '';
let customTransporterFactory = null;

function isPlaceholderSecret(val = '') {
  return /^(replace-with|your[_-])/i.test(String(val || '').trim());
}

function getRawMailConfig() {
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').trim();
  const explicitHost = String(process.env.SMTP_HOST || '').trim();
  const host = explicitHost || (user && pass ? DEFAULT_SMTP_HOST : '');

  const parsedPort = Number(process.env.SMTP_PORT);
  const port = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535
    ? parsedPort
    : 587;

  const rawSecure = String(process.env.SMTP_SECURE || '').trim().toLowerCase();
  const secure = rawSecure ? rawSecure === 'true' : port === 465;

  const businessEmail = String(process.env.BUSINESS_EMAIL || DEFAULT_BUSINESS_EMAIL).trim() || DEFAULT_BUSINESS_EMAIL;
  const fromName = String(process.env.EMAIL_FROM_NAME || DEFAULT_FROM_NAME).trim() || DEFAULT_FROM_NAME;

  const missingKeys = [];
  if (!explicitHost && !host) missingKeys.push('SMTP_HOST');
  if (!user) missingKeys.push('SMTP_USER');
  if (!pass || isPlaceholderSecret(pass)) missingKeys.push('SMTP_PASS');

  const configured = Boolean(host && port && user && pass && !isPlaceholderSecret(pass));

  return {
    host,
    port,
    secure,
    user,
    pass,
    businessEmail,
    fromName,
    configured,
    missingKeys
  };
}

function getPublicMailConfig() {
  const cfg = getRawMailConfig();
  return {
    configured: cfg.configured,
    host: cfg.host || DEFAULT_SMTP_HOST,
    port: cfg.port,
    secure: cfg.secure,
    userConfigured: Boolean(cfg.user),
    passConfigured: Boolean(cfg.pass && !isPlaceholderSecret(cfg.pass)),
    businessEmail: cfg.businessEmail,
    fromName: cfg.fromName,
    missingKeys: cfg.missingKeys
  };
}

function sanitizeMailerError(err) {
  const cfg = getRawMailConfig();
  let message = String(err?.message || err || 'Unknown SMTP error');
  if (cfg.pass) {
    message = message.split(cfg.pass).join('[REDACTED]');
  }
  return message.replace(/[\r\n]+/g, ' ').slice(0, 300);
}

function buildConfigSignature(cfg) {
  const digest = crypto
    .createHash('sha256')
    .update(`${cfg.host}|${cfg.port}|${cfg.secure}|${cfg.user}|${cfg.pass}`)
    .digest('hex')
    .slice(0, 16);
  return `${customTransporterFactory ? 'mock' : 'smtp'}:${digest}`;
}

function getTransporter() {
  const cfg = getRawMailConfig();
  if (!cfg.configured && !customTransporterFactory) {
    return null;
  }

  const signature = buildConfigSignature(cfg);
  if (cachedTransporter && cachedSignature === signature) {
    return cachedTransporter;
  }

  const transportOptions = {
    host: cfg.host || DEFAULT_SMTP_HOST,
    port: cfg.port,
    secure: cfg.secure,
    requireTLS: !cfg.secure,
    auth: cfg.user && cfg.pass ? { user: cfg.user, pass: cfg.pass } : undefined,
    pool: true,
    maxConnections: 3,
    maxMessages: 50,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    tls: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true
    }
  };

  if (cachedTransporter && typeof cachedTransporter.close === 'function') {
    try {
      cachedTransporter.close();
    } catch {
      // Ignore close failures on stale transporters
    }
  }

  cachedTransporter = customTransporterFactory
    ? customTransporterFactory(transportOptions, getPublicMailConfig())
    : nodemailer.createTransport(transportOptions);
  cachedSignature = signature;

  return cachedTransporter;
}

async function verifySmtpConnection() {
  const cfg = getRawMailConfig();
  if (!cfg.configured && !customTransporterFactory) {
    return {
      ok: false,
      configured: false,
      reason: 'Missing or placeholder SMTP credentials',
      missingKeys: cfg.missingKeys,
      host: cfg.host || DEFAULT_SMTP_HOST,
      port: cfg.port,
      secure: cfg.secure,
      businessEmail: cfg.businessEmail
    };
  }

  try {
    const transporter = getTransporter();
    if (!transporter || typeof transporter.verify !== 'function') {
      return {
        ok: false,
        configured: cfg.configured,
        reason: 'Nodemailer transporter unavailable',
        businessEmail: cfg.businessEmail
      };
    }

    await transporter.verify();
    return {
      ok: true,
      configured: cfg.configured,
      host: cfg.host || DEFAULT_SMTP_HOST,
      port: cfg.port,
      secure: cfg.secure,
      businessEmail: cfg.businessEmail
    };
  } catch (err) {
    return {
      ok: false,
      configured: cfg.configured,
      host: cfg.host || DEFAULT_SMTP_HOST,
      port: cfg.port,
      secure: cfg.secure,
      businessEmail: cfg.businessEmail,
      error: sanitizeMailerError(err)
    };
  }
}

function getClientAdminUrl() {
  const explicit = String(process.env.APP_BASE_URL || process.env.CLIENT_URL || '').trim();
  if (explicit) {
    return `${explicit.replace(/\/+$/, '')}/admin`;
  }
  const origins = String(process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const httpsOrigin = origins.find((o) => o.startsWith('https://'));
  const selected = httpsOrigin || origins[0] || 'https://sawariya-tours-travels.vercel.app';
  return `${selected}/admin`;
}

function setTransporterFactory(factory) {
  customTransporterFactory = typeof factory === 'function' ? factory : null;
  if (cachedTransporter && typeof cachedTransporter.close === 'function') {
    try {
      cachedTransporter.close();
    } catch {
      // Ignore cleanup error
    }
  }
  cachedTransporter = null;
  cachedSignature = '';
}

function resetMailer() {
  setTransporterFactory(null);
}

module.exports = {
  DEFAULT_BUSINESS_EMAIL,
  DEFAULT_FROM_NAME,
  DEFAULT_SMTP_HOST,
  getRawMailConfig,
  getPublicMailConfig,
  sanitizeMailerError,
  getTransporter,
  verifySmtpConnection,
  getClientAdminUrl,
  setTransporterFactory,
  resetMailer
};
