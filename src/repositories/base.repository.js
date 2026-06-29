'use strict';

/**
 * Base repository factory.
 *
 * Provides generic CRUD over a JSON collection so each concrete repository
 * only adds its domain-specific finders. This keeps the "no duplicated logic"
 * rule and presents the same surface a SQL-backed repository would expose
 * (findAll / findById / create / update / delete).
 *
 * @param {string} collection  Collection name (see config/constants COLLECTIONS).
 * @param {object} [options]
 * @param {string} [options.idField='id']  Name of the identity field.
 */
const store = require('../database/json-store');

function createBaseRepository(collection, { idField = 'id' } = {}) {
  /** @returns {Promise<Array<object>>} All records. */
  async function findAll() {
    return store.readCollection(collection);
  }

  /**
   * Find one record by its id. Comparison is loose-by-string so numeric ids
   * (e.g. entry 12310) match whether passed as a number or string.
   * @param {string|number} id
   * @returns {Promise<object|null>}
   */
  async function findById(id) {
    const all = await findAll();
    return all.find((r) => String(r[idField]) === String(id)) || null;
  }

  /**
   * Find the first record matching a predicate.
   * @param {(record: object) => boolean} predicate
   * @returns {Promise<object|null>}
   */
  async function findOne(predicate) {
    const all = await findAll();
    return all.find(predicate) || null;
  }

  /**
   * Find all records matching a predicate.
   * @param {(record: object) => boolean} predicate
   * @returns {Promise<Array<object>>}
   */
  async function findMany(predicate) {
    const all = await findAll();
    return all.filter(predicate);
  }

  /**
   * Append a new record.
   * @param {object} record
   * @returns {Promise<object>} The created record.
   */
  async function create(record) {
    const all = await findAll();
    all.push(record);
    await store.writeCollection(collection, all);
    return record;
  }

  /**
   * Merge `changes` into the record with the given id.
   * @param {string|number} id
   * @param {object} changes
   * @returns {Promise<object|null>} Updated record, or null if not found.
   */
  async function update(id, changes) {
    const all = await findAll();
    const index = all.findIndex((r) => String(r[idField]) === String(id));
    if (index === -1) return null;
    all[index] = { ...all[index], ...changes };
    await store.writeCollection(collection, all);
    return all[index];
  }

  /**
   * Remove the record with the given id.
   * @param {string|number} id
   * @returns {Promise<boolean>} True if a record was removed.
   */
  async function remove(id) {
    const all = await findAll();
    const next = all.filter((r) => String(r[idField]) !== String(id));
    if (next.length === all.length) return false;
    await store.writeCollection(collection, next);
    return true;
  }

  /**
   * Remove all records matching a predicate.
   * @param {(record: object) => boolean} predicate
   * @returns {Promise<number>} Count of records removed.
   */
  async function removeWhere(predicate) {
    const all = await findAll();
    const next = all.filter((r) => !predicate(r));
    const removed = all.length - next.length;
    if (removed > 0) await store.writeCollection(collection, next);
    return removed;
  }

  return {
    collection,
    findAll,
    findById,
    findOne,
    findMany,
    create,
    update,
    remove,
    removeWhere,
  };
}

module.exports = createBaseRepository;
