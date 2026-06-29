'use strict';

/**
 * Entry service — read access to LEV8 entry/issue objects.
 */

const entryRepository = require('../repositories/entry.repository');
const AppError = require('../utils/app-error');

/** @returns {Promise<Array>} All entries. */
function getAllEntries() {
  return entryRepository.findAll();
}

/**
 * Get a single entry by id.
 * @param {string|number} id
 * @returns {Promise<object>}
 * @throws {AppError} 404 if not found.
 */
async function getEntryById(id) {
  const entry = await entryRepository.findById(id);
  if (!entry) {
    throw AppError.notFound(`Entry ${id} not found.`, 'ENTRY_NOT_FOUND');
  }
  return entry;
}

/**
 * Get a random entry.
 * @returns {Promise<object>}
 * @throws {AppError} 404 if there are no entries.
 */
async function getRandomEntry() {
  const entry = await entryRepository.findRandom();
  if (!entry) {
    throw AppError.notFound('No entries available.', 'NO_ENTRIES');
  }
  return entry;
}

module.exports = { getAllEntries, getEntryById, getRandomEntry };
