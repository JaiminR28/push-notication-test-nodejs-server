'use strict';

/**
 * Notification service — orchestrates the full send workflow:
 *
 *   resolve recipients → build payload → send via Firebase → record history.
 *
 * The pipeline is factored into small composable helpers (`dispatch`,
 * `recordHistory`) so every endpoint (send / custom / random / broadcast)
 * reuses the same logic with no duplication.
 */

const firebase = require('./firebase.service');
const builder = require('./notification-builder.service');
const entryRepository = require('../repositories/entry.repository');
const deviceRepository = require('../repositories/device.repository');
const notificationRepository = require('../repositories/notification.repository');
const { NOTIFICATION_STATUS } = require('../config/constants');
const { newId, nowIso } = require('../utils/id');
const AppError = require('../utils/app-error');

/**
 * Append one history record per delivery attempt.
 * @param {object} params
 * @param {Array<{token:string, success:boolean, messageId?:string, error?:string}>} params.results
 * @param {string|null} params.userName
 * @param {string|number|null} params.entryId
 * @param {string} params.title
 * @param {string} params.body
 * @returns {Promise<Array>} The stored history records.
 */
async function recordHistory({ results, userName, entryId, title, body }) {
  const records = [];
  for (const r of results) {
    const record = {
      id: newId(),
      userName: userName ?? null,
      entryId: entryId ?? null,
      firebaseMessageId: r.messageId || null,
      sentAt: nowIso(),
      title,
      body,
      status: r.success ? NOTIFICATION_STATUS.SENT : NOTIFICATION_STATUS.FAILED,
      error: r.error || null,
      errorCode: r.errorCode || null,
    };
    // eslint-disable-next-line no-await-in-loop
    await notificationRepository.create(record);
    records.push(record);
  }
  return records;
}

/**
 * Send a built payload to a set of tokens, then record history.
 * @param {object} params
 * @param {string[]} params.tokens
 * @param {{ notification:{title:string,body:string}, data:object }} params.payload
 * @param {string|null} [params.userName]
 * @param {string|number|null} [params.entryId]
 * @returns {Promise<object>} Delivery summary + history records.
 */
async function dispatch({ tokens, payload, userName = null, entryId = null }) {
  const { title, body } = payload.notification;
  const result = await firebase.sendMulticast(tokens, payload);
  const history = await recordHistory({
    results: result.results,
    userName,
    entryId,
    title,
    body,
  });

  const messageIds = result.results.filter((r) => r.success).map((r) => r.messageId);
  return {
    title,
    body,
    successCount: result.successCount,
    failureCount: result.failureCount,
    messageIds,
    // Convenience: the single id callers often want (first success).
    firebaseMessageId: messageIds[0] || null,
    results: result.results,
    history,
  };
}

/** Collect a user's device tokens, or throw 404 if they have none. */
async function tokensForUser(userName) {
  const devices = await deviceRepository.findByUserName(userName);
  if (devices.length === 0) {
    throw AppError.notFound(`No registered devices for user ${userName}.`, 'NO_DEVICES');
  }
  return devices.map((d) => d.token);
}

/**
 * Phase 7 — send a notification built from an entry to a user's devices.
 * @param {{ userName: string, entryId: string|number }} input
 */
async function sendEntryNotification({ userName, entryId }) {
  const entry = await entryRepository.findById(entryId);
  if (!entry) {
    throw AppError.notFound(`Entry ${entryId} not found.`, 'ENTRY_NOT_FOUND');
  }
  const tokens = await tokensForUser(userName);
  const payload = builder.buildFromEntry(entry);
  return dispatch({ tokens, payload, userName, entryId: entry.id });
}

/**
 * Phase 7 — send a custom notification to a user's devices.
 * @param {{ userName: string, title: string, body: string, data?: object }} input
 */
async function sendCustomNotification({ userName, title, body, data }) {
  const tokens = await tokensForUser(userName);
  const payload = builder.buildCustom({ title, body, data });
  return dispatch({ tokens, payload, userName });
}

/**
 * Phase 9 — pick a random entry and send it.
 * Recipient defaults to the entry's last updater (lastUpdatedBy), or an explicit userName.
 * @param {{ userName?: string }} [input]
 */
async function sendRandomNotification({ userName } = {}) {
  const entry = await entryRepository.findRandom();
  if (!entry) {
    throw AppError.notFound('No entries available.', 'NO_ENTRIES');
  }
  const recipient = userName ?? entry.lastUpdatedBy;
  const tokens = await tokensForUser(recipient);
  const payload = builder.buildFromEntry(entry);
  const result = await dispatch({ tokens, payload, userName: recipient, entryId: entry.id });
  return { ...result, entry };
}

/**
 * Phase 10 — broadcast a custom notification to every registered device.
 * @param {{ title: string, body: string, data?: object }} input
 */
async function broadcastNotification({ title, body, data }) {
  const devices = await deviceRepository.findAll();
  if (devices.length === 0) {
    throw AppError.notFound('No registered devices to broadcast to.', 'NO_DEVICES');
  }
  const tokens = devices.map((d) => d.token);
  const payload = builder.buildCustom({ title, body, data });
  return dispatch({ tokens, payload });
}

/** Phase 8 — notification history, newest first. */
function getHistory() {
  return notificationRepository.findAllRecent();
}

module.exports = {
  sendEntryNotification,
  sendCustomNotification,
  sendRandomNotification,
  broadcastNotification,
  getHistory,
};
