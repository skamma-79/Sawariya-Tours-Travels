const { connectDB, disconnectDB } = require('../../config/db');
const { loadFrontendModule } = require('../lib/datasetLoader');
const {
  parseCliFlags,
  runDatasetSeed,
  formatSeedSummary
} = require('../lib/migrationRunner');

async function upsertBySlug({
  name,
  Model,
  items,
  datasetPath,
  exportKey,
  transform,
  validate,
  slugField = 'slug',
  dryRun = false,
  forceUpdate = false
}) {
  return runDatasetSeed({
    name,
    Model,
    items,
    datasetPath,
    exportKey,
    transform,
    validate,
    getFilter: (doc) => ({ [slugField]: doc?.[slugField] }),
    dryRun,
    forceUpdate
  });
}

function logSeedSummary(summary) {
  console.log(formatSeedSummary(summary));
  if (Array.isArray(summary.errors) && summary.errors.length > 0) {
    summary.errors.forEach((err) => {
      console.error(`  -> [${summary.name} #${err.index}] ${err.error}`);
    });
  }
}

module.exports = {
  connectDB,
  disconnectDB,
  loadFrontendModule,
  upsertBySlug,
  parseSeedFlags: parseCliFlags,
  logSeedSummary
};
