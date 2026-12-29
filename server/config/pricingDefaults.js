const RENTAL_DURATION_TIERS = [
  { maxExclusiveHours: 8, baseHours: 6, baseKm: 60, isShortTier: true },
  { maxExclusiveHours: 10, baseHours: 8, baseKm: 80, isShortTier: true },
  { maxExclusiveHours: 12, baseHours: 10, baseKm: 100, isShortTier: true }
];

function resolveRentalPackageSpec(hours, config = {}) {
  const numericHours = Number(hours);
  const safeHours = Number.isFinite(numericHours) && numericHours > 0 ? Math.round(numericHours) : Number(config.rentalBaseHours ?? 12);

  for (const tier of RENTAL_DURATION_TIERS) {
    if (safeHours < tier.maxExclusiveHours) {
      return {
        baseHours: tier.baseHours,
        baseKm: tier.baseKm,
        isShortTier: tier.isShortTier
      };
    }
  }

  return {
    baseHours: Number(config.rentalBaseHours ?? 12),
    baseKm: Number(config.rentalBaseKm ?? 80),
    isShortTier: false
  };
}

module.exports = {
  driverAllowancePerDayINR: 300,
  gstRatePercent: 0,
  minimumDailyKm: 250,
  roundTripMultiplier: 1.8,
  oneWayIncludedDays: 1,
  roundTripIncludedDays: 2,
  rentalBaseHours: 12,
  rentalBaseKm: 80,
  rentalPackageTiers: [
    { hours: 6, km: 60 },
    { hours: 8, km: 80 },
    { hours: 10, km: 100 },
    { hours: 12, km: 80 }
  ],
  resolveRentalPackageSpec,
  defaultSedanRatePerKmINR: 12,
  customTripDailyVehicleINR: 3800,
  customTripNightlyHotelINR: 2800,
  vehicleRatesPerKmINR: {
    'Maruti Suzuki Swift Dzire': 26.65,
    'Swift Dzire': 26.65,
    'Toyota Etios': 12,
    'Maruti Suzuki Ertiga': 15,
    'Ertiga': 15,
    'Toyota Innova Crysta': 19,
    'Innova Crysta': 19
  }
};
