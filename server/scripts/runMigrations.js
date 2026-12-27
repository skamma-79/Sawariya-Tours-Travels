require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../config/db');
const { parseCliFlags } = require('./lib/migrationRunner');
const { MIGRATION_REGISTRY } = require('./migrations');

const schemaMigrationSchema = new mongoose.Schema({
  migrationId: { type: String, required: true, unique: true },
  description: String,
  appliedAt: { type: Date, default: Date.now }
}, { collection: 'schema_migrations' });

const SchemaMigration = mongoose.models.SchemaMigration || mongoose.model('SchemaMigration', schemaMigrationSchema);

async function main() {
  const { dryRun, only } = parseCliFlags();
  const targets = only?.length
    ? MIGRATION_REGISTRY.filter((entry) => only.includes(entry.id))
    : MIGRATION_REGISTRY;

  await connectDB();

  try {
    if (targets.length === 0) {
      console.log(`[Migration Runner] Connected (${dryRun ? 'dry-run' : 'apply'}). No pending schema migrations registered yet.`);
      return;
    }

    for (const migration of targets) {
      const alreadyApplied = await SchemaMigration.findOne({ migrationId: migration.id }).lean();
      if (alreadyApplied) {
        console.log(`[${migration.id}] skipped (already recorded at ${alreadyApplied.appliedAt?.toISOString?.() || 'db'})`);
        continue;
      }

      const result = await migration.up({ dryRun, mongoose });
      if (!dryRun) {
        await SchemaMigration.updateOne(
          { migrationId: migration.id },
          { $setOnInsert: { migrationId: migration.id, description: migration.description || '' } },
          { upsert: true }
        );
      }
      console.log(`[${migration.id}] (${dryRun ? 'dry-run' : 'applied'})`, result || {});
    }
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Migration Runner Error]', err.message || err);
    process.exit(1);
  });
}

module.exports = { main, SchemaMigration };
