'use strict';

/**
 * Low-level JSON "collection" store.
 *
 * This is the ONLY module that touches the JSON files on disk. Repositories
 * build on top of it. When migrating to SQL Server, this file (plus the
 * repositories' internals) is the single seam to replace — controllers and
 * services never see the storage mechanism.
 *
 * Writes are serialized per file and performed atomically (write to a temp
 * file, then rename) so a crash mid-write cannot corrupt the database.
 */

const fs = require('fs/promises');
const path = require('path');
const config = require('../config/env');

const DATABASE_DIR = path.resolve(config.projectRoot, 'database');

// Per-file write queue so concurrent writes to the same collection are
// applied one after another (avoids lost updates / interleaved writes).
const writeChains = new Map();

/** Resolve a collection name to its JSON file path. */
function filePathFor(collection) {
  return path.join(DATABASE_DIR, `${collection}.json`);
}

/**
 * Read an entire collection.
 * Returns `[]` if the file does not exist yet.
 * @param {string} collection
 * @returns {Promise<Array<object>>}
 */
async function readCollection(collection) {
  const file = filePathFor(collection);
  try {
    const raw = await fs.readFile(file, 'utf-8');
    const trimmed = raw.trim();
    if (!trimmed) return [];
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    // Re-throw parse/permission errors — these are real problems.
    throw err;
  }
}

/**
 * Overwrite an entire collection atomically. Writes are queued per file.
 * @param {string} collection
 * @param {Array<object>} data
 * @returns {Promise<void>}
 */
async function writeCollection(collection, data) {
  const previous = writeChains.get(collection) || Promise.resolve();
  const next = previous
    .catch(() => {}) // a failed prior write shouldn't block later ones
    .then(() => atomicWrite(collection, data));
  writeChains.set(collection, next);
  return next;
}

async function atomicWrite(collection, data) {
  const file = filePathFor(collection);
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  const json = `${JSON.stringify(data, null, 2)}\n`;
  await fs.mkdir(DATABASE_DIR, { recursive: true });
  await fs.writeFile(tmp, json, 'utf-8');
  await fs.rename(tmp, file); // atomic on POSIX filesystems
}

// Lifecycle no-ops so this store satisfies the same interface as mongo-store
// (the index selector calls connect/close regardless of backend).
async function connect() {}
async function close() {}

module.exports = { connect, close, readCollection, writeCollection };
