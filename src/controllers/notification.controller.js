'use strict';

const notificationService = require('../services/notification.service');
const { success, failure } = require('../utils/api-response');

/**
 * Respond based on actual FCM delivery, not just that the request was handled.
 * - All recipients failed  -> 502 failure envelope (with the FCM error code).
 * - Some/all delivered      -> 200 success (message notes any partial failures).
 * The full per-token `result` is always included so the client can inspect it.
 */
function respondDelivery(res, result, okMessage) {
  if (result.successCount === 0 && result.failureCount > 0) {
    const firstFailure = result.results.find((r) => !r.success) || {};
    const errorDetail = firstFailure.errorCode
      ? `${firstFailure.errorCode}: ${firstFailure.error}`
      : firstFailure.error || 'FCM send failed';
    return res
      .status(502)
      .json({ ...failure('Notification could not be delivered to any device.', errorDetail), data: result });
  }

  const message =
    result.failureCount > 0
      ? `${okMessage} (${result.successCount} delivered, ${result.failureCount} failed)`
      : okMessage;
  return success(res, result, message);
}

async function send(req, res) {
  const result = await notificationService.sendEntryNotification(req.body);
  return respondDelivery(res, result, 'Notification sent.');
}

async function custom(req, res) {
  const result = await notificationService.sendCustomNotification(req.body);
  return respondDelivery(res, result, 'Custom notification sent.');
}

async function random(req, res) {
  const result = await notificationService.sendRandomNotification(req.body || {});
  return respondDelivery(res, result, 'Random notification sent.');
}

async function broadcast(req, res) {
  const result = await notificationService.broadcastNotification(req.body);
  return respondDelivery(res, result, 'Broadcast sent.');
}

async function history(req, res) {
  const records = await notificationService.getHistory();
  return success(res, records, `${records.length} notification(s) in history.`);
}

module.exports = { send, custom, random, broadcast, history };
