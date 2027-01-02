const express = require('express');
const { requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { listInquiries, updateInquiry, deleteInquiry, adminResendInquiryEmail } = require('../controllers/inquiryController');
const { listAllBookings, adminUpdateBooking, adminDeleteBooking, adminResendBookingEmail } = require('../controllers/bookingController');
const {
  listAllReviews,
  getAdminReviewById,
  markReviewReadState,
  approveReview,
  deleteReview,
  restoreReview,
  permanentDeleteReview
} = require('../controllers/reviewController');
const {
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
} = require('../controllers/adminController');

const router = express.Router();

router.use(requireRole('admin'));

const updateInquirySchema = {
  status: {
    type: 'string',
    enum: ['Inquiry Received', 'Pending Confirmation', 'Quotation Sent', 'Awaiting Advance Payment', 'Confirmed', 'Driver Assigned', 'Trip In Progress', 'Completed', 'Cancelled', 'Refund Pending', 'Refunded']
  },
  estimatedAmountINR: { type: 'number', coerce: true, min: 0, max: 10000000 },
  message: { type: 'string', max: 2000 }
};

const updateBookingSchema = {
  bookingStatus: {
    type: 'string',
    enum: ['Pending Confirmation', 'Confirmed', 'Driver Assigned', 'In Progress', 'Completed', 'Cancelled']
  },
  paymentStatus: {
    type: 'string',
    enum: ['Unpaid', 'Advance Paid', 'Paid in Full', 'Refund Pending', 'Refunded']
  },
  vehicleName: { type: 'string', max: 120 },
  pickupDate: { type: 'string', max: 40 },
  pickupTime: { type: 'string', max: 40 },
  specialRequests: { type: 'string', max: 2000 }
};

const approveReviewSchema = {
  approved: { type: 'boolean', coerce: true },
  status: { type: 'string', enum: ['pending', 'approved', 'hidden'] }
};

const readReviewSchema = {
  isRead: { type: 'boolean', coerce: true, default: true }
};

const resendEmailSchema = {
  target: { type: 'string', enum: ['all', 'customer', 'business'], default: 'all' },
  force: { type: 'boolean', coerce: true, default: false }
};

// Admin Overview & Config
router.get('/overview', getAdminOverview);
router.get('/upload-config', getUploadConfig);
router.get('/email-status', getEmailAutomationStatus);

// Admin Catalog Listings (includes inactive & unpublished records)
router.get('/vehicles', listAllVehiclesAdmin);
router.get('/packages', listAllPackagesAdmin);
router.get('/destinations/states', listAllStatesAdmin);
router.get('/moods', listAllMoodsAdmin);
router.get('/routes', listAllRoutesAdmin);

// Admin Inquiries
router.get('/inquiries', listInquiries);
router.patch('/inquiries/:id', validateBody(updateInquirySchema), updateInquiry);
router.post('/inquiries/:id/resend-email', validateBody(resendEmailSchema), adminResendInquiryEmail);
router.delete('/inquiries/:id', deleteInquiry);

// Admin Bookings
router.get('/bookings', listAllBookings);
router.patch('/bookings/:id', validateBody(updateBookingSchema), adminUpdateBooking);
router.post('/bookings/:id/resend-email', validateBody(resendEmailSchema), adminResendBookingEmail);
router.delete('/bookings/:id', adminDeleteBooking);

// Admin Notifications
router.get('/notifications', listAdminNotifications);
router.patch('/notifications/read-all', markAllAdminNotificationsRead);
router.patch('/notifications/:id/read', markAdminNotificationRead);

// Admin Reviews
router.get('/reviews', listAllReviews);
router.get('/reviews/:id', getAdminReviewById);
router.patch('/reviews/:id/read', validateBody(readReviewSchema), markReviewReadState);
router.patch('/reviews/:id/moderate', validateBody(approveReviewSchema), approveReview);
router.patch('/reviews/:id/approve', validateBody(approveReviewSchema), approveReview);
router.patch('/reviews/:id/restore', restoreReview);
router.patch('/reviews/:id', validateBody(approveReviewSchema), approveReview);
router.delete('/reviews/:id/permanent', permanentDeleteReview);
router.delete('/reviews/:id', deleteReview);

module.exports = router;
