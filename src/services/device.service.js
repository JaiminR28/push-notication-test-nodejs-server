'use strict';

/**
 * Device service — business logic for registering and querying devices.
 *
 * Controllers call this; this calls the repository. No file access here.
 */

const deviceRepository = require('../repositories/device.repository');
const { buildDevice } = require('../models/device.model');
const AppError = require('../utils/app-error');

/**
 * Register a new device or update an existing one (keyed by deviceId).
 * Supports multiple devices per user.
 * @param {object} input  { userName, deviceId, platform, token, appVersion }
 * @returns {Promise<{ device: import('../models/device.model').Device, created: boolean }>}
 */
async function registerDevice(input) {
  const existing = await deviceRepository.findById(input.deviceId);
  const device = buildDevice(input, existing);
  await deviceRepository.upsertByDeviceId(device);
  return { device, created: !existing };
}

/**
 * Deregister (remove) a device by deviceId, or by token if deviceId is absent.
 * @param {object} input  { deviceId?, token? }
 * @returns {Promise<boolean>} True if a device was removed.
 * @throws {AppError} 400 if neither deviceId nor token is provided; 404 if not found.
 */
async function deregisterDevice(input) {
  let removed = false;

  if (input.deviceId) {
    removed = await deviceRepository.remove(input.deviceId);
  } else if (input.token) {
    removed = (await deviceRepository.removeWhere((d) => d.token === input.token)) > 0;
  } else {
    throw AppError.badRequest('Provide a deviceId or token to deregister.', 'VALIDATION_ERROR');
  }

  if (!removed) {
    throw AppError.notFound('Device not found.', 'DEVICE_NOT_FOUND');
  }
  return true;
}

/** @returns {Promise<Array>} All registered devices. */
function getAllDevices() {
  return deviceRepository.findAll();
}

/**
 * Get all devices registered to a user.
 * @param {string} userName
 * @returns {Promise<Array>}
 */
function getDevicesByUserName(userName) {
  return deviceRepository.findByUserName(userName);
}

module.exports = {
  registerDevice,
  deregisterDevice,
  getAllDevices,
  getDevicesByUserName,
};
