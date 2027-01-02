const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { Booking, Package, Vehicle, User } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { toSlug } = require('../utils/slugify');
const { estimateFareFromDb, getActivePricingConfig } = require('../services/pricingEngine');
const {
  isValidEmail,
  sendBookingEmails,
  serializeDocWithDelivery,
  resolveOrBeginSubmission
} = require('../services/emailService');

function generateBookingNumber() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `STT-BK-${year}-${suffix}`;
}

function buildBookingLookup(idOrNumber) {
  const clean = String(idOrNumber || '').trim();
  if (mongoose.Types.ObjectId.isValid(clean)) {
    return { $or: [{ _id: clean }, { bookingNumber: clean.toUpperCase() }] };
  }
  return { bookingNumber: clean.toUpperCase() };
}

function toPlain(doc) {
  if (!doc) return null;
  return typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
}

async function resolvePackageDoc({ packageId, packageSlug }) {
  if (packageId && mongoose.Types.ObjectId.isValid(String(packageId))) {
    const byId = await Package.findOne({ _id: packageId, published: true });
    if (byId) return toPlain(byId);
  }
  if (packageSlug) {
    const bySlug = await Package.findOne({ slug: toSlug(packageSlug), published: true });
    if (bySlug) return toPlain(bySlug);
  }
  return null;
}

async function resolveVehicleDoc({ vehicleId, vehicle }) {
  if (vehicleId && mongoose.Types.ObjectId.isValid(String(vehicleId))) {
    const byId = await Vehicle.findOne({ _id: vehicleId, active: true });
    if (byId) return toPlain(byId);
  }
  if (vehicle) {
    const list = await Vehicle.find({ active: true }).sort({ sortOrder: 1 });
    const cleanSlug = toSlug(vehicle);
    const cleanLower = String(vehicle).trim().toLowerCase();
    const matched = list.map(toPlain).find((v) =>
      (v.slug || '').toLowerCase() === cleanSlug ||
      (v.name || '').toLowerCase() === cleanLower ||
      (v.shortName || '').toLowerCase() === cleanLower
    );
    if (matched) return matched;
  }
  return null;
}

const createBooking = asyncHandler(async (req, res) => {
  const body = req.body;
  const bookingType = body.bookingType || (body.packageSlug || body.packageId ? 'package' : body.routeSlug ? 'route' : body.plannedHours ? 'rental_12h' : 'custom_trip');

  const submission = await resolveOrBeginSubmission(req, 'booking', {
    bookingType,
    packageId: body.packageId || '',
    packageSlug: body.packageSlug || '',
    packageTier: body.packageTier || '',
    routeSlug: body.routeSlug || '',
    vehicle: body.vehicle || body.vehicleId || '',
    pickupCity: body.pickupCity || '',
    destinationCity: body.destinationCity || '',
    pickupDate: body.pickupDate || '',
    pickupTime: body.pickupTime || '',
    customerEmail: body.customerEmail || ''
  });

  if (submission.duplicate) {
    return sendSuccess(res, {
      statusCode: 200,
      data: { booking: submission.doc, deduplicated: true },
      message: 'Booking request already received',
      legacy: { booking: submission.doc, deduplicated: true }
    });
  }

  let committed = false;
  try {
    let customerProfile = null;
    try {
      customerProfile = await User.findById(req.user.id);
    } catch {
      customerProfile = null;
    }

    const resolvedCustomerEmail = body.customerEmail || customerProfile?.email || req.user.email;
    if (resolvedCustomerEmail && !isValidEmail(resolvedCustomerEmail)) {
      throw AppError.badRequest('Please provide a valid email address.', 'VALIDATION_ERROR');
    }

    let packageDoc = null;
    if (bookingType === 'package' || body.packageId || body.packageSlug) {
      packageDoc = await resolvePackageDoc({ packageId: body.packageId, packageSlug: body.packageSlug });
      if (!packageDoc) {
        throw AppError.notFound('Selected tour package not found.');
      }
    }

    const vehicleDoc = await resolveVehicleDoc({ vehicleId: body.vehicleId, vehicle: body.vehicle || packageDoc?.vehicle });

    let pricingBreakdown;
    let finalAmountINR;

    let selectedTier = null;
    if (packageDoc) {
      if (body.packageTier && Array.isArray(packageDoc.tiers) && packageDoc.tiers.length) {
        const requestedTier = String(body.packageTier).trim().toLowerCase();
        selectedTier = packageDoc.tiers.find(
          (t) =>
            String(t.key || '').toLowerCase() === requestedTier ||
            String(t.label || '').toLowerCase() === requestedTier
        ) || null;
        if (!selectedTier) {
          throw AppError.badRequest(`Requested package tier "${body.packageTier}" is not valid for this tour.`);
        }
      }
      const config = await getActivePricingConfig();
      const baseINR = Number(selectedTier ? selectedTier.priceINR : (packageDoc.priceINR || 0));
      const gstRatePercent = Number(config.gstRatePercent ?? 0);
      const gstINR = Math.round(baseINR * (gstRatePercent / 100));
      finalAmountINR = baseINR + gstINR;
      pricingBreakdown = {
        mode: 'package',
        packageSlug: packageDoc.slug,
        packageTier: selectedTier ? selectedTier.label : undefined,
        tierVehicle: selectedTier ? selectedTier.vehicle : undefined,
        tierHotel: selectedTier ? selectedTier.hotel : undefined,
        baseINR,
        driverAllowanceINR: 0,
        extrasINR: 0,
        discountINR: 0,
        subtotalINR: baseINR,
        gstRatePercent,
        gstINR,
        estimatedTotalINR: finalAmountINR,
        currency: body.preferredCurrency || 'INR'
      };
    } else {
      const est = await estimateFareFromDb({
        mode: bookingType,
        routeSlug: body.routeSlug,
        tripType: body.tripType,
        tripDays: body.days,
        includeOptionalStop: body.includeOptionalStop,
        vehicle: vehicleDoc?.slug || body.vehicle,
        withChauffeur: body.withChauffeur,
        hours: body.plannedHours,
        kilometers: body.plannedKilometers,
        days: body.days,
        nights: body.nights,
        accommodation: body.accommodation,
        cities: body.cities,
        citiesCount: body.citiesCount,
        distanceKm: body.distanceKm,
        currency: body.preferredCurrency || 'INR'
      });
      finalAmountINR = est.estimatedTotalINR;
      pricingBreakdown = {
        mode: est.mode,
        baseINR: est.baseINR,
        driverAllowanceINR: est.driverAllowanceINR,
        extrasINR: est.extrasINR,
        discountINR: est.discountINR,
        subtotalINR: est.subtotalINR,
        gstRatePercent: est.gstRatePercent,
        gstINR: est.gstINR,
        estimatedTotalINR: est.estimatedTotalINR,
        currency: est.currency,
        breakdown: est.breakdown
      };
    }

    const booking = await Booking.create({
      bookingNumber: generateBookingNumber(),
      customerId: req.user.id,
      customerName: body.customerName || customerProfile?.name || req.user.name,
      customerPhone: body.customerPhone || customerProfile?.phone,
      customerEmail: resolvedCustomerEmail,
      inquiryId: body.inquiryId,
      packageId: packageDoc?._id,
      packageSlug: packageDoc?.slug,
      packageTitle: packageDoc?.title,
      vehicleId: vehicleDoc?._id,
      vehicleSlug: vehicleDoc?.slug,
      vehicleName: selectedTier?.vehicle || vehicleDoc?.name || body.vehicle || packageDoc?.vehicle,
      bookingType,
      routeSlug: body.routeSlug,
      pickupCity: body.pickupCity || packageDoc?.cities?.[0],
      destinationCity: body.destinationCity || packageDoc?.cities?.[packageDoc?.cities?.length - 1],
      pickupDate: body.pickupDate,
      pickupTime: body.pickupTime,
      days: body.days || packageDoc?.days,
      nights: body.nights ?? packageDoc?.nights,
      adults: body.adults ?? 2,
      children: body.children ?? 0,
      accommodation: selectedTier?.hotel || body.accommodation,
      withChauffeur: body.withChauffeur,
      plannedHours: body.plannedHours,
      plannedKilometers: body.plannedKilometers,
      includeOptionalStop: body.includeOptionalStop,
      tripType: body.tripType,
      specialRequests: body.specialRequests,
      pricingBreakdown,
      finalAmountINR,
      preferredCurrency: body.preferredCurrency || 'INR',
      bookingStatus: 'Pending Confirmation',
      paymentStatus: 'Unpaid'
    });

    // Separate email delivery pipeline — failures NEVER lose or roll back the saved MongoDB booking
    const emailDelivery = await sendBookingEmails(booking, { BookingModel: Booking });
    const responseBooking = serializeDocWithDelivery(booking, emailDelivery);

    committed = true;
    submission.commit(responseBooking);

    return sendSuccess(res, {
      statusCode: 201,
      data: { booking: responseBooking, emailDelivery },
      message: 'Booking request created successfully',
      legacy: { booking: responseBooking }
    });
  } finally {
    if (!committed) {
      submission.abort();
    }
  }
});

const listMyBookings = asyncHandler(async (req, res) => {
  const items = await Booking.find({ customerId: req.user.id }).sort({ createdAt: -1 });
  return sendSuccess(res, {
    data: { items },
    message: 'Bookings fetched',
    legacy: { items }
  });
});

const getBookingById = asyncHandler(async (req, res) => {
  const lookup = buildBookingLookup(req.params.id);
  const booking = await Booking.findOne(lookup);
  if (!booking) {
    throw AppError.notFound('Booking not found.');
  }

  const isOwner = String(booking.customerId) === String(req.user.id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw AppError.forbidden('You do not have permission to view this booking.');
  }

  return sendSuccess(res, {
    data: { booking },
    message: 'Booking fetched',
    legacy: { booking }
  });
});

const cancelMyBooking = asyncHandler(async (req, res) => {
  const lookup = buildBookingLookup(req.params.id);
  const booking = await Booking.findOne(lookup);
  if (!booking) {
    throw AppError.notFound('Booking not found.');
  }

  // Strictly owner-only cancellation
  if (String(booking.customerId) !== String(req.user.id)) {
    throw AppError.forbidden('Only the booking owner can cancel this booking.');
  }

  if (booking.bookingStatus === 'Cancelled') {
    throw AppError.badRequest('Booking is already cancelled.', 'ALREADY_CANCELLED');
  }

  if (booking.bookingStatus === 'Completed') {
    throw AppError.badRequest('Completed bookings cannot be cancelled.', 'CANNOT_CANCEL_COMPLETED');
  }

  const updated = await Booking.findOneAndUpdate(
    { _id: booking._id },
    {
      $set: {
        bookingStatus: 'Cancelled',
        cancelledAt: new Date(),
        ...(req.body?.reason ? { cancellationReason: String(req.body.reason).trim() } : {})
      }
    },
    { new: true, runValidators: true }
  );

  return sendSuccess(res, {
    data: { booking: updated },
    message: 'Booking cancelled',
    legacy: { booking: updated }
  });
});

const listAllBookings = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.bookingStatus) filter.bookingStatus = String(req.query.bookingStatus).trim();
  if (req.query.paymentStatus) filter.paymentStatus = String(req.query.paymentStatus).trim();
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
  const items = await Booking.find(filter).sort({ createdAt: -1 }).limit(limit);
  return sendSuccess(res, {
    data: { items },
    message: 'All bookings fetched',
    legacy: { items }
  });
});

const adminUpdateBooking = asyncHandler(async (req, res) => {
  const lookup = buildBookingLookup(req.params.id);
  const updated = await Booking.findOneAndUpdate(
    lookup,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!updated) {
    throw AppError.notFound('Booking not found.');
  }
  return sendSuccess(res, {
    data: { booking: updated },
    message: 'Booking updated',
    legacy: { booking: updated }
  });
});

const adminDeleteBooking = asyncHandler(async (req, res) => {
  const lookup = buildBookingLookup(req.params.id);
  const removed = await Booking.findOneAndDelete(lookup);
  if (!removed) {
    throw AppError.notFound('Booking not found.');
  }
  return sendSuccess(res, {
    data: { id: removed._id, bookingNumber: removed.bookingNumber },
    message: 'Booking deleted'
  });
});

const adminResendBookingEmail = asyncHandler(async (req, res) => {
  const lookup = buildBookingLookup(req.params.id);
  const booking = await Booking.findOne(lookup);
  if (!booking) {
    throw AppError.notFound('Booking not found.');
  }

  const emailDelivery = await sendBookingEmails(booking, {
    target: req.body?.target || 'all',
    force: Boolean(req.body?.force),
    BookingModel: Booking
  });
  const responseBooking = serializeDocWithDelivery(booking, emailDelivery);

  return sendSuccess(res, {
    data: { booking: responseBooking, emailDelivery },
    message: 'Booking email notifications processed',
    legacy: { booking: responseBooking }
  });
});

module.exports = {
  createBooking,
  listMyBookings,
  getBookingById,
  cancelMyBooking,
  listAllBookings,
  adminUpdateBooking,
  adminDeleteBooking,
  adminResendBookingEmail
};
