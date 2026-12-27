require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '..', '.env') });
const { Vehicle } = require('../../models');
const vehiclesSeed = require('./data/vehicles.seed.json');
const {
  connectDB,
  disconnectDB,
  upsertBySlug,
  parseSeedFlags,
  logSeedSummary
} = require('./seedHelper');

async function seedVehicles({ dryRun = false, forceUpdate = false } = {}) {
  const summary = await upsertBySlug({
    name: 'vehicles',
    Model: Vehicle,
    items: vehiclesSeed,
    slugField: 'slug',
    dryRun,
    forceUpdate
  });
  logSeedSummary(summary);
  if (summary.failed > 0) {
    throw new Error(`Vehicle seed failed for ${summary.failed} item(s).`);
  }
  return summary;
}

async function main() {
  const { dryRun, forceUpdate } = parseSeedFlags();
  await connectDB();
  try {
    await seedVehicles({ dryRun, forceUpdate });
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Seed Vehicles Error]', err.message || err);
    process.exit(1);
  });
}

module.exports = { seedVehicles, vehiclesSeed };
