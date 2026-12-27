const mongoose = require('mongoose');

function maskMongoUri(uri = '') {
  if (typeof uri !== 'string' || !uri) return '<empty>';
  return uri.replace(/(mongodb(?:\+srv)?:\/\/)([^/@\s]+@)/i, '$1***:***@');
}

function validateMongoUri(uri) {
  if (typeof uri !== 'string' || !uri.trim()) {
    throw new Error('MONGODB_URI environment variable is required to start the server.');
  }
  const trimmed = uri.trim();
  if (!/^mongodb(\+srv)?:\/\//i.test(trimmed)) {
    throw new Error('MONGODB_URI must start with "mongodb://" or "mongodb+srv://".');
  }
  if (/your-cluster|example|<password>|<username>/i.test(trimmed)) {
    throw new Error('MONGODB_URI appears to contain placeholder credentials.');
  }
  return trimmed;
}

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', maskMongoUri(err?.message || String(err)));
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected from database.');
  });
}

function resolveDbName(uri = '', explicitDbName = process.env.MONGODB_DB_NAME) {
  const custom = String(explicitDbName || '').trim();
  if (custom) return custom;

  const match = String(uri || '').match(/^mongodb(?:\+srv)?:\/\/[^/]*(?:\/([^?]*))?/i);
  const pathDb = match?.[1] ? match[1].trim() : '';
  if (!pathDb || pathDb.toLowerCase() === 'test') {
    return 'sawariya_tours';
  }
  return pathDb;
}

async function connectDB(uri = process.env.MONGODB_URI) {
  const validUri = validateMongoUri(uri);
  const dbName = resolveDbName(validUri);
  attachConnectionListeners();

  try {
    await mongoose.connect(validUri, {
      dbName,
      serverSelectionTimeoutMS: Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS) || 10000
    });
    const { host, name } = mongoose.connection;
    console.log(`[MongoDB] Connected (${host || 'cluster'}/${name || 'default'})`);
    return mongoose.connection;
  } catch (err) {
    const safeMessage = maskMongoUri(err?.message || 'Unable to connect to MongoDB');
    const wrapped = new Error(`Database connection failed: ${safeMessage}`);
    wrapped.cause = err;
    throw wrapped;
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

module.exports = {
  connectDB,
  disconnectDB,
  validateMongoUri,
  maskMongoUri,
  resolveDbName
};
