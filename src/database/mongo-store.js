'use strict';

/**
 * MongoDB-backed "collection" store.
 *
 * Drop-in replacement for json-store: it exposes the exact same surface
 * (readCollection / writeCollection) plus connect/close for lifecycle, so the
 * repositories above it are unaware of the backend. This is the seam the app was
 * designed around — see json-store.js.
 *
 * A whole collection is read and written at once (mirroring the JSON store's
 * read-modify-write model). The data here is small (a handful of devices, some
 * notification history, a list of entries), so this is intentional and simple.
 * Writes are serialized per collection so concurrent writes can't clobber.
 */

const { MongoClient } = require('mongodb');
const config = require('../config/env');

let client = null;
let db = null;

// Per-collection write queue (same pattern as json-store) so concurrent writes
// to the same collection are applied one after another.
const writeChains = new Map();

/**
 * Connect to MongoDB. Idempotent — safe to call once at startup.
 * @throws {Error} If MONGODB_URI is missing or the connection fails.
 */
async function connect() {
  if (db) return;
  if (!config.mongo.uri) {
    throw new Error('MONGODB_URI is not set. Cannot use the MongoDB store.');
  }
  client = new MongoClient(config.mongo.uri);
  await client.connect();
  db = client.db(config.mongo.dbName);
  // Fail fast if the server is unreachable / auth is wrong.
  await db.command({ ping: 1 });
  // eslint-disable-next-line no-console
  console.log(`[mongo] connected to database "${config.mongo.dbName}"`);
}

/** Close the connection (used on graceful shutdown). */
async function close() {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

function ensureReady() {
  if (!db) {
    throw new Error('MongoDB has not been initialized. Call connect() at startup.');
  }
}

/**
 * Read an entire collection. Returns `[]` if empty.
 * The internal `_id` is stripped so records look identical to the JSON store.
 * @param {string} collection
 * @returns {Promise<Array<object>>}
 */
async function readCollection(collection) {
  ensureReady();
  return db.collection(collection).find({}, { projection: { _id: 0 } }).toArray();
}

/**
 * Overwrite an entire collection. Writes are queued per collection.
 * @param {string} collection
 * @param {Array<object>} data
 * @returns {Promise<void>}
 */
async function writeCollection(collection, data) {
  const previous = writeChains.get(collection) || Promise.resolve();
  const next = previous
    .catch(() => {}) // a failed prior write shouldn't block later ones
    .then(() => replaceAll(collection, data));
  writeChains.set(collection, next);
  return next;
}

async function replaceAll(collection, data) {
  ensureReady();
  const coll = db.collection(collection);
  await coll.deleteMany({});
  if (Array.isArray(data) && data.length > 0) {
    // Clone and drop any stray `_id` so Mongo assigns fresh ones each write.
    const docs = data.map(({ _id, ...rest }) => rest);
    await coll.insertMany(docs);
  }
}

module.exports = { connect, close, readCollection, writeCollection };
