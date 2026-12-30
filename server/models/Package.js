const mongoose = require('mongoose');

const imageItemSchema = new mongoose.Schema({
  label: { type: String, trim: true },
  src: { type: String, required: true, trim: true }
}, { _id: false });

const packageTierSchema = new mongoose.Schema({
  key: { type: String, trim: true, lowercase: true },
  label: { type: String, required: true, trim: true },
  vehicle: { type: String, required: true, trim: true },
  hotel: { type: String, trim: true },
  priceINR: { type: Number, required: true, min: 0 },
  referenceUsd: { type: Number, min: 0 },
  guestScope: { type: String, trim: true }
}, { _id: false });

const packageSchema = new mongoose.Schema({
  slug: { type: String, unique: true, required: true, lowercase: true, trim: true },
  title: { type: String, required: true, trim: true },
  state: { type: String, trim: true, index: true },
  cities: { type: [String], default: [] },
  duration: { type: String, trim: true },
  days: { type: Number, min: 1 },
  nights: { type: Number, min: 0 },
  arrival: { type: String, trim: true },
  departure: { type: String, trim: true },
  routeSummary: { type: String, trim: true },
  snapshot: { type: String, trim: true },
  highlights: { type: [String], default: [] },
  category: { type: String, trim: true, index: true },
  mood: { type: String, trim: true },
  moodSlugs: { type: [String], default: [], index: true },
  vehicle: { type: String, trim: true },
  priceINR: { type: Number, required: true, min: 0 },
  priceBasis: { type: String, trim: true },
  hotelInfo: { type: String, trim: true },
  tiers: { type: [packageTierSchema], default: [] },
  groupUpgrade: { type: String, trim: true },
  goodToKnow: { type: [String], default: [] },
  inclusions: { type: [String], default: [] },
  exclusions: { type: [String], default: [] },
  itinerary: { type: [String], default: [] },
  heroImage: { type: String, trim: true },
  images: { type: [imageItemSchema], default: [] },
  isCircuit: { type: Boolean, default: false, index: true },
  circuitMeta: {
    title: { type: String, trim: true },
    daysLabel: { type: String, trim: true },
    desc: { type: String, trim: true },
    sortOrder: { type: Number, default: 0 },
    gallery: { type: [imageItemSchema], default: [] }
  },
  popular: { type: Boolean, default: false },
  featured: { type: Boolean, default: false, index: true },
  published: { type: Boolean, default: true, index: true },
  sortOrder: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.models.Package || mongoose.model('Package', packageSchema);
