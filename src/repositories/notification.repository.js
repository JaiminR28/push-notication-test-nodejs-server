'use strict';

/**
 * Notification history repository.
 *
 * Stores a record for every notification send attempt. Identity field is `id`
 * (a UUID). Adds a convenience reader that returns history newest-first.
 */

const createBaseRepository = require('./base.repository');
const { COLLECTIONS } = require('../config/constants');

const base = createBaseRepository(COLLECTIONS.NOTIFICATIONS, { idField: 'id' });

/**
 * All history records, most recent first (by `sentAt`).
 * @returns {Promise<Array<object>>}
 */
async function findAllRecent() {
  const all = await base.findAll();
  return [...all].sort((a, b) => String(b.sentAt).localeCompare(String(a.sentAt)));
}

module.exports = {
  ...base,
  findAllRecent,
};
