const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const { Booking, Inquiry, Package, Vehicle, Route, PricingConfig, User } = require('../models');
const { createApp } = require('../server');
const {
  getPublicMailConfig,
  verifySmtpConnection,
  setTransporterFactory,
  resetMailer,
  sanitizeMailerError
} = require('../config/mailer');
const {
  sendBookingEmails,
  sendInquiryEmails,
  resetEmailServiceState
} = require('../services/emailService');
const { packagesSeed } = require('../scripts/seeds/seedPackages');
const { vehiclesSeed } = require('../scripts/seeds/seedVehicles');
const { routesSeed, pricingConfigSeed } = require('../scripts/seeds/seedRoutesPricing');

function matchesQuery(doc, query = {}) {
  for (const [k, v] of Object.entries(query)) {
    if (k === '$or') {
      if (!v.some((sub) => matchesQuery(doc, sub))) return false;
      continue;
    }
    if (k === '_id') {
      if (String(doc[k]) !== String(v)) return false;
      continue;
    }
    if (doc[k] !== v) return false;
  }
  return true;
}

function setupMockEnvironment() {
  const orig = {
    uFindOne: User.findOne,
    uFindById: User.findById,
    uCreate: User.create,
    iFind: Inquiry.find,
    iFindOne: Inquiry.findOne,
    iCreate: Inquiry.create,
    iUpdate: Inquiry.findOneAndUpdate,
    bFind: Booking.find,
    bFindOne: Booking.findOne,
    bCreate: Booking.create,
    bUpdate: Booking.findOneAndUpdate,
    pFindOne: Package.findOne,
    vFind: Vehicle.find,
    rtFindOne: Route.findOne,
    cfgFindOne: PricingConfig.findOne
  };

  const users = [];
  const bookingDocs = [];
  const inquiryDocs = [];
  const sentEmails = [];

  const pkgDocs = packagesSeed.map((p) => ({ _id: new mongoose.Types.ObjectId(), ...p }));
  const vehDocs = vehiclesSeed.map((v) => ({ _id: new mongoose.Types.ObjectId(), ...v }));
  const rtDocs = routesSeed.map((r) => ({ _id: new mongoose.Types.ObjectId(), ...r }));

  User.findOne = async (q = {}) => {
    const f = users.find((d) => matchesQuery(d, q));
    return f ? new User(f) : null;
  };
  User.findById = async (id) => {
    const f = users.find((u) => String(u._id) === String(id));
    return f ? new User(f) : null;
  };
  User.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...payload };
    users.push(doc);
    return new User(doc);
  };

  Inquiry.find = () => ({ sort: () => ({ limit: async () => inquiryDocs.map((d) => new Inquiry(d).toJSON()) }) });
  Inquiry.findOne = async (q = {}) => {
    const f = inquiryDocs.find((d) => matchesQuery(d, q));
    return f ? new Inquiry(f).toJSON() : null;
  };
  Inquiry.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...payload };
    inquiryDocs.push(doc);
    return new Inquiry(doc).toJSON();
  };
  Inquiry.findOneAndUpdate = async (q, u) => {
    const i = inquiryDocs.findIndex((d) => matchesQuery(d, q));
    if (i < 0) return null;
    inquiryDocs[i] = { ...inquiryDocs[i], ...(u.$set || {}) };
    return new Inquiry(inquiryDocs[i]).toJSON();
  };

  Booking.find = () => ({ sort: async () => bookingDocs.map((d) => new Booking(d).toJSON()) });
  Booking.findOne = async (q = {}) => {
    const f = bookingDocs.find((d) => matchesQuery(d, q));
    return f ? new Booking(f).toJSON() : null;
  };
  Booking.create = async (payload) => {
    const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...payload };
    bookingDocs.push(doc);
    return new Booking(doc).toJSON();
  };
  Booking.findOneAndUpdate = async (q, u) => {
    const i = bookingDocs.findIndex((d) => matchesQuery(d, q));
    if (i < 0) return null;
    bookingDocs[i] = { ...bookingDocs[i], ...(u.$set || {}) };
    return new Booking(bookingDocs[i]).toJSON();
  };

  Package.findOne = async (q = {}) => {
    const f = pkgDocs.find((d) => matchesQuery(d, q));
    return f ? new Package(f).toJSON() : null;
  };
  Vehicle.find = (q = {}) => ({
    sort: async () => vehDocs.filter((d) => matchesQuery(d, q)).map((d) => new Vehicle(d).toJSON())
  });
  Route.findOne = async (q = {}) => {
    const f = rtDocs.find((d) => matchesQuery(d, q));
    return f ? new Route(f).toJSON() : null;
  };
  PricingConfig.findOne = async () => pricingConfigSeed[0];

  const origEnv = {
    JWT_SECRET: process.env.JWT_SECRET,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_SECURE: process.env.SMTP_SECURE,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    BUSINESS_EMAIL: process.env.BUSINESS_EMAIL,
    CLIENT_ORIGIN: process.env.CLIENT_ORIGIN
  };

  const restore = () => {
    User.findOne = orig.uFindOne;
    User.findById = orig.uFindById;
    User.create = orig.uCreate;
    Inquiry.find = orig.iFind;
    Inquiry.findOne = orig.iFindOne;
    Inquiry.create = orig.iCreate;
    Inquiry.findOneAndUpdate = orig.iUpdate;
    Booking.find = orig.bFind;
    Booking.findOne = orig.bFindOne;
    Booking.create = orig.bCreate;
    Booking.findOneAndUpdate = orig.bUpdate;
    Package.findOne = orig.pFindOne;
    Vehicle.find = orig.vFind;
    Route.findOne = orig.rtFindOne;
    PricingConfig.findOne = orig.cfgFindOne;

    for (const [k, v] of Object.entries(origEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }

    resetMailer();
    resetEmailServiceState();
  };

  return { users, bookingDocs, inquiryDocs, sentEmails, restore };
}

function installMockSmtp({ sentEmails, behavior = 'succeed', capturedOptions = [] }) {
  let attemptCounter = 0;

  setTransporterFactory((transportOptions) => {
    capturedOptions.push(transportOptions);
    return {
      close() {},
      async verify() {
        if (behavior === 'verify_fail') {
          throw new Error(`535 Authentication failed for ${transportOptions.auth?.pass || ''}`);
        }
        return true;
      },
      async sendMail(mailOptions) {
        attemptCounter += 1;
        if (behavior === 'fail_always') {
          const err = new Error(`SMTP connection refused (pass=${transportOptions.auth?.pass || ''})`);
          err.code = 'EAUTH';
          err.responseCode = 535;
          throw err;
        }
        if (behavior === 'transient_once_then_succeed' && attemptCounter === 1) {
          const err = new Error('Connection timed out');
          err.code = 'ETIMEDOUT';
          throw err;
        }
        sentEmails.push(mailOptions);
        return { messageId: `<mock-${sentEmails.length}@sawariyatourtravels.in>` };
      }
    };
  });
}

test('Automated Booking & Inquiry Email System covers all delivery, validation, idempotency, failure, and security cases', async () => {
  const ctx = setupMockEnvironment();
  process.env.JWT_SECRET = 'email-test-jwt-secret';
  process.env.SMTP_HOST = 'smtp.zoho.in';
  process.env.SMTP_PORT = '587';
  process.env.SMTP_SECURE = 'false';
  process.env.SMTP_USER = 'info@sawariyatourtravels.in';
  process.env.SMTP_PASS = 'super-secret-zoho-app-pw';
  process.env.BUSINESS_EMAIL = 'info@sawariyatourtravels.in';
  process.env.CLIENT_ORIGIN = 'https://sawariya-tours-travels.vercel.app,http://localhost:5173';

  const capturedTransportOptions = [];
  installMockSmtp({
    sentEmails: ctx.sentEmails,
    behavior: 'succeed',
    capturedOptions: capturedTransportOptions
  });

  const server = http.createServer(createApp({ enableRateLimit: false }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    // Seed a real customer via register & generate admin JWT
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aarav Sharma',
        email: 'aarav.guest@example.com',
        phone: '+91 9811122334',
        password: 'Password123!'
      })
    });
    assert.equal(regRes.status, 201);
    const customerToken = (await regRes.json()).data.token;
    const adminToken = jwt.sign({ id: '65a000000000000000008888', role: 'admin', email: 'admin@sawariya.test' }, process.env.JWT_SECRET);

    // Verify safe public SMTP status + TLS config + connectivity (no secret exposed)
    const smtpCheck = await verifySmtpConnection();
    assert.equal(smtpCheck.ok, true);
    assert.equal(smtpCheck.configured, true);
    assert.equal(smtpCheck.businessEmail, 'info@sawariyatourtravels.in');
    assert.equal(capturedTransportOptions[0].requireTLS, true);
    assert.equal(capturedTransportOptions[0].tls.minVersion, 'TLSv1.2');
    assert.equal(JSON.stringify(getPublicMailConfig()).includes('super-secret-zoho-app-pw'), false);

    // 1, 2, 3: Successful booking -> saved in MongoDB + Customer confirmation + Business owner notification
    const bookingPayload = {
      bookingType: 'package',
      packageSlug: 'golden-triangle-classic',
      pickupCity: 'Delhi',
      destinationCity: 'Jaipur',
      pickupDate: '2027-03-10',
      pickupTime: '08:00 AM',
      adults: 2,
      children: 1,
      specialRequests: 'Need baby seat <script>alert("xss")</script>'
    };
    const bkRes = await fetch(`${baseUrl}/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
        'Idempotency-Key': 'bk-idem-001'
      },
      body: JSON.stringify(bookingPayload)
    });
    const bkJson = await bkRes.json();
    assert.equal(bkRes.status, 201);
    assert.equal(ctx.bookingDocs.length, 1);
    assert.equal(bkJson.data.booking.bookingStatus, 'Pending Confirmation');
    assert.equal(bkJson.data.emailDelivery.customer.status, 'sent');
    assert.equal(bkJson.data.emailDelivery.business.status, 'sent');
    assert.equal(ctx.sentEmails.length, 2);

    const customerBkMail = ctx.sentEmails[0];
    const businessBkMail = ctx.sentEmails[1];

    // Customer booking email assertions (honest status, fields, HTML escaping)
    assert.equal(customerBkMail.to, 'aarav.guest@example.com');
    assert.match(customerBkMail.subject, /STT-BK-/);
    assert.match(customerBkMail.html, /Pending Confirmation/);
    assert.match(customerBkMail.html, /26,000/);
    assert.match(customerBkMail.html, /Delhi/);
    assert.match(customerBkMail.html, /Jaipur/);
    assert.match(customerBkMail.html, /\+91 7374817474/);
    assert.match(customerBkMail.html, /info@sawariyatourtravels\.in/);
    assert.equal(customerBkMail.html.includes('<script>alert'), false);
    assert.equal(customerBkMail.html.includes('&lt;script&gt;'), true);
    assert.ok(customerBkMail.text.includes('Pending Confirmation'));
    assert.equal(customerBkMail.text.toLowerCase().includes('driver has been assigned'), false);

    // Business owner booking email assertions (info@sawariyatourtravels.in + admin link)
    assert.equal(businessBkMail.to, 'info@sawariyatourtravels.in');
    assert.match(businessBkMail.subject, /New Booking/);
    assert.match(businessBkMail.html, /\+91 9811122334/);
    assert.match(businessBkMail.html, /aarav\.guest@example\.com/);
    assert.match(businessBkMail.html, /https:\/\/sawariya-tours-travels\.vercel\.app\/admin/);
    assert.equal(businessBkMail.replyTo, 'aarav.guest@example.com');

    // 9a: Duplicate booking request with same Idempotency-Key -> zero duplicate bookings or emails
    const dupBkRes = await fetch(`${baseUrl}/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
        'Idempotency-Key': 'bk-idem-001'
      },
      body: JSON.stringify(bookingPayload)
    });
    assert.equal(dupBkRes.status, 200);
    assert.equal((await dupBkRes.json()).data.deduplicated, true);
    assert.equal(ctx.bookingDocs.length, 1);
    assert.equal(ctx.sentEmails.length, 2);

    // 9b: Service-level idempotency when calling sendBookingEmails again on already-sent doc
    await sendBookingEmails(ctx.bookingDocs[0], { BookingModel: Booking });
    assert.equal(ctx.sentEmails.length, 2);

    // 4, 5, 6: Successful inquiry -> saved in MongoDB + Customer acknowledgment + Business notification
    const inqPayload = {
      name: 'Meera Patel',
      email: 'meera.patel@example.com',
      phone: '+91 9876501234',
      serviceCategory: 'General Contact',
      sourcePage: 'AboutContact',
      pickup: 'Jaipur Airport',
      destination: 'Udaipur',
      pickupDate: '2027-04-02',
      message: 'Family of 4 visiting Udaipur <img src=x onerror=alert(1)>'
    };
    const inqRes = await fetch(`${baseUrl}/inquiries`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': 'inq-idem-001'
      },
      body: JSON.stringify(inqPayload)
    });
    const inqJson = await inqRes.json();
    assert.equal(inqRes.status, 201);
    assert.equal(ctx.inquiryDocs.length, 1);
    assert.equal(inqJson.data.emailDelivery.customer.status, 'sent');
    assert.equal(inqJson.data.emailDelivery.business.status, 'sent');
    assert.equal(ctx.sentEmails.length, 4);

    const customerInqMail = ctx.sentEmails[2];
    const businessInqMail = ctx.sentEmails[3];
    assert.equal(customerInqMail.to, 'meera.patel@example.com');
    assert.match(customerInqMail.subject, /STT-INQ-/);
    assert.match(customerInqMail.html, /Meera Patel/);
    assert.equal(customerInqMail.html.includes('<img src=x'), false);

    assert.equal(businessInqMail.to, 'info@sawariyatourtravels.in');
    assert.match(businessInqMail.subject, /New Inquiry/);
    assert.match(businessInqMail.html, /meera\.patel@example\.com/);
    assert.match(businessInqMail.html, /\+91 9876501234/);
    assert.equal(businessInqMail.replyTo, 'meera.patel@example.com');

    // 9c: Duplicate inquiry submission (rapid double-submit OR same Idempotency-Key) -> No duplicate email
    const dupInqRes = await fetch(`${baseUrl}/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inqPayload)
    });
    assert.equal(dupInqRes.status, 200);
    assert.equal((await dupInqRes.json()).data.deduplicated, true);
    assert.equal(ctx.inquiryDocs.length, 1);
    assert.equal(ctx.sentEmails.length, 4);

    // Inquiry without optional customer email -> Customer mail skipped cleanly, Business notification STILL sent
    const noEmailInqRes = await fetch(`${baseUrl}/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Quick Ride Caller',
        phone: '+91 9988776655',
        serviceCategory: 'Outstation Route Booking',
        pickup: 'Delhi',
        destination: 'Agra'
      })
    });
    const noEmailInqJson = await noEmailInqRes.json();
    assert.equal(noEmailInqRes.status, 201);
    assert.equal(noEmailInqJson.data.emailDelivery.customer.status, 'skipped');
    assert.equal(noEmailInqJson.data.emailDelivery.business.status, 'sent');
    assert.equal(ctx.sentEmails.length, 5);

    // 7: Invalid customer email validation (Inquiry + Booking) -> 400 VALIDATION_ERROR, nothing saved, 0 emails sent
    const badInqEmailRes = await fetch(`${baseUrl}/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Invalid Mail User',
        phone: '+91 9123456780',
        email: 'bad-email<script>@test'
      })
    });
    assert.equal(badInqEmailRes.status, 400);
    assert.equal(ctx.inquiryDocs.length, 2);

    const badBkEmailRes = await fetch(`${baseUrl}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        bookingType: 'package',
        packageSlug: 'golden-triangle-classic',
        customerEmail: 'not-an-email'
      })
    });
    assert.equal(badBkEmailRes.status, 400);
    assert.equal(ctx.bookingDocs.length, 1);
    assert.equal(ctx.sentEmails.length, 5);

    // 8a: SMTP Failure -> Booking & Inquiry MUST remain saved in MongoDB, API returns 201, ZERO secrets leaked
    installMockSmtp({ sentEmails: ctx.sentEmails, behavior: 'fail_always' });
    const failBkRes = await fetch(`${baseUrl}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        bookingType: 'package',
        packageSlug: 'classic-golden-triangle-private-tour',
        pickupDate: '2027-05-12'
      })
    });
    const failBkJson = await failBkRes.json();
    assert.equal(failBkRes.status, 201);
    assert.equal(ctx.bookingDocs.length, 2);
    assert.equal(failBkJson.data.emailDelivery.customer.status, 'failed');
    assert.equal(failBkJson.data.emailDelivery.business.status, 'failed');
    assert.equal(JSON.stringify(failBkJson).includes('super-secret-zoho-app-pw'), false);

    // Admin resend recovers previously failed booking once SMTP works again + RBAC blocks non-admin
    const unauthResend = await fetch(`${baseUrl}/admin/bookings/${failBkJson.data.booking._id}/resend-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: '{}'
    });
    assert.equal(unauthResend.status, 403);

    installMockSmtp({ sentEmails: ctx.sentEmails, behavior: 'succeed' });
    const adminResend = await fetch(`${baseUrl}/admin/bookings/${failBkJson.data.booking._id}/resend-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ target: 'all' })
    });
    const adminResendJson = await adminResend.json();
    assert.equal(adminResend.status, 200);
    assert.equal(adminResendJson.data.emailDelivery.customer.status, 'sent');
    assert.equal(adminResendJson.data.emailDelivery.business.status, 'sent');
    assert.equal(ctx.sentEmails.length, 7);

    // 8b: Transient SMTP error retries automatically and succeeds cleanly
    installMockSmtp({ sentEmails: ctx.sentEmails, behavior: 'transient_once_then_succeed' });
    const retryResult = await sendInquiryEmails({
      _id: new mongoose.Types.ObjectId(),
      referenceId: 'STT-INQ-RETRY-1',
      name: 'Retry Test',
      phone: '+91 9811199999',
      email: 'retry.guest@example.com'
    }, { InquiryModel: Inquiry, retryDelayMs: 5 });
    assert.equal(retryResult.customer.status, 'sent');
    assert.equal(retryResult.customer.attempts, 2);

    // 10: Missing SMTP credentials -> graceful non-crashing handling + saved MongoDB record
    resetMailer();
    delete process.env.SMTP_PASS;
    delete process.env.SMTP_USER;

    const missingCheck = await verifySmtpConnection();
    assert.equal(missingCheck.ok, false);
    assert.equal(missingCheck.configured, false);
    assert.ok(missingCheck.missingKeys.includes('SMTP_PASS'));

    const healthRes = await fetch(`${baseUrl}/health`);
    const healthJson = await healthRes.json();
    assert.equal(healthRes.status, 200);
    assert.equal(healthJson.data.integrations.emailAutomation, 'not_configured');

    const adminEmailStatusRes = await fetch(`${baseUrl}/admin/email-status?verify=1`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const adminEmailStatusJson = await adminEmailStatusRes.json();
    assert.equal(adminEmailStatusRes.status, 200);
    assert.equal(adminEmailStatusJson.data.config.configured, false);
    assert.equal(adminEmailStatusJson.data.connectivity.ok, false);

    const noCredsInqRes = await fetch(`${baseUrl}/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Offline Smtp Guest',
        email: 'offline.guest@example.com',
        phone: '+91 9001122334',
        serviceCategory: 'General Contact',
        message: 'Saved safely even without SMTP env'
      })
    });
    const noCredsInqJson = await noCredsInqRes.json();
    assert.equal(noCredsInqRes.status, 201);
    assert.equal(ctx.inquiryDocs.length, 3);
    assert.equal(noCredsInqJson.data.emailDelivery.customer.status, 'failed');
    assert.equal(noCredsInqJson.data.emailDelivery.business.status, 'failed');

    // Verify sanitizeMailerError never leaks SMTP_PASS
    process.env.SMTP_PASS = 'top-secret-password-value';
    assert.equal(sanitizeMailerError(new Error('Auth failed with top-secret-password-value')).includes('top-secret-password-value'), false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    ctx.restore();
  }
});
