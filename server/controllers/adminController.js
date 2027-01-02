const mongoose = require('mongoose');
const {
  Inquiry,
  Booking,
  Vehicle,
  Package,
  State,
  City,
  Mood,
  Route,
  Review,
  AdminNotification
} = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { getActivePricingConfig, computeRouteFaresFromConfig } = require('../services/pricingEngine');
const { getPublicMailConfig, verifySmtpConnection } = require('../config/mailer');
const { computeAdminStatsFromList } = require('../services/reviewService');

function toPlain(doc) {
  return doc && typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
}

async function safeList(Model, sortObj = { sortOrder: 1 }) {
  const docs = await Model.find().sort(sortObj);
  return Array.isArray(docs) ? docs.map(toPlain) : [];
}

const getAdminOverview = asyncHandler(async (_req, res) => {
  const [inquiries, bookings, vehicles, packages, states, cities, moods, routes, reviews, unreadNotifCount] = await Promise.all([
    Inquiry.find().sort({ createdAt: -1 }),
    Booking.find().sort({ createdAt: -1 }),
    Vehicle.find().sort({ sortOrder: 1 }),
    Package.find().sort({ featured: -1, sortOrder: 1 }),
    State.find().sort({ featuredOrder: 1 }),
    City.find().sort({ sortOrder: 1 }),
    Mood.find().sort({ sortOrder: 1 }),
    Route.find().sort({ sortOrder: 1 }),
    Review.find().sort({ createdAt: -1 }),
    typeof AdminNotification?.countDocuments === 'function'
      ? AdminNotification.countDocuments({ isRead: false }).catch(() => 0)
      : Promise.resolve(0)
  ]);

  const pendingInquiryStatuses = new Set([
    'Inquiry Received',
    'Pending Confirmation',
    'Quotation Sent',
    'Awaiting Advance Payment'
  ]);

  const reviewStats = computeAdminStatsFromList((reviews || []).map(toPlain));

  const stats = {
    totalInquiries: inquiries.length,
    pendingInquiries: inquiries.filter((i) => pendingInquiryStatuses.has(i.status)).length,
    totalBookings: bookings.length,
    pendingBookings: bookings.filter((b) => b.bookingStatus === 'Pending Confirmation').length,
    activeVehicles: vehicles.filter((v) => v.active !== false).length,
    totalVehicles: vehicles.length,
    publishedPackages: packages.filter((p) => p.published !== false).length,
    totalPackages: packages.length,
    totalStates: states.length,
    totalCities: cities.length,
    totalMoods: moods.length,
    totalRoutes: routes.length,
    totalReviews: reviewStats.total,
    unreadReviews: reviewStats.unread,
    pendingReviews: reviewStats.pending,
    approvedReviews: reviewStats.approved,
    hiddenReviews: reviewStats.hidden,
    avgApprovedReviewRating: reviewStats.avgApprovedRating,
    unreadNotifications: Number(unreadNotifCount) || 0
  };

  return sendSuccess(res, {
    data: { stats },
    message: 'Admin overview fetched',
    legacy: { stats }
  });
});

const listAllVehiclesAdmin = asyncHandler(async (_req, res) => {
  const items = await safeList(Vehicle, { sortOrder: 1, createdAt: 1 });
  return sendSuccess(res, { data: { items }, message: 'All vehicles fetched', legacy: { items } });
});

const listAllPackagesAdmin = asyncHandler(async (_req, res) => {
  const items = await safeList(Package, { featured: -1, sortOrder: 1, createdAt: -1 });
  return sendSuccess(res, { data: { items }, message: 'All packages fetched', legacy: { items } });
});

const listAllStatesAdmin = asyncHandler(async (_req, res) => {
  const [states, cities] = await Promise.all([
    safeList(State, { featuredOrder: 1, name: 1 }),
    safeList(City, { sortOrder: 1, name: 1 })
  ]);

  const citiesByState = new Map();
  for (const city of cities) {
    const list = citiesByState.get(city.stateSlug) || [];
    list.push(city);
    citiesByState.set(city.stateSlug, list);
  }

  const items = states.map((st) => ({
    ...st,
    cities: citiesByState.get(st.slug) || []
  }));

  return sendSuccess(res, { data: { items, cities }, message: 'All destinations fetched', legacy: { items, cities } });
});

const listAllMoodsAdmin = asyncHandler(async (_req, res) => {
  const items = await safeList(Mood, { sortOrder: 1, name: 1 });
  return sendSuccess(res, { data: { items }, message: 'All moods fetched', legacy: { items } });
});

const listAllRoutesAdmin = asyncHandler(async (_req, res) => {
  const [routes, config] = await Promise.all([
    safeList(Route, { sortOrder: 1, from: 1 }),
    getActivePricingConfig()
  ]);

  const items = routes.map((r) => ({
    ...r,
    ...computeRouteFaresFromConfig(r, config)
  }));

  return sendSuccess(res, {
    data: { items, pricingConfig: config },
    message: 'All routes fetched',
    legacy: { items }
  });
});

const getUploadConfig = asyncHandler(async (_req, res) => {
  const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = String(process.env.CLOUDINARY_UPLOAD_PRESET || '').trim();
  const cloudinaryEnabled = Boolean(cloudName && uploadPreset);

  return sendSuccess(res, {
    data: {
      cloudinaryEnabled,
      cloudName: cloudinaryEnabled ? cloudName : '',
      uploadPreset: cloudinaryEnabled ? uploadPreset : ''
    },
    message: 'Upload configuration fetched'
  });
});

const getEmailAutomationStatus = asyncHandler(async (req, res) => {
  const config = getPublicMailConfig();
  const shouldVerify = req.query.verify === '1' || req.query.verify === 'true';
  const connectivity = shouldVerify ? await verifySmtpConnection() : null;

  return sendSuccess(res, {
    data: {
      config,
      ...(connectivity ? { connectivity } : {})
    },
    message: 'Email automation status fetched'
  });
});

const listAdminNotifications = asyncHandler(async (req, res) => {
  const unreadOnly = req.query.unreadOnly === 'true';
  const limitRaw = Number(req.query.limit);
  const limit = Number.isInteger(limitRaw) && limitRaw >= 1 && limitRaw <= 100 ? limitRaw : 25;

  const filter = unreadOnly ? { isRead: false } : {};
  const listQuery = AdminNotification.find(filter).sort({ createdAt: -1 });
  const rawItems = typeof listQuery?.limit === 'function' ? await listQuery.limit(limit) : await listQuery;
  const allUnread = await AdminNotification.find({ isRead: false });

  const items = (rawItems || []).map(toPlain);
  const unreadCount = Array.isArray(allUnread) ? allUnread.length : 0;

  return sendSuccess(res, {
    data: { items, unreadCount },
    message: 'Admin notifications fetched'
  });
});

const markAdminNotificationRead = asyncHandler(async (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw AppError.badRequest('Invalid notification identifier.', null, 'INVALID_ID');
  }

  const now = new Date();
  const updated = await AdminNotification.findOneAndUpdate(
    { _id: id },
    { $set: { isRead: true, readAt: now } },
    { new: true }
  );
  if (!updated) {
    throw AppError.notFound('Notification not found.');
  }

  return sendSuccess(res, {
    data: { notification: toPlain(updated) },
    message: 'Notification marked as read'
  });
});

const markAllAdminNotificationsRead = asyncHandler(async (_req, res) => {
  const now = new Date();
  if (typeof AdminNotification.updateMany === 'function') {
    await AdminNotification.updateMany({ isRead: false }, { $set: { isRead: true, readAt: now } });
  }
  return sendSuccess(res, {
    data: { unreadCount: 0 },
    message: 'All notifications marked as read'
  });
});

module.exports = {
  getAdminOverview,
  listAllVehiclesAdmin,
  listAllPackagesAdmin,
  listAllStatesAdmin,
  listAllMoodsAdmin,
  listAllRoutesAdmin,
  listAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
  getUploadConfig,
  getEmailAutomationStatus
};
