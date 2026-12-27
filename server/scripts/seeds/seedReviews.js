require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '..', '.env') });
const { Review } = require('../../models');
const reviewsSeed = require('./data/reviews.seed.json');
const {
  connectDB,
  disconnectDB,
  upsertBySlug,
  parseSeedFlags,
  logSeedSummary
} = require('./seedHelper');

async function seedReviews({ dryRun = false, forceUpdate = false } = {}) {
  const summary = await upsertBySlug({
    name: 'reviews',
    Model: Review,
    items: reviewsSeed,
    slugField: 'slug',
    dryRun,
    forceUpdate
  });
  logSeedSummary(summary);
  if (summary.failed > 0) {
    throw new Error(`Review seed failed for ${summary.failed} item(s).`);
  }
  return summary;
}

async function main() {
  const { dryRun, forceUpdate } = parseSeedFlags();
  await connectDB();
  try {
    await seedReviews({ dryRun, forceUpdate });
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Seed Reviews Error]', err.message || err);
    process.exit(1);
  });
}

module.exports = { seedReviews, reviewsSeed };
