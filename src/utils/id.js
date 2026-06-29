'use strict';

/**
 * ID and timestamp helpers.
 *
 * Wrapping `uuid` and `Date` here means call sites stay readable and the
 * generation strategy can change in one place (e.g. swap to DB identity
 * columns when migrating to SQL Server).
 */

const { v4: uuidv4 } = require('uuid');

/** @returns {string} A new RFC-4122 v4 UUID. */
function newId() {
  return uuidv4();
}

/** @returns {string} Current time as an ISO-8601 string. */
function nowIso() {
  return new Date().toISOString();
}

module.exports = { newId, nowIso };
