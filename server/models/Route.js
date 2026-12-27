const mongoose = require('mongoose');

const optionalStopSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true },
  extraKm: { type: Number, required: true, min: 0, max: 2000 }
}, { _id: false });

const routeSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  from: { type: String, required: true, trim: true },
  to: { type: String, required: true, trim: true },
  route: { type: String, required: true, trim: true },
  destinationStateSlug: { type: String, lowercase: true, trim: true },
  distanceKm: { type: Number, required: true, min: 1, max: 10000 },
  distance: { type: String, trim: true },
  estimatedDuration: { type: String, required: true, trim: true },
  durationHours: { type: String, trim: true },
  optionalStops: { type: [optionalStopSchema], default: [] },
  sortOrder: { type: Number, default: 0 },
  active: { type: Boolean, default: true, index: true }
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = ret.slug;
      ret.duration = ret.duration || ret.estimatedDuration;
      ret.distance = ret.distance || `${ret.distanceKm} km`;
      ret.optionalStop = Array.isArray(ret.optionalStops) && ret.optionalStops.length
        ? ret.optionalStops[0]
        : null;
      return ret;
    }
  }
});

module.exports = mongoose.models.Route || mongoose.model('Route', routeSchema);
