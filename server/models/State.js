const mongoose = require('mongoose');

const highlightSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  copy: { type: String, required: true, trim: true }
}, { _id: false });

const hotelTierSchema = new mongoose.Schema({
  tier: { type: String, required: true, trim: true },
  tag: { type: String, trim: true },
  copy: { type: String, required: true, trim: true }
}, { _id: false });

const sampleRouteStopSchema = new mongoose.Schema({
  day: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true },
  detail: { type: String, required: true, trim: true }
}, { _id: false });

const heroSlideSchema = new mongoose.Schema({
  image: { type: String, required: true, trim: true },
  caption: { type: String, required: true, trim: true }
}, { _id: false });

const stateSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  themeName: { type: String, trim: true },
  tagline: { type: String, trim: true },
  eyebrow: { type: String, trim: true },
  heroImage: { type: String, trim: true },
  cardImage: { type: String, trim: true },
  intro: { type: String, trim: true },
  bestTime: { type: String, trim: true },
  idealDuration: { type: String, trim: true },
  suggestedDays: { type: Number, min: 1 },
  suggestedNights: { type: Number, min: 0 },
  suggestedCitiesText: { type: String, trim: true },
  defaultAccommodation: { type: String, trim: true },
  recommendedVehicle: { type: String, trim: true },
  arrivalHubs: { type: String, trim: true },
  travelTip: { type: String, trim: true },
  highlights: { type: [highlightSchema], default: [] },
  hotelTiers: { type: [hotelTierSchema], default: [] },
  sampleRoute: { type: [sampleRouteStopSchema], default: [] },
  relatedPackageSlugs: { type: [String], default: [] },
  heroSlides: { type: [heroSlideSchema], default: [] },
  showInExplore: { type: Boolean, default: true },
  showInRideBooking: { type: Boolean, default: true },
  featuredOrder: { type: Number, default: 0 },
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

module.exports = mongoose.models.State || mongoose.model('State', stateSchema);
