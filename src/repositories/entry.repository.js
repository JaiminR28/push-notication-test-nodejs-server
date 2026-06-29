'use strict';

/**
 * Entry repository.
 *
 * Read access to the LEV8 issue/entry objects that drive notifications.
 * Identity field is `id`. Entries are treated as read-only source data here
 * (you populate `database/entries.json`), so only finders are added.
 */

const createBaseRepository = require('./base.repository');
const { COLLECTIONS } = require('../config/constants');

const base = createBaseRepository(COLLECTIONS.ENTRIES, { idField: 'id' });

/**
 * Return a random entry, or null if the collection is empty.
 * @returns {Promise<object|null>}
 */
async function findRandom() {
  const all = await base.findAll();
  if (all.length === 0) return null;
  const index = Math.floor(Math.random() * all.length);
  return all[index];
}

module.exports = {
  ...base,
  findRandom,
};
