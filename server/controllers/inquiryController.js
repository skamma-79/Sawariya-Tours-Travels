const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { Inquiry } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { estimateFareFromDb } = require('../services/pricingEngine');
const {
  isValidEmail,
  sendInquiryEmails,
  serializeDocWithDelivery,
  resolveOrBeginSubmission
} = require('../services/emailService');

function generateInquiryRef() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `STT-INQ-${year}-${suffix}`;
}

async function computeAuthoritativePricing(body = {}) {
  const service = String(body.serviceCategory || '');

  if (service === 'Flexible Car Rental' || body.plannedHours !== undefined) {
    return estimateFareFromDb({
      mode: 'rental_12h',
      vehicle: body.vehicle,
      withChauffeur: body.withChauffeur,
      hours: body.plannedHours,
      kilometers: body.plannedKilometers,
      currency: body.preferredCurrency || 'INR'
    });
  }

  if (body.fixedRouteSlug || service === 'All-Inclusive One-Way Cab') {
    return estimateFareFromDb({
      mode: 'fixed_one_way',
      fixedRouteSlug: body.fixedRouteSlug || body.routeSlug,
      vehicle: body.vehicle,
      currency: body.preferredCurrency || 'INR'
    });
  }

  if (service === 'Outstation Route Booking' || body.routeSlug || body.selectedRoute) {
    return estimateFareFromDb({
      mode: 'route',
      routeSlug: body.routeSlug,
      selectedRoute: body.selectedRoute,
      tripType: body.tripType,
      tripDays: body.tripDays || body.days,
      includeOptionalStop: body.includeOptionalStop ?? Boolean(body.enRouteStopover && body.enRouteStopover !== 'Direct Highway Transfer'),
      distanceKm: body.distanceKm,
      vehicle: body.vehicle,
      currency: body.preferredCurrency || 'INR'
    });
  }

  if (service === 'Custom Trip Builder' || body.days !== undefined) {
    return estimateFareFromDb({
      mode: 'custom_trip',
      days: body.days,
      nights: body.nights,
      accommodation: body.accommodation,
      cities: body.cities,
      citiesCount: body.citiesCount,
      vehicle: body.vehicle,
      currency: body.preferredCurrency || 'INR'
    });
  }

  return null;
}

const createInquiry = asyncHandler(async (req, res) => {
  // Never trust client-supplied totals or statuses — drop and recompute server-side from MongoDB
  const {
    estimatedAmountINR: _ignoredClientEstimate,
    pricingBreakdown: _ignoredBreakdown,
    status: _ignoredStatus,
    referenceId: _ignoredRef,
    customerId: _ignoredCustomer,
    ...cleanBody
  } = req.body;

  if (cleanBody.email && !isValidEmail(cleanBody.email)) {
    throw AppError.badRequest('Please provide a valid email address.', 'VALIDATION_ERROR');
  }

  const submission = await resolveOrBeginSubmission(req, 'inquiry', {
    phone: cleanBody.phone || '',
    email: cleanBody.email || '',
    serviceCategory: cleanBody.serviceCategory || '',
    destinationState: cleanBody.destinationState || cleanBody.state || '',
    pickup: cleanBody.pickup || '',
    destination: cleanBody.destination || '',
    pickupDate: cleanBody.pickupDate || '',
    selectedRoute: cleanBody.selectedRoute || cleanBody.routeSlug || cleanBody.fixedRouteSlug || '',
    vehicle: cleanBody.vehicle || '',
    plannedHours: cleanBody.plannedHours ?? '',
    plannedKilometers: cleanBody.plannedKilometers ?? '',
    message: cleanBody.message || ''
  });

  if (submission.duplicate) {
    return sendSuccess(res, {
      statusCode: 200,
      data: { inquiry: submission.doc, deduplicated: true },
      message: 'Inquiry already received',
      legacy: { inquiry: submission.doc, deduplicated: true }
    });
  }

  let committed = false;
  try {
    const payload = {
      ...cleanBody,
      referenceId: generateInquiryRef(),
      ...(req.user?.id ? { customerId: req.user.id } : {}),
      status: 'Inquiry Received'
    };

    const authoritativeEstimate = await computeAuthoritativePricing(cleanBody);
    if (authoritativeEstimate) {
      payload.estimatedAmountINR = authoritativeEstimate.estimatedTotalINR;
      payload.pricingBreakdown = {
        mode: authoritativeEstimate.mode,
        baseINR: authoritativeEstimate.baseINR,
        driverAllowanceINR: authoritativeEstimate.driverAllowanceINR,
        extrasINR: authoritativeEstimate.extrasINR,
        discountINR: authoritativeEstimate.discountINR,
        subtotalINR: authoritativeEstimate.subtotalINR,
        gstINR: authoritativeEstimate.gstINR,
        estimatedTotalINR: authoritativeEstimate.estimatedTotalINR
      };
    }

    const inquiry = await Inquiry.create(payload);

    // Separate email delivery pipeline — failures NEVER lose or roll back the saved MongoDB inquiry
    const emailDelivery = await sendInquiryEmails(inquiry, { InquiryModel: Inquiry });
    const responseInquiry = serializeDocWithDelivery(inquiry, emailDelivery);

    committed = true;
    submission.commit(responseInquiry);

    return sendSuccess(res, {
      statusCode: 201,
      data: { inquiry: responseInquiry, emailDelivery },
      message: 'Inquiry saved',
      legacy: { inquiry: responseInquiry }
    });
  } finally {
    if (!committed) {
      submission.abort();
    }
  }
});

const listInquiries = asyncHandler(async (req, res) => {
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
  const filter = {};
  if (req.query.status) {
    filter.status = String(req.query.status).trim();
  }
  const items = await Inquiry.find(filter).sort({ createdAt: -1 }).limit(limit);
  return sendSuccess(res, {
    data: { items },
    message: 'Inquiries fetched',
    legacy: { items }
  });
});

const updateInquiry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const lookup = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { referenceId: id };
  const updated = await Inquiry.findOneAndUpdate(
    lookup,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!updated) {
    throw AppError.notFound('Inquiry not found.');
  }
  return sendSuccess(res, {
    data: { inquiry: updated },
    message: 'Inquiry updated',
    legacy: { inquiry: updated }
  });
});

const deleteInquiry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const lookup = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { referenceId: id };
  const removed = await Inquiry.findOneAndDelete(lookup);
  if (!removed) {
    throw AppError.notFound('Inquiry not found.');
  }
  return sendSuccess(res, {
    data: { id: removed._id, referenceId: removed.referenceId },
    message: 'Inquiry deleted'
  });
});

const adminResendInquiryEmail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const lookup = mongoose.Types.ObjectId.isValid(id)
    ? { _id: id }
    : { referenceId: String(id || '').trim().toUpperCase() };
  const inquiry = await Inquiry.findOne(lookup);
  if (!inquiry) {
    throw AppError.notFound('Inquiry not found.');
  }

  const emailDelivery = await sendInquiryEmails(inquiry, {
    target: req.body?.target || 'all',
    force: Boolean(req.body?.force),
    InquiryModel: Inquiry
  });
  const responseInquiry = serializeDocWithDelivery(inquiry, emailDelivery);

  return sendSuccess(res, {
    data: { inquiry: responseInquiry, emailDelivery },
    message: 'Inquiry email notifications processed',
    legacy: { inquiry: responseInquiry }
  });
});

module.exports = {
  createInquiry,
  listInquiries,
  updateInquiry,
  deleteInquiry,
  adminResendInquiryEmail
};
