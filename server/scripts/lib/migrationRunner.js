const { loadFrontendModule } = require('./datasetLoader');

function parseCliFlags(argv = process.argv.slice(2)) {
  const dryRun = argv.includes('--dry-run');
  const forceUpdate = argv.includes('--force-update');
  const onlyArg = argv.find((arg) => arg.startsWith('--only='));
  const only = onlyArg
    ? onlyArg
        .slice('--only='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : null;

  return { dryRun, forceUpdate, only };
}

function validateRecord(Model, doc, customValidate) {
  if (typeof customValidate === 'function') {
    const result = customValidate(doc);
    if (result !== true && result !== undefined) {
      if (Array.isArray(result)) {
        return result.map((e) => (typeof e === 'string' ? e : `${e.field}: ${e.message}`)).join('; ');
      }
      return String(result);
    }
  }

  if (typeof Model === 'function') {
    const instance = new Model(doc);
    const syncErr = instance.validateSync();
    if (syncErr) {
      return Object.values(syncErr.errors || {})
        .map((e) => `${e.path}: ${e.message}`)
        .join('; ') || syncErr.message;
    }
  }

  return null;
}

/**
 * Execute an idempotent seed job for a single dataset.
 *
 * Guarantees:
 * - Routine runs (forceUpdate = false) use $setOnInsert so existing admin-edited
 *   MongoDB records are never overwritten.
 * - Duplicate records are avoided by matching on stable unique filters (e.g. { slug }).
 * - Dry-run simulates validation & counts without writing anything to MongoDB.
 */
async function runDatasetSeed({
  name,
  datasetPath,
  exportKey,
  items,
  Model,
  getFilter,
  transform,
  validate,
  dryRun = false,
  forceUpdate = false
}) {
  if (!name || !Model || typeof getFilter !== 'function') {
    throw new Error('Seed job requires "name", "Model", and "getFilter".');
  }

  let sourceItems = items;
  let moduleExports = {};
  if (!Array.isArray(sourceItems)) {
    if (!datasetPath) {
      throw new Error(`Seed "${name}" requires either "items" or "datasetPath".`);
    }
    moduleExports = await loadFrontendModule(datasetPath);
    sourceItems = exportKey ? moduleExports[exportKey] : moduleExports.default;
  }

  if (!Array.isArray(sourceItems)) {
    throw new Error(`Dataset "${exportKey || 'default'}" in "${datasetPath}" is not an array.`);
  }

  const summary = {
    name,
    mode: dryRun ? 'dry-run' : 'apply',
    forceUpdate: Boolean(forceUpdate),
    total: sourceItems.length,
    inserted: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
    errors: []
  };

  const seenFilters = new Set();

  for (let index = 0; index < sourceItems.length; index += 1) {
    const raw = sourceItems[index];
    try {
      const transformed = typeof transform === 'function'
        ? transform(raw, index, moduleExports)
        : raw;

      const filter = getFilter(transformed, raw, index);
      if (!filter || typeof filter !== 'object' || Object.keys(filter).length === 0) {
        throw new Error(`Missing stable unique identifier filter at index ${index}.`);
      }

      const filterSignature = JSON.stringify(filter);
      if (seenFilters.has(filterSignature)) {
        throw new Error(`Duplicate source identifier detected: ${filterSignature}`);
      }
      seenFilters.add(filterSignature);

      const validationError = validateRecord(Model, transformed, validate);
      if (validationError) {
        throw new Error(validationError);
      }

      const existing = await Model.findOne(filter).lean();

      if (!existing) {
        if (dryRun) {
          summary.inserted += 1;
          continue;
        }
        const writeRes = await Model.updateOne(
          filter,
          { $setOnInsert: transformed },
          { upsert: true }
        );
        if (writeRes.upsertedCount > 0) {
          summary.inserted += 1;
        } else {
          summary.skipped += 1;
        }
      } else if (!forceUpdate) {
        summary.skipped += 1;
      } else if (dryRun) {
        summary.updated += 1;
      } else {
        const writeRes = await Model.updateOne(filter, { $set: transformed });
        if (writeRes.modifiedCount > 0) {
          summary.updated += 1;
        } else {
          summary.skipped += 1;
        }
      }
    } catch (err) {
      summary.failed += 1;
      summary.errors.push({
        index,
        error: err?.message || String(err)
      });
    }
  }

  return summary;
}

function formatSeedSummary(summary) {
  return `[${summary.name}] (${summary.mode}${summary.forceUpdate ? ', force-update' : ''}) total=${summary.total} inserted=${summary.inserted} updated=${summary.updated} skipped=${summary.skipped} failed=${summary.failed}`;
}

module.exports = {
  parseCliFlags,
  validateRecord,
  runDatasetSeed,
  formatSeedSummary
};
