require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '..', '.env') });
const mongoose = require('mongoose');
const { State, City } = require('../../models');
const statesSeed = require('./data/states.seed.json');
const citiesSeed = require('./data/cities.seed.json');
const { runDatasetSeed } = require('../lib/migrationRunner');
const {
  connectDB,
  disconnectDB,
  upsertBySlug,
  parseSeedFlags,
  logSeedSummary
} = require('./seedHelper');

async function seedDestinations({ dryRun = false, forceUpdate = false } = {}) {
  const statesSummary = await upsertBySlug({
    name: 'states',
    Model: State,
    items: statesSeed,
    slugField: 'slug',
    dryRun,
    forceUpdate
  });
  logSeedSummary(statesSummary);
  if (statesSummary.failed > 0) {
    throw new Error(`State seed failed for ${statesSummary.failed} item(s).`);
  }

  // Resolve stateId for every city via stateSlug
  const dbStates = await State.find({ slug: { $in: statesSeed.map((s) => s.slug) } }).lean();
  const stateIdBySlug = new Map(dbStates.map((s) => [s.slug, s._id]));
  const placeholderId = new mongoose.Types.ObjectId();

  const resolvedCities = citiesSeed.map((city) => {
    const resolvedStateId = stateIdBySlug.get(city.stateSlug) || (dryRun ? placeholderId : null);
    return {
      ...city,
      ...(resolvedStateId ? { stateId: resolvedStateId } : {})
    };
  });

  const citiesSummary = await runDatasetSeed({
    name: 'cities',
    Model: City,
    items: resolvedCities,
    getFilter: (doc) => ({ stateSlug: doc.stateSlug, slug: doc.slug }),
    dryRun,
    forceUpdate
  });
  logSeedSummary(citiesSummary);
  if (citiesSummary.failed > 0) {
    throw new Error(`City seed failed for ${citiesSummary.failed} item(s).`);
  }

  return { statesSummary, citiesSummary };
}

async function main() {
  const { dryRun, forceUpdate } = parseSeedFlags();
  await connectDB();
  try {
    await seedDestinations({ dryRun, forceUpdate });
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Seed Destinations Error]', err.message || err);
    process.exit(1);
  });
}

module.exports = { seedDestinations, statesSeed, citiesSeed };
