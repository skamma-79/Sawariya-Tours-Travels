const { Vehicle, Package, Mood, OneWayFare } = require('../../models');
const vehiclesSeed = require('./data/vehicles.seed.json');
const packagesSeed = require('./data/packages.seed.json');
const moodsSeed = require('./data/moods.seed.json');
const oneWayFaresSeed = require('./data/oneWayFares.seed.json');
const { seedDestinations } = require('./seedDestinations');
const { seedRoutesPricing } = require('./seedRoutesPricing');
const { seedReviews } = require('./seedReviews');

const SEED_REGISTRY = [
  {
    name: 'vehicles',
    Model: Vehicle,
    items: vehiclesSeed,
    getFilter: (doc) => ({ slug: doc.slug })
  },
  {
    name: 'packages',
    Model: Package,
    items: packagesSeed,
    getFilter: (doc) => ({ slug: doc.slug })
  },
  {
    name: 'moods',
    Model: Mood,
    items: moodsSeed,
    getFilter: (doc) => ({ slug: doc.slug })
  },
  {
    name: 'destinations',
    run: seedDestinations
  },
  {
    name: 'routes-pricing',
    run: seedRoutesPricing
  },
  {
    name: 'one-way-fares',
    Model: OneWayFare,
    items: oneWayFaresSeed,
    getFilter: (doc) => ({ slug: doc.slug })
  },
  {
    name: 'reviews',
    run: seedReviews
  }
];

module.exports = { SEED_REGISTRY };
