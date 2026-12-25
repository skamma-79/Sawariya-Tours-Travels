const defaults = require('../config/pricingDefaults');

function calculateEstimatedFare({
  distanceKm = 0,
  days = 1,
  vehicle = 'Swift Dzire',
  tollINR = 0,
  parkingINR = 0,
  permitsINR = 0,
  accommodationINR = 0,
  additionalServicesINR = 0,
  discountINR = 0
}) {
  const ratePerKm = defaults.vehicleRatesPerKmINR[vehicle] || defaults.vehicleRatesPerKmINR['Swift Dzire'];
  const distanceCharge = Math.max(0, Number(distanceKm)) * ratePerKm;
  const driverAllowance = Math.max(1, Number(days)) * defaults.driverAllowancePerDayINR;
  const subtotal = distanceCharge + driverAllowance + Number(tollINR) + Number(parkingINR) + Number(permitsINR) + Number(accommodationINR) + Number(additionalServicesINR) - Number(discountINR);
  const taxable = Math.max(0, subtotal);
  const gstINR = Math.round(taxable * (defaults.gstRatePercent / 100));
  return {
    distanceCharge,
    driverAllowance,
    gstINR,
    estimatedTotalINR: taxable + gstINR,
    note: 'Indicative estimate based on backend defaults; final quotation confirmed by Sawariya Tours and Travels.'
  };
}

module.exports = { calculateEstimatedFare };
