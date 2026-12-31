const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingNumber: { type: String, required: true, unique: true, trim: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  customerName: { type: String, trim: true },
  customerPhone: { type: String, trim: true },
  customerEmail: { type: String, trim: true, lowercase: true },
  inquiryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Inquiry' },
  packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package' },
  packageSlug: { type: String, trim: true },
  packageTitle: { type: String, trim: true },
  vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  vehicleSlug: { type: String, trim: true },
  vehicleName: { type: String, trim: true },
  bookingType: {
    type: String,
    enum: ['package', 'route', 'rental_12h', 'custom_trip'],
    default: 'package'
  },
  routeSlug: { type: String, trim: true },
  pickupCity: { type: String, trim: true },
  destinationCity: { type: String, trim: true },
  pickupDate: { type: String, trim: true },
  pickupTime: { type: String, trim: true },
  days: { type: Number, min: 1 },
  nights: { type: Number, min: 0 },
  adults: { type: Number, min: 1, default: 2 },
  children: { type: Number, min: 0, default: 0 },
  accommodation: { type: String, trim: true },
  withChauffeur: { type: Boolean, default: true },
  plannedHours: { type: Number, min: 1 },
  plannedKilometers: { type: Number, min: 1 },
  includeOptionalStop: { type: Boolean, default: false },
  tripType: { type: String, trim: true },
  specialRequests: { type: String, trim: true },
  pricingBreakdown: { type: mongoose.Schema.Types.Mixed, required: true },
  finalAmountINR: { type: Number, required: true, min: 0 },
  preferredCurrency: { type: String, default: 'INR' },
  bookingStatus: {
    type: String,
    enum: ['Pending Confirmation', 'Confirmed', 'Driver Assigned', 'In Progress', 'Completed', 'Cancelled'],
    default: 'Pending Confirmation',
    index: true
  },
  paymentStatus: {
    type: String,
    enum: ['Unpaid', 'Advance Paid', 'Paid in Full', 'Refund Pending', 'Refunded'],
    default: 'Unpaid'
  },
  emailDelivery: {
    customer: {
      status: { type: String, enum: ['pending', 'sent', 'failed', 'skipped'], default: 'pending' },
      recipient: { type: String, trim: true },
      attempts: { type: Number, default: 0 },
      messageId: { type: String, trim: true },
      sentAt: { type: Date },
      lastError: { type: String, trim: true }
    },
    business: {
      status: { type: String, enum: ['pending', 'sent', 'failed', 'skipped'], default: 'pending' },
      recipient: { type: String, trim: true },
      attempts: { type: Number, default: 0 },
      messageId: { type: String, trim: true },
      sentAt: { type: Date },
      lastError: { type: String, trim: true }
    },
    lastAttemptAt: { type: Date }
  },
  cancelledAt: { type: Date },
  cancellationReason: { type: String, trim: true }
}, { timestamps: true });

module.exports = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
