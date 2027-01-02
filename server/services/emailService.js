const crypto = require('node:crypto');
const mongoose = require('mongoose');
const {
  getRawMailConfig,
  getTransporter,
  getClientAdminUrl,
  sanitizeMailerError
} = require('../config/mailer');
const { sanitizeHeaderText } = require('../templates/emailLayout');
const { buildBookingConfirmationTemplate } = require('../templates/bookingConfirmation');
const { buildBookingNotificationTemplate } = require('../templates/bookingNotification');
const { buildInquiryConfirmationTemplate } = require('../templates/inquiryConfirmation');
const { buildInquiryNotificationTemplate } = require('../templates/inquiryNotification');
const { buildReviewAcknowledgementTemplate } = require('../templates/reviewAcknowledgement');

const STRICT_EMAIL_RE = /^[^\s@<>()[\]\\,;:\"]+@[^\s@<>()[\]\\,;:\"]+\.[^\s@<>()[\]\\,;:\"]{2,}$/;

const TRANSIENT_ERROR_CODES = new Set([
  'ECONNECTION',
  'ETIMEDOUT',
  'ESOCKET',
  'ECONNRESET',
  'EPIPE',
  'EAI_AGAIN',
  'ENOTFOUND'
]);

// Bounded in-memory idempotency tracking across requests & notification dispatches
const sentChannelCache = new Map();
const inFlightDispatches = new Map();
const submissionDedupeCache = new Map();
const inFlightSubmissions = new Map();

const MAX_SENT_CACHE_SIZE = 2000;
const MAX_SUBMISSION_CACHE_SIZE = 1000;
const SUBMISSION_FINGERPRINT_TTL_MS = 15000;
const IDEMPOTENCY_KEY_TTL_MS = 10 * 60 * 1000;

function trimMapSize(map, maxSize) {
  while (map.size > maxSize) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
}

function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  if (/[\r\n\u0000-\u001F\u007F]/.test(email)) return false;
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 160) return false;
  return STRICT_EMAIL_RE.test(trimmed);
}

function normalizeEmail(email) {
  if (!isValidEmail(email)) return '';
  return email.trim().toLowerCase();
}

function maskEmailForLog(email) {
  const clean = normalizeEmail(email);
  if (!clean) return 'invalid-or-empty';
  const [local, domain] = clean.split('@');
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientSmtpError(err) {
  const code = String(err?.code || '').toUpperCase();
  if (TRANSIENT_ERROR_CODES.has(code)) return true;
  const responseCode = Number(err?.responseCode);
  return Number.isInteger(responseCode) && responseCode >= 400 && responseCode < 500;
}

function toPublicSafeErrorSummary(err, { configured = true } = {}) {
  if (!configured) {
    return 'Email service not configured';
  }
  const code = String(err?.code || '').toUpperCase();
  const responseCode = Number(err?.responseCode);
  if (code === 'EAUTH' || responseCode === 535) {
    return 'Email authentication unavailable';
  }
  if (TRANSIENT_ERROR_CODES.has(code) || (responseCode >= 400 && responseCode < 500)) {
    return 'Temporary email delivery issue';
  }
  return 'Email delivery failed';
}

function buildSentKey(kind, recordKey, channel) {
  return `${kind}:${recordKey}:${channel}`;
}

function hasChannelAlreadySent(doc, kind, recordKey, channel) {
  if (doc?.emailDelivery?.[channel]?.status === 'sent') {
    return true;
  }
  const entry = sentChannelCache.get(buildSentKey(kind, recordKey, channel));
  return Boolean(entry && entry.status === 'sent');
}

function recordChannelSentCache(kind, recordKey, channel, meta) {
  sentChannelCache.set(buildSentKey(kind, recordKey, channel), {
    ...meta,
    recordedAt: Date.now()
  });
  trimMapSize(sentChannelCache, MAX_SENT_CACHE_SIZE);
}

async function sendMailWithRetry({
  to,
  subject,
  html,
  text,
  replyTo,
  kind,
  recordKey,
  channel,
  maxAttempts = 2,
  retryDelayMs = 150
}) {
  const recipient = normalizeEmail(to);
  if (!recipient) {
    return {
      status: 'skipped',
      recipient: '',
      attempts: 0,
      lastError: 'No valid recipient email address'
    };
  }

  const mailCfg = getRawMailConfig();
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(`[MAILER] ${kind}:${recordKey}:${channel} failed (SMTP credentials not configured)`);
    return {
      status: 'failed',
      recipient: maskEmailForLog(recipient),
      attempts: 0,
      lastError: toPublicSafeErrorSummary(null, { configured: false })
    };
  }

  const fromAddress = mailCfg.user || mailCfg.businessEmail;
  const mailOptions = {
    from: `"${sanitizeHeaderText(mailCfg.fromName, 100)}" <${sanitizeHeaderText(fromAddress, 160)}>`,
    to: sanitizeHeaderText(recipient, 160),
    subject: sanitizeHeaderText(subject, 180),
    html,
    text,
    ...(replyTo && isValidEmail(replyTo) ? { replyTo: sanitizeHeaderText(replyTo, 160) } : {})
  };

  let attempts = 0;
  let lastErr = null;

  while (attempts < maxAttempts) {
    attempts += 1;
    try {
      const info = await transporter.sendMail(mailOptions);
      const messageId = sanitizeHeaderText(info?.messageId || '', 160);
      const result = {
        status: 'sent',
        recipient: maskEmailForLog(recipient),
        attempts,
        messageId,
        sentAt: new Date()
      };
      recordChannelSentCache(kind, recordKey, channel, result);
      console.info(
        `[MAILER] ${kind}:${recordKey}:${channel} sent to ${maskEmailForLog(recipient)} (attempt=${attempts})`
      );
      return result;
    } catch (err) {
      lastErr = err;
      const transient = isTransientSmtpError(err);
      const safeErr = sanitizeMailerError(err);
      console.warn(
        `[MAILER] ${kind}:${recordKey}:${channel} attempt ${attempts}/${maxAttempts} failed (${safeErr})`
      );
      if (!transient || attempts >= maxAttempts) {
        break;
      }
      await sleep(retryDelayMs * attempts);
    }
  }

  return {
    status: 'failed',
    recipient: maskEmailForLog(recipient),
    attempts,
    lastError: toPublicSafeErrorSummary(lastErr, { configured: true })
  };
}

function canPersistModelUpdate(Model) {
  if (!Model || typeof Model.findOneAndUpdate !== 'function') return false;
  if (mongoose.connection.readyState === 1) return true;
  return Model.findOneAndUpdate !== mongoose.Model.findOneAndUpdate;
}

async function persistEmailDelivery(Model, doc, deliveryState) {
  if (!doc || !doc._id || !canPersistModelUpdate(Model)) {
    return;
  }
  try {
    await Model.findOneAndUpdate(
      { _id: doc._id },
      { $set: { emailDelivery: deliveryState } },
      { new: true }
    );
  } catch (err) {
    console.warn(`[MAILER] Failed persisting emailDelivery status: ${sanitizeMailerError(err)}`);
  }
}

function serializeDocWithDelivery(doc, emailDelivery) {
  const plain = doc && typeof doc.toJSON === 'function' ? doc.toJSON() : { ...(doc || {}) };
  plain.emailDelivery = emailDelivery;
  return plain;
}

async function sendBookingEmails(bookingDoc, options = {}) {
  const booking = bookingDoc && typeof bookingDoc.toJSON === 'function'
    ? bookingDoc.toJSON()
    : { ...(bookingDoc || {}) };
  const recordKey = String(booking.bookingNumber || booking._id || '');
  const target = options.target || 'all';
  const force = Boolean(options.force);
  const inFlightKey = `booking:${recordKey}:${target}:${force ? 'force' : 'once'}`;

  if (!force && inFlightDispatches.has(inFlightKey)) {
    return inFlightDispatches.get(inFlightKey);
  }

  const run = async () => {
    const mailCfg = getRawMailConfig();
    const adminUrl = getClientAdminUrl();
    const existing = booking.emailDelivery || {};

    let customerResult = existing.customer || { status: 'skipped', attempts: 0 };
    let businessResult = existing.business || { status: 'skipped', attempts: 0 };

    // 1. Customer Booking Request Confirmation
    if (target === 'all' || target === 'customer') {
      if (!force && hasChannelAlreadySent(booking, 'booking', recordKey, 'customer')) {
        customerResult = existing.customer?.status === 'sent'
          ? existing.customer
          : sentChannelCache.get(buildSentKey('booking', recordKey, 'customer'));
      } else if (!isValidEmail(booking.customerEmail)) {
        customerResult = {
          status: 'skipped',
          recipient: '',
          attempts: 0,
          lastError: 'Customer email not provided or invalid'
        };
      } else {
        const template = buildBookingConfirmationTemplate(booking, {
          businessEmail: mailCfg.businessEmail
        });
        customerResult = await sendMailWithRetry({
          to: booking.customerEmail,
          subject: template.subject,
          html: template.html,
          text: template.text,
          replyTo: mailCfg.businessEmail,
          kind: 'booking',
          recordKey,
          channel: 'customer',
          retryDelayMs: options.retryDelayMs
        });
      }
    }

    // 2. Business Owner Booking Notification
    if (target === 'all' || target === 'business') {
      if (!force && hasChannelAlreadySent(booking, 'booking', recordKey, 'business')) {
        businessResult = existing.business?.status === 'sent'
          ? existing.business
          : sentChannelCache.get(buildSentKey('booking', recordKey, 'business'));
      } else {
        const template = buildBookingNotificationTemplate(booking, {
          businessEmail: mailCfg.businessEmail,
          adminUrl
        });
        businessResult = await sendMailWithRetry({
          to: mailCfg.businessEmail,
          subject: template.subject,
          html: template.html,
          text: template.text,
          replyTo: isValidEmail(booking.customerEmail) ? booking.customerEmail : undefined,
          kind: 'booking',
          recordKey,
          channel: 'business',
          retryDelayMs: options.retryDelayMs
        });
      }
    }

    const emailDelivery = {
      customer: customerResult,
      business: businessResult,
      lastAttemptAt: new Date()
    };

    if (options.BookingModel) {
      await persistEmailDelivery(options.BookingModel, booking, emailDelivery);
    }

    return emailDelivery;
  };

  const promise = run().catch((err) => {
    console.warn(`[MAILER] Unexpected booking notification failure: ${sanitizeMailerError(err)}`);
    return {
      customer: { status: 'failed', attempts: 0, lastError: 'Email notification failed' },
      business: { status: 'failed', attempts: 0, lastError: 'Email notification failed' },
      lastAttemptAt: new Date()
    };
  }).finally(() => {
    inFlightDispatches.delete(inFlightKey);
  });

  inFlightDispatches.set(inFlightKey, promise);
  return promise;
}

async function sendInquiryEmails(inquiryDoc, options = {}) {
  const inquiry = inquiryDoc && typeof inquiryDoc.toJSON === 'function'
    ? inquiryDoc.toJSON()
    : { ...(inquiryDoc || {}) };
  const recordKey = String(inquiry.referenceId || inquiry._id || '');
  const target = options.target || 'all';
  const force = Boolean(options.force);
  const inFlightKey = `inquiry:${recordKey}:${target}:${force ? 'force' : 'once'}`;

  if (!force && inFlightDispatches.has(inFlightKey)) {
    return inFlightDispatches.get(inFlightKey);
  }

  const run = async () => {
    const mailCfg = getRawMailConfig();
    const adminUrl = getClientAdminUrl();
    const existing = inquiry.emailDelivery || {};

    let customerResult = existing.customer || { status: 'skipped', attempts: 0 };
    let businessResult = existing.business || { status: 'skipped', attempts: 0 };

    // 1. Customer Inquiry Acknowledgment (only when customer provided a valid email)
    if (target === 'all' || target === 'customer') {
      if (!force && hasChannelAlreadySent(inquiry, 'inquiry', recordKey, 'customer')) {
        customerResult = existing.customer?.status === 'sent'
          ? existing.customer
          : sentChannelCache.get(buildSentKey('inquiry', recordKey, 'customer'));
      } else if (!isValidEmail(inquiry.email)) {
        customerResult = {
          status: 'skipped',
          recipient: '',
          attempts: 0,
          lastError: 'Customer email not provided'
        };
      } else {
        const template = buildInquiryConfirmationTemplate(inquiry, {
          businessEmail: mailCfg.businessEmail
        });
        customerResult = await sendMailWithRetry({
          to: inquiry.email,
          subject: template.subject,
          html: template.html,
          text: template.text,
          replyTo: mailCfg.businessEmail,
          kind: 'inquiry',
          recordKey,
          channel: 'customer',
          retryDelayMs: options.retryDelayMs
        });
      }
    }

    // 2. Business Owner Inquiry Notification
    if (target === 'all' || target === 'business') {
      if (!force && hasChannelAlreadySent(inquiry, 'inquiry', recordKey, 'business')) {
        businessResult = existing.business?.status === 'sent'
          ? existing.business
          : sentChannelCache.get(buildSentKey('inquiry', recordKey, 'business'));
      } else {
        const template = buildInquiryNotificationTemplate(inquiry, {
          businessEmail: mailCfg.businessEmail,
          adminUrl
        });
        businessResult = await sendMailWithRetry({
          to: mailCfg.businessEmail,
          subject: template.subject,
          html: template.html,
          text: template.text,
          replyTo: isValidEmail(inquiry.email) ? inquiry.email : undefined,
          kind: 'inquiry',
          recordKey,
          channel: 'business',
          retryDelayMs: options.retryDelayMs
        });
      }
    }

    const emailDelivery = {
      customer: customerResult,
      business: businessResult,
      lastAttemptAt: new Date()
    };

    if (options.InquiryModel) {
      await persistEmailDelivery(options.InquiryModel, inquiry, emailDelivery);
    }

    return emailDelivery;
  };

  const promise = run().catch((err) => {
    console.warn(`[MAILER] Unexpected inquiry notification failure: ${sanitizeMailerError(err)}`);
    return {
      customer: { status: 'failed', attempts: 0, lastError: 'Email notification failed' },
      business: { status: 'failed', attempts: 0, lastError: 'Email notification failed' },
      lastAttemptAt: new Date()
    };
  }).finally(() => {
    inFlightDispatches.delete(inFlightKey);
  });

  inFlightDispatches.set(inFlightKey, promise);
  return promise;
}

function buildSubmissionKeys(req, scope, fingerprintParts = {}) {
  const headerKeyRaw = req?.get?.('idempotency-key') || req?.get?.('x-idempotency-key') || req?.body?.idempotencyKey;
  const headerKey = typeof headerKeyRaw === 'string'
    ? headerKeyRaw.replace(/[\r\n\u0000-\u001F\u007F]/g, '').trim().slice(0, 128)
    : '';

  const stableString = JSON.stringify(fingerprintParts, Object.keys(fingerprintParts).sort());
  const fpHash = crypto.createHash('sha256').update(`${scope}:${stableString}`).digest('hex').slice(0, 24);

  const actorScope = req?.user?.id ? `u:${req.user.id}` : `ip:${req?.ip || 'anon'}`;
  const keys = [];
  if (headerKey) {
    keys.push({
      cacheKey: `${scope}:idem:${actorScope}:${headerKey}`,
      ttlMs: IDEMPOTENCY_KEY_TTL_MS
    });
  }
  keys.push({
    cacheKey: `${scope}:fp:${actorScope}:${fpHash}`,
    ttlMs: SUBMISSION_FINGERPRINT_TTL_MS
  });

  return keys;
}

async function resolveOrBeginSubmission(req, scope, fingerprintParts) {
  const keys = buildSubmissionKeys(req, scope, fingerprintParts);
  const now = Date.now();

  for (const { cacheKey, ttlMs } of keys) {
    if (inFlightSubmissions.has(cacheKey)) {
      const existing = await inFlightSubmissions.get(cacheKey);
      if (existing) {
        return { duplicate: true, doc: existing };
      }
    }

    const cached = submissionDedupeCache.get(cacheKey);
    if (cached && now - cached.at <= ttlMs) {
      return { duplicate: true, doc: cached.doc };
    }
    if (cached) {
      submissionDedupeCache.delete(cacheKey);
    }
  }

  let resolveLock;
  let rejectLock;
  const lockPromise = new Promise((resolve, reject) => {
    resolveLock = resolve;
    rejectLock = reject;
  });
  // Prevent unhandled rejection if caller fails without someone awaiting the lock
  lockPromise.catch(() => {});

  for (const { cacheKey } of keys) {
    inFlightSubmissions.set(cacheKey, lockPromise);
  }

  return {
    duplicate: false,
    commit(savedDoc) {
      const completedAt = Date.now();
      for (const { cacheKey } of keys) {
        submissionDedupeCache.set(cacheKey, { doc: savedDoc, at: completedAt });
        inFlightSubmissions.delete(cacheKey);
      }
      trimMapSize(submissionDedupeCache, MAX_SUBMISSION_CACHE_SIZE);
      resolveLock(savedDoc);
    },
    abort() {
      for (const { cacheKey } of keys) {
        inFlightSubmissions.delete(cacheKey);
      }
      resolveLock(null);
    }
  };
}

function resetEmailServiceState() {
  sentChannelCache.clear();
  inFlightDispatches.clear();
  submissionDedupeCache.clear();
  inFlightSubmissions.clear();
}

async function sendReviewAcknowledgementEmail(review, options = {}) {
  const email = normalizeEmail(review?.customerEmail || '');
  if (!email) {
    return { status: 'skipped', recipient: '', attempts: 0 };
  }
  const mailCfg = getRawMailConfig();
  const template = buildReviewAcknowledgementTemplate(review, {
    businessEmail: mailCfg.businessEmail
  });
  return sendMailWithRetry({
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
    replyTo: mailCfg.businessEmail,
    kind: 'review',
    recordKey: String(review._id || review.slug || Date.now()),
    channel: 'customer',
    maxAttempts: 2,
    retryDelayMs: options.retryDelayMs ?? 150
  });
}

module.exports = {
  isValidEmail,
  normalizeEmail,
  maskEmailForLog,
  sendBookingEmails,
  sendInquiryEmails,
  sendReviewAcknowledgementEmail,
  serializeDocWithDelivery,
  resolveOrBeginSubmission,
  resetEmailServiceState
};
