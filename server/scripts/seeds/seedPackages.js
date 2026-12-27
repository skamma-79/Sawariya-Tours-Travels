require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '..', '.env') });
const { Package } = require('../../models');
const packagesSeed = require('./data/packages.seed.json');
const {
  connectDB,
  disconnectDB,
  upsertBySlug,
  parseSeedFlags,
  logSeedSummary
} = require('./seedHelper');

async function seedPackages({ dryRun = false, forceUpdate = false } = {}) {
  const summary = await upsertBySlug({
    name: 'packages',
    Model: Package,
    items: packagesSeed,
    slugField: 'slug',
    dryRun,
    forceUpdate
  });
  logSeedSummary(summary);
  if (summary.failed > 0) {
    throw new Error(`Package seed failed for ${summary.failed} item(s).`);
  }
  return summary;
}

async function main() {
  const { dryRun, forceUpdate } = parseSeedFlags();
  await connectDB();
  try {
    await seedPackages({ dryRun, forceUpdate });
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Seed Packages Error]', err.message || err);
    process.exit(1);
  });
}

module.exports = { seedPackages, packagesSeed };
