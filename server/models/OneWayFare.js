const mongoose = require('mongoose');

const oneWayFareSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  hub: { type: String, required: true, lowercase: true, trim: true, index: true },
  hubLabel: { type: String, required: true, trim: true },
  from: { type: String, required: true, trim: true },
  to: { type: String, required: true, trim: true },
  route: { type: String, required: true, trim: true },
  destinationStateSlug: { type: String, lowercase: true, trim: true },
  distanceKm: { type: Number, required: true, min: 1, max: 10000 },
  distanceLabel: { type: String, required: true, trim: true },
  sedanINR: { type: Number, required: true, min: 100 },
  suvINR: { type: Number, required: true, min: 100 },
  crystaINR: { type: Number, required: true, min: 100 },
  allInclusiveNote: { type: String, trim: true, default: 'Cab fare, fuel, driver allowance, toll tax & state border tax included. Airport/station parking & extra stops excluded.' },
  pickupScope: { type: String, trim: true, default: 'Single city-limits pickup to single destination city-limits drop.' },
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

module.exports = mongoose.models.OneWayFare || mongoose.model('OneWayFare', oneWayFareSchema);
