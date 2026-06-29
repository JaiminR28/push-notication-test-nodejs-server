'use strict';

/**
 * Storage backend router.
 *
 * Backends are selected PER COLLECTION:
 *   - `entries` is read-only source data you populate on disk, so it ALWAYS
 *     uses the local JSON file (database/entries.json), regardless of
 *     MONGODB_URI.
 *   - every other collection (devices, notifications) uses MongoDB when
 *     MONGODB_URI is set, and falls back to local JSON otherwise.
 *
 * Repositories require THIS module, never a concrete store. Both stores expose
 * the same surface (connect / close / readCollection / writeCollection), so
 * everything above this line stays backend-agnostic.
 */

const config = require('./../config/env');
const { COLLECTIONS } = require('../config/constants');
const jsonStore = require('./json-store');

// Collections that always live in local JSON files, even when MongoDB is
// configured. Entries are bulk source data populated on disk.
const LOCAL_ONLY = new Set([COLLECTIONS.ENTRIES]);

// Only require the Mongo store when a URI is configured.
const mongoStore = config.mongo.uri ? require('./mongo-store') : null;

/** Pick the backend store for a given collection. */
function storeFor(collection) {
  if (mongoStore && !LOCAL_ONLY.has(collection)) return mongoStore;
  return jsonStore;
}

/** Connect every backend in use. JSON is a no-op; only Mongo needs a real connection. */
async function connect() {
  if (mongoStore) await mongoStore.connect();
}

/** Close every backend in use. */
async function close() {
  if (mongoStore) await mongoStore.close();
}

function readCollection(collection) {
  return storeFor(collection).readCollection(collection);
}

function writeCollection(collection, data) {
  return storeFor(collection).writeCollection(collection, data);
}

// eslint-disable-next-line no-console
console.log(
  mongoStore
    ? '[store] MongoDB for devices/notifications, local JSON for entries'
    : '[store] local JSON for all collections'
);

module.exports = { connect, close, readCollection, writeCollection };
