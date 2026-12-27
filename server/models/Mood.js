const mongoose = require('mongoose');

const moodSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, trim: true },
  eyebrow: { type: String, trim: true },
  tagline: { type: String, trim: true },
  image: { type: String, trim: true },
  icon: { type: String, trim: true, default: 'Compass' },
  layout: { type: String, trim: true, default: 'wide-checklist' },
  badge: { type: String, trim: true },
  state: { type: String, trim: true },
  stateId: { type: String, trim: true },
  primaryCity: { type: String, trim: true },
  cities: { type: String, trim: true },
  days: { type: Number, min: 1 },
  nights: { type: Number, min: 0 },
  accommodation: { type: String, trim: true },
  vehicle: { type: String, trim: true },
  packageSlug: { type: String, trim: true },
  details: { type: mongoose.Schema.Types.Mixed, default: {} },
  sortOrder: { type: Number, default: 0 },
  active: { type: Boolean, default: true, index: true }
}, { timestamps: true });

module.exports = mongoose.models.Mood || mongoose.model('Mood', moodSchema);
