require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '..', '.env') });
const bcrypt = require('bcryptjs');
const { User } = require('../../models');
const {
  connectDB,
  disconnectDB,
  upsertBySlug,
  parseSeedFlags,
  logSeedSummary
} = require('./seedHelper');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateAdminEnv(env = process.env) {
  const email = String(env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(env.ADMIN_PASSWORD || '');
  const name = String(env.ADMIN_NAME || 'Sawariya Admin').trim();

  if (!email || !EMAIL_RE.test(email)) {
    throw new Error('Valid ADMIN_EMAIL environment variable is required to seed the admin account.');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD environment variable must be at least 8 characters long.');
  }

  return { name, email, password };
}

async function seedAdmin({ dryRun = false, forceUpdate = false, env = process.env } = {}) {
  const { name, email, password } = validateAdminEnv(env);
  const passwordHash = await bcrypt.hash(password, 12);

  const summary = await upsertBySlug({
    name: 'admin-user',
    Model: User,
    slugField: 'email',
    items: [
      {
        name,
        email,
        passwordHash,
        role: 'admin'
      }
    ],
    dryRun,
    forceUpdate
  });

  logSeedSummary(summary);
  if (summary.failed > 0) {
    throw new Error('Admin seed validation/write failed.');
  }
  return summary;
}

async function main() {
  const { dryRun, forceUpdate } = parseSeedFlags();
  validateAdminEnv(process.env);
  await connectDB();

  try {
    await seedAdmin({ dryRun, forceUpdate });
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Seed Admin Error]', err.message || err);
    process.exit(1);
  });
}

module.exports = { seedAdmin, validateAdminEnv };
