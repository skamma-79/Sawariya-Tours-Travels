/**
 * Versioned structural MongoDB migrations registry.
 * Add idempotent migration objects here as { id, description, up: async ({ dryRun, db }) => ({ updated, skipped }) }.
 */
const reviewModerationUpgrade = require('./001-review-moderation-upgrade');

const MIGRATION_REGISTRY = [
  reviewModerationUpgrade
];

module.exports = { MIGRATION_REGISTRY };
