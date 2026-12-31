const mongoose = require('mongoose');

const citySchema = new mongoose.Schema({
  slug: { type: String, required: true, lowercase: true, trim: true },
  stateId: { type: mongoose.Schema.Types.ObjectId, ref: 'State', required: true, index: true },
  stateSlug: { type: String, required: true, lowercase: true, trim: true, index: true },
  name: { type: String, required: true, trim: true },
  subtitle: { type: String, trim: true },
  description: { type: String, trim: true },
  image: { type: String, trim: true },
  homeCardImage: { type: String, trim: true },
  attractions: { type: [mongoose.Schema.Types.Mixed], default: [] },
  highlights: { type: [String], default: [] },
  idealStay: { type: String, trim: true },
  hotelNote: { type: String, trim: true },
  isFeaturedHome: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
  active: { type: Boolean, default: true, index: true }
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = ret.slug;
      return ret;
    }
  }
});

citySchema.index({ stateSlug: 1, slug: 1 }, { unique: true });

module.exports = mongoose.models.City || mongoose.model('City', citySchema);
