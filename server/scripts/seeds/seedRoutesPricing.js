require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '..', '.env') });
const { Route, PricingConfig } = require('../../models');
const routesSeed = require('./data/routes.seed.json');
const pricingConfigSeed = require('./data/pricingConfig.seed.json');
const { runDatasetSeed } = require('../lib/migrationRunner');
const {
  connectDB,
  disconnectDB,
  upsertBySlug,
  parseSeedFlags,
  logSeedSummary
} = require('./seedHelper');

async function seedRoutesPricing({ dryRun = false, forceUpdate = false } = {}) {
  const routesSummary = await upsertBySlug({
    name: 'routes',
    Model: Route,
    items: routesSeed,
    slugField: 'slug',
    dryRun,
    forceUpdate
  });
  logSeedSummary(routesSummary);
  if (routesSummary.failed > 0) {
    throw new Error(`Route seed failed for ${routesSummary.failed} item(s).`);
  }

  const configSummary = await runDatasetSeed({
    name: 'pricingConfigs',
    Model: PricingConfig,
    items: pricingConfigSeed,
    getFilter: (doc) => ({ key: doc.key }),
    dryRun,
    forceUpdate
  });
  logSeedSummary(configSummary);
  if (configSummary.failed > 0) {
    throw new Error(`PricingConfig seed failed for ${configSummary.failed} item(s).`);
  }

  return { routesSummary, configSummary };
}

async function main() {
  const { dryRun, forceUpdate } = parseSeedFlags();
  await connectDB();
  try {
    await seedRoutesPricing({ dryRun, forceUpdate });
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Seed Routes & Pricing Error]', err.message || err);
    process.exit(1);
  });
}

module.exports = { seedRoutesPricing, routesSeed, pricingConfigSeed };
