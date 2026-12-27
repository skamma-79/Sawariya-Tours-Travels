const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  slug: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  customerName: { type: String, required: true, trim: true },
  location: { type: String, trim: true, default: 'India' },
  trip: { type: String, trim: true, default: 'Private Chauffeur Tour' },
  highlight: { type: String, trim: true },
  avatar: { type: String, trim: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  reviewText: { type: String, required: true, trim: true },
  verified: { type: Boolean, default: false },
  approved: { type: Boolean, default: false, index: true },
  sortOrder: { type: Number, default: 0 }
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = ret.slug || String(ret._id);
      ret.name = ret.customerName;
      ret.message = ret.reviewText;
      return ret;
    }
  }
});

module.exports = mongoose.models.Review || mongoose.model('Review', reviewSchema);
