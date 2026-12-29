const mongoose = require('mongoose');

const galleryItemSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true },
  src: { type: String, required: true, trim: true }
}, { _id: false });

const vehicleSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  shortName: { type: String, trim: true },
  category: { type: String, required: true, trim: true },
  specs: {
    passengers: { type: String, trim: true },
    luggage: { type: String, trim: true },
    ac: { type: Boolean, default: true },
    acLabel: { type: String, default: 'AC', trim: true }
  },
  pricing: {
    rental12h80kmINR: { type: Number, required: true, min: 0 },
    basePackageHours: { type: Number, min: 1, default: null },
    basePackageKm: { type: Number, min: 1, default: null },
    chauffeurFee12hINR: { type: Number, required: true, min: 0, default: 0 },
    extraHourINR: { type: Number, required: true, min: 0 },
    ratePerKmINR: { type: Number, required: true, min: 0 },
    perDayMinINR: { type: Number, required: true, min: 0 }
  },
  heroImage: { type: String, trim: true },
  gallery: { type: [galleryItemSchema], default: [] },
  idealFor: { type: String, trim: true },
  cabinNote: { type: String, trim: true },
  bestFor: { type: String, trim: true },
  tags: { type: [String], default: [] },
  ownershipType: { type: String, enum: ['owned', 'contracted', 'partner'], default: 'partner' },
  status: { type: String, enum: ['Available', 'Limited', 'Maintenance', 'Booked', 'Unavailable'], default: 'Available' },
  active: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 }
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = ret.slug;
      ret.passengers = ret.specs?.passengers ?? ret.passengers;
      ret.luggage = ret.specs?.luggage ?? ret.luggage;
      ret.ac = ret.specs?.acLabel || (ret.specs?.ac === false ? 'Non-AC' : 'AC');
      ret.rental12h80kmINR = ret.pricing?.rental12h80kmINR;
      ret.basePackageHours = ret.pricing?.basePackageHours ?? null;
      ret.basePackageKm = ret.pricing?.basePackageKm ?? null;
      ret.chauffeurFee12hINR = ret.pricing?.chauffeurFee12hINR;
      ret.extraHourINR = ret.pricing?.extraHourINR;
      ret.ratePerKmINR = ret.pricing?.ratePerKmINR;
      ret.perDayMinINR = ret.pricing?.perDayMinINR;
      return ret;
    }
  }
});

module.exports = mongoose.models.Vehicle || mongoose.model('Vehicle', vehicleSchema);
