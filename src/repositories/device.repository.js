'use strict';

/**
 * Device repository.
 *
 * Persists registered device tokens. Built on the base repository, adding
 * device-specific finders and an upsert keyed by `deviceId` (a user may have
 * multiple devices). Identity field is `deviceId`.
 */

const createBaseRepository = require('./base.repository');
const { COLLECTIONS } = require('../config/constants');

const base = createBaseRepository(COLLECTIONS.DEVICES, { idField: 'deviceId' });

/**
 * All devices registered to a user.
 * @param {string} userName
 * @returns {Promise<Array<object>>}
 */
function findByUserName(userName) {
  return base.findMany((d) => String(d.userName) === String(userName));
}

/**
 * Find a device by its FCM token.
 * @param {string} token
 * @returns {Promise<object|null>}
 */
function findByToken(token) {
  return base.findOne((d) => d.token === token);
}

/**
 * Insert a new device or update the existing one with the same `deviceId`.
 * @param {object} device  A normalized device object (must include deviceId).
 * @returns {Promise<object>} The stored device.
 */
async function upsertByDeviceId(device) {
  const existing = await base.findById(device.deviceId);
  if (existing) {
    return base.update(device.deviceId, device);
  }
  return base.create(device);
}

module.exports = {
  ...base,
  findByUserName,
  findByToken,
  upsertByDeviceId,
};
