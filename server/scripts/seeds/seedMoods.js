require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '..', '.env') });
const { Mood } = require('../../models');
const moodsSeed = require('./data/moods.seed.json');
const {
  connectDB,
  disconnectDB,
  upsertBySlug,
  parseSeedFlags,
  logSeedSummary
} = require('./seedHelper');

async function seedMoods({ dryRun = false, forceUpdate = false } = {}) {
  const summary = await upsertBySlug({
    name: 'moods',
    Model: Mood,
    items: moodsSeed,
    slugField: 'slug',
    dryRun,
    forceUpdate
  });
  logSeedSummary(summary);
  if (summary.failed > 0) {
    throw new Error(`Mood seed failed for ${summary.failed} item(s).`);
  }
  return summary;
}

async function main() {
  const { dryRun, forceUpdate } = parseSeedFlags();
  await connectDB();
  try {
    await seedMoods({ dryRun, forceUpdate });
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Seed Moods Error]', err.message || err);
    process.exit(1);
  });
}

module.exports = { seedMoods, moodsSeed };
