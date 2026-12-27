/**
 * Versioned structural MongoDB migrations registry.
 * Add idempotent migration objects here as { id, description, up: async ({ dryRun, db }) => ({ updated, skipped }) }.
 */
const MIGRATION_REGISTRY = [];

module.exports = { MIGRATION_REGISTRY };
