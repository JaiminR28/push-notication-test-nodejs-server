'use strict';

const { nowIso } = require('../utils/id');

/**
 * @typedef {Object} Device
 * @property {string} userName   Unique user identifier (string).
 * @property {string} deviceId
 * @property {string} platform   ios | android | web
 * @property {string} token      FCM registration token
 * @property {string} [appVersion]
 * @property {string} registeredAt   ISO timestamp (set once, at first registration)
 * @property {string} lastUpdatedAt  ISO timestamp (updated on every register call)
 */

/**
 * Normalize raw request input into a canonical Device object.
 *
 * Keeps the shape consistent everywhere and centralizes timestamp logic:
 * `registeredAt` is preserved from an existing device (so it reflects first
 * registration); `lastUpdatedAt` always moves to "now".
 *
 * @param {object} input  Raw fields from the request body.
 * @param {Device|null} [existing]  Existing stored device, if this is an update.
 * @returns {Device}
 */
function buildDevice(input, existing = null) {
  const timestamp = nowIso();
  return {
    userName: input.userName,
    deviceId: input.deviceId,
    platform: input.platform,
    token: input.token,
    appVersion: input.appVersion || null,
    registeredAt: existing ? existing.registeredAt : timestamp,
    lastUpdatedAt: timestamp,
  };
}

module.exports = { buildDevice };
