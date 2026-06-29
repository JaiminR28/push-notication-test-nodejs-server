'use strict';

/**
 * One-time database seeder.
 *
 * Loads the local `database/*.json` files into MongoDB so a fresh cloud database
 * starts with the same source data you have locally — most importantly
 * `entries`, the read-only issues the app draws notifications from.
 *
 * Usage (run locally, with MONGODB_URI pointing at your Atlas cluster):
 *   MONGODB_URI="mongodb+srv://…/lev8" node src/scripts/seed-db.js
 *
 * Safe to re-run: each collection is fully replaced with the file contents.
 * Pass collection names to seed only those, e.g.:
 *   node src/scripts/seed-db.js entries
 */

const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const { COLLECTIONS } = require('../config/constants');
const mongoStore = require('../database/mongo-store');

const DATABASE_DIR = path.resolve(config.projectRoot, 'database');

function readJsonFile(collection) {
  const file = path.join(DATABASE_DIR, `${collection}.json`);
  if (!fs.existsSync(file)) {
    console.warn(`[seed] ${collection}: no local file at ${file}, skipping`);
    return null;
  }
  const raw = fs.readFileSync(file, 'utf-8').trim();
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

async function main() {
  if (!config.mongo.uri) {
    console.error('[seed] MONGODB_URI is not set. Aborting.');
    process.exit(1);
  }

  const requested = process.argv.slice(2);
  const collections = requested.length > 0 ? requested : Object.values(COLLECTIONS);

  await mongoStore.connect();
  try {
    for (const collection of collections) {
      const data = readJsonFile(collection);
      if (data === null) continue;
      await mongoStore.writeCollection(collection, data);
      console.log(`[seed] ${collection}: wrote ${data.length} record(s)`);
    }
  } finally {
    await mongoStore.close();
  }
  console.log('[seed] done.');
}

main().catch((err) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
