require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '.env') });
const { connectDB, disconnectDB } = require('../config/db');
const { parseCliFlags, runDatasetSeed, formatSeedSummary } = require('./lib/migrationRunner');
const { SEED_REGISTRY } = require('./seeds');

async function main() {
  const { dryRun, forceUpdate, only } = parseCliFlags();
  const targets = only?.length
    ? SEED_REGISTRY.filter((entry) => only.includes(entry.name))
    : SEED_REGISTRY;

  if (only?.length && targets.length === 0) {
    throw new Error(`No registered seed tasks matched --only=${only.join(',')}`);
  }

  await connectDB();

  try {
    if (targets.length === 0) {
      console.log(`[Seed Runner] Connected (${dryRun ? 'dry-run' : 'apply'}). No dataset seed tasks registered yet for this phase.`);
      return;
    }

    let totalFailures = 0;
    for (const task of targets) {
      if (typeof task.run === 'function') {
        await task.run({ dryRun, forceUpdate });
        continue;
      }
      const summary = await runDatasetSeed({ ...task, dryRun, forceUpdate });
      console.log(formatSeedSummary(summary));
      if (summary.errors.length) {
        summary.errors.forEach((e) => console.error(`  -> [${summary.name} #${e.index}] ${e.error}`));
      }
      totalFailures += summary.failed;
    }

    if (totalFailures > 0) {
      process.exitCode = 1;
    }
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Seed Runner Error]', err.message || err);
    process.exit(1);
  });
}

module.exports = { main };
