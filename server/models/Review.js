const mongoose = require('mongoose');

const verificationSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['none', 'booking_verified', 'legacy_seed'],
    default: 'none'
  },
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  bookingNumber: { type: String, trim: true, default: null },
  bookingStatus: { type: String, trim: true, default: null },
  verifiedAt: { type: Date, default: null }
}, { _id: false });

const reviewSchema = new mongoose.Schema({
  slug: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  customerName: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  customerEmail: { type: String, trim: true, lowercase: true, maxlength: 160, default: undefined },
  city: { type: String, trim: true, maxlength: 80, default: '' },
  country: { type: String, trim: true, maxlength: 80, default: '' },
  location: { type: String, trim: true, maxlength: 140, default: 'India' },
  serviceType: { type: String, trim: true, maxlength: 100, default: 'Private Chauffeur Tour' },
  trip: { type: String, trim: true, maxlength: 160, default: 'Private Chauffeur Tour' },
  highlight: { type: String, trim: true, maxlength: 120 },
  avatar: { type: String, trim: true, maxlength: 500 },
  rating: { type: Number, required: true, min: 1, max: 5 },
  reviewText: { type: String, required: true, trim: true, maxlength: 500 },
  status: {
    type: String,
    enum: ['pending', 'approved', 'hidden'],
    default: 'pending',
    index: true
  },
  approved: { type: Boolean, default: false, index: true },
  isRead: { type: Boolean, default: false, index: true },
  readAt: { type: Date, default: null },
  moderatedAt: { type: Date, default: null },
  moderatedBy: { type: String, trim: true, default: null },
  deletedAt: { type: Date, default: null, index: true },
  deletedBy: { type: String, trim: true, default: null },
  restoredAt: { type: Date, default: null },
  verified: { type: Boolean, default: false },
  verification: { type: verificationSchema, default: () => ({ status: 'none' }) },
  riskScore: { type: Number, min: 0, max: 100, default: 0 },
  riskFlags: { type: [String], default: [] },
  idempotencyKey: { type: String, trim: true, maxlength: 128 },
  contentHash: { type: String, trim: true, maxlength: 64, index: true },
  ipHash: { type: String, trim: true, maxlength: 64 },
  sortOrder: { type: Number, default: 0 }
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = ret.slug || String(ret._id);
      ret.name = ret.customerName;
      ret.message = ret.reviewText;
      if (!ret.status) {
        ret.status = ret.approved ? 'approved' : 'pending';
      }
      if (ret.isRead === undefined) {
        ret.isRead = Boolean(ret.approved);
      }
      if (ret.deletedAt === undefined) {
        ret.deletedAt = null;
      }
      return ret;
    }
  }
});

reviewSchema.pre('validate', function syncModerationFields(next) {
  if (this.status && ['pending', 'approved', 'hidden'].includes(this.status)) {
    this.approved = this.status === 'approved';
  } else {
    this.status = this.approved ? 'approved' : 'pending';
  }

  if (this.serviceType && (!this.trip || this.trip === 'Private Chauffeur Tour')) {
    this.trip = this.serviceType;
  } else if (this.trip && !this.serviceType) {
    this.serviceType = this.trip;
  }

  if ((this.city || this.country) && (!this.location || this.location === 'India')) {
    const locParts = [this.city, this.country].map((v) => String(v || '').trim()).filter(Boolean);
    if (locParts.length) {
      this.location = locParts.join(', ');
    }
  }

  if (this.verification?.status === 'booking_verified' && this.verification?.bookingId) {
    this.verified = true;
  } else {
    this.verified = false;
  }

  next();
});

reviewSchema.index({ status: 1, deletedAt: 1, sortOrder: 1, createdAt: -1 });
reviewSchema.index({ isRead: 1, status: 1, deletedAt: 1, createdAt: -1 });
reviewSchema.index({ contentHash: 1, createdAt: -1 });
reviewSchema.index({ idempotencyKey: 1 }, { sparse: true });
reviewSchema.index({ 'verification.bookingId': 1 }, { sparse: true });

module.exports = mongoose.models.Review || mongoose.model('Review', reviewSchema);
