const mongoose = require('mongoose');

const pricingConfigSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, lowercase: true, trim: true, default: 'default' },
  driverAllowancePerDayINR: { type: Number, required: true, min: 0, max: 10000, default: 300 },
  gstRatePercent: { type: Number, required: true, min: 0, max: 50, default: 0 },
  minimumDailyKm: { type: Number, required: true, min: 50, max: 1000, default: 250 },
  roundTripMultiplier: { type: Number, required: true, min: 1, max: 3, default: 1.8 },
  oneWayIncludedDays: { type: Number, required: true, min: 1, max: 30, default: 1 },
  roundTripIncludedDays: { type: Number, required: true, min: 1, max: 30, default: 2 },
  rentalBaseHours: { type: Number, required: true, min: 1, max: 48, default: 12 },
  rentalBaseKm: { type: Number, required: true, min: 10, max: 1000, default: 80 },
  rentalPackageTiers: {
    type: [{
      hours: { type: Number, required: true, min: 1, max: 48 },
      km: { type: Number, required: true, min: 10, max: 1000 }
    }],
    default: () => [
      { hours: 6, km: 60 },
      { hours: 8, km: 80 },
      { hours: 10, km: 100 },
      { hours: 12, km: 80 }
    ]
  },
  defaultSedanRatePerKmINR: { type: Number, required: true, min: 1, max: 500, default: 12 },
  customTripDailyVehicleINR: { type: Number, required: true, min: 500, max: 50000, default: 3800 },
  customTripNightlyHotelINR: { type: Number, required: true, min: 0, max: 100000, default: 2800 },
  active: { type: Boolean, default: true, index: true },
  updatedBy: { type: String, trim: true, default: 'seed' }
}, { timestamps: true });

module.exports = mongoose.models.PricingConfig || mongoose.model('PricingConfig', pricingConfigSchema);
