const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: String,
  serviceCategory: String,
  sourcePage: String,
  destinationState: String,
  cities: String,
  pickup: String,
  destination: String,
  pickupDate: String,
  pickupTime: String,
  days: Number,
  nights: Number,
  adults: Number,
  children: Number,
  accommodation: String,
  vehicle: String,
  preferences: String,
  message: String,
  preferredLanguage: { type: String, default: 'en' },
  preferredCurrency: { type: String, default: 'INR' },
  estimatedAmountINR: Number,
  status: {
    type: String,
    enum: ['Inquiry Received', 'Pending Confirmation', 'Quotation Sent', 'Awaiting Advance Payment', 'Confirmed', 'Driver Assigned', 'Trip In Progress', 'Completed', 'Cancelled', 'Refund Pending', 'Refunded'],
    default: 'Inquiry Received'
  }
}, { timestamps: true });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, sparse: true },
  phone: String,
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['customer', 'driver', 'admin'], default: 'customer' }
}, { timestamps: true });

const packageSchema = new mongoose.Schema({
  slug: { type: String, unique: true, required: true },
  title: { type: String, required: true },
  state: String,
  cities: [String],
  duration: String,
  category: String,
  vehicle: String,
  priceINR: Number,
  inclusions: [String],
  exclusions: [String],
  itinerary: [String],
  published: { type: Boolean, default: true }
}, { timestamps: true });

const vehicleSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: String,
  passengers: String,
  luggage: String,
  ac: Boolean,
  ratePerKmINR: Number,
  perDayMinINR: Number,
  ownershipType: { type: String, enum: ['owned', 'contracted', 'partner'], default: 'partner' },
  active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = {
  Inquiry: mongoose.model('Inquiry', inquirySchema),
  User: mongoose.model('User', userSchema),
  Package: mongoose.model('Package', packageSchema),
  Vehicle: mongoose.model('Vehicle', vehicleSchema)
};
