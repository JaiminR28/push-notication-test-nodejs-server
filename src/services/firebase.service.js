'use strict';

/**
 * Firebase Cloud Messaging (FCM) service.
 *
 * This service knows ONLY how to talk to Firebase — it contains no business
 * logic (no history, no entry lookups). Higher-level services compose it.
 *
 * Credentials policy: real-creds-only. `initFirebase()` loads the service
 * account from the configured path and fails fast if it is missing or invalid,
 * so the server never starts in a half-working state.
 */

const fs = require('fs');
const admin = require('firebase-admin');
const config = require('../config/env');
const AppError = require('../utils/app-error');

let initialized = false;
let messaging = null;

/**
 * Load and parse the service account credentials.
 *
 * Two sources, in priority order:
 *   1. FIREBASE_SERVICE_ACCOUNT_JSON — the full JSON as a string (preferred on
 *      hosts like Render where you can't ship a file).
 *   2. The service account file at serviceAccountPath (local development).
 *
 * @returns {{ account: object, source: string }}
 * @throws {Error} If no source is configured, or the JSON is invalid.
 */
function loadServiceAccount() {
  const inlineJson = config.firebase.serviceAccountJson;
  if (inlineJson) {
    try {
      return { account: JSON.parse(inlineJson), source: 'FIREBASE_SERVICE_ACCOUNT_JSON' };
    } catch (err) {
      throw new Error(`FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON: ${err.message}`);
    }
  }

  const credPath = config.firebase.serviceAccountPath;
  if (!fs.existsSync(credPath)) {
    throw new Error(
      `Firebase service account not found. Set FIREBASE_SERVICE_ACCOUNT_JSON ` +
        `(the full JSON, e.g. on Render) or place the file at "${credPath}". ` +
        'Download it from Firebase Console > Project Settings > Service Accounts.'
    );
  }
  try {
    return { account: JSON.parse(fs.readFileSync(credPath, 'utf-8')), source: credPath };
  } catch (err) {
    throw new Error(`Firebase service account at "${credPath}" is not valid JSON: ${err.message}`);
  }
}

/**
 * Initialize the Firebase Admin SDK from the service account JSON.
 * Idempotent: safe to call more than once.
 * @throws {Error} If the credentials are missing or invalid.
 */
function initFirebase() {
  if (initialized) return;

  const { account: serviceAccount, source } = loadServiceAccount();

  if (!serviceAccount.project_id || !serviceAccount.private_key || !serviceAccount.client_email) {
    throw new Error(
      `Firebase service account (from ${source}) is missing required fields ` +
        '(project_id / private_key / client_email).'
    );
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  messaging = admin.messaging();
  initialized = true;

  // eslint-disable-next-line no-console
  console.log(`[firebase] initialized for project "${serviceAccount.project_id}"`);
}

/** Ensure the SDK is initialized before any send. */
function ensureReady() {
  if (!initialized || !messaging) {
    throw AppError.internal('Firebase has not been initialized. Call initFirebase() at startup.');
  }
}

// FCM error codes that are transient (server-side / temporary) and safe to
// retry with backoff, per Firebase guidance. Anything else is a permanent
// failure (bad token, auth/config problem) and must not be retried.
const TRANSIENT_CODES = new Set([
  'messaging/internal-error',
  'messaging/server-unavailable',
  'messaging/unknown-error',
]);

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Map a raw Firebase error into a clean AppError.
 * @param {any} err
 * @returns {AppError}
 */
function toAppError(err) {
  const code = err && err.code ? err.code : 'messaging/unknown-error';
  const message = (err && err.message) || 'Firebase messaging error';
  // Invalid/expired tokens are client data problems (400) rather than 500s.
  const tokenErrors = [
    'messaging/registration-token-not-registered',
    'messaging/invalid-registration-token',
    'messaging/invalid-argument',
  ];
  const statusCode = tokenErrors.includes(code) ? 400 : 502;
  return new AppError(`FCM error: ${message}`, statusCode, code);
}

/**
 * Send a notification to a single device token.
 * @param {string} token  FCM registration token.
 * @param {{ notification: { title: string, body: string }, data?: object, android?: object, apns?: object }} payload
 *        Optional `android` / `apns` blocks (built by notification-builder) are
 *        spread straight into the FCM message and drive per-platform display.
 * @returns {Promise<string>} The Firebase message id.
 */
async function sendToToken(token, payload) {
  ensureReady();
  try {
    const messageId = await messaging.send({ token, ...payload });
    // eslint-disable-next-line no-console
    console.log(`[firebase] sent message ${messageId} to token ${token.slice(0, 12)}…`);
    return messageId;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`[firebase] send failed for token ${token.slice(0, 12)}…: ${err.message}`);
    throw toAppError(err);
  }
}

/** Send to a set of tokens once and normalize the per-token responses. */
async function sendMulticastOnce(tokens, payload) {
  const response = await messaging.sendEachForMulticast({ tokens, ...payload });
  return response.responses.map((r, i) => ({
    token: tokens[i],
    success: r.success,
    messageId: r.success ? r.messageId : undefined,
    error: r.success ? undefined : (r.error && r.error.message),
    // The error CODE is what identifies the cause (e.g.
    // messaging/registration-token-not-registered, messaging/third-party-auth-error).
    errorCode: r.success ? undefined : (r.error && r.error.code),
  }));
}

/**
 * Send the same notification to many device tokens, retrying only tokens that
 * failed with a transient error (with linear backoff).
 * @param {string[]} tokens
 * @param {{ notification: { title: string, body: string }, data?: object, android?: object, apns?: object }} payload
 *        Optional `android` / `apns` blocks (built by notification-builder) are
 *        spread straight into the FCM message and drive per-platform display.
 * @param {{ maxRetries?: number }} [options]
 * @returns {Promise<{
 *   successCount: number,
 *   failureCount: number,
 *   results: Array<{ token: string, success: boolean, messageId?: string, error?: string, errorCode?: string }>
 * }>}
 */
async function sendMulticast(tokens, payload, { maxRetries = 2 } = {}) {
  ensureReady();
  if (!Array.isArray(tokens) || tokens.length === 0) {
    return { successCount: 0, failureCount: 0, results: [] };
  }

  try {
    // Results are kept positionally aligned with `tokens`.
    let results = await sendMulticastOnce(tokens, payload);

    for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
      const retryable = results
        .map((r, i) => ({ r, i }))
        .filter(({ r }) => !r.success && TRANSIENT_CODES.has(r.errorCode));
      if (retryable.length === 0) break;

      // eslint-disable-next-line no-console
      console.warn(
        `[firebase] retry ${attempt}/${maxRetries} for ${retryable.length} transient failure(s)`
      );
      // eslint-disable-next-line no-await-in-loop
      await delay(attempt * 500);
      // eslint-disable-next-line no-await-in-loop
      const retried = await sendMulticastOnce(retryable.map(({ r }) => r.token), payload);
      retryable.forEach(({ i }, j) => {
        results[i] = retried[j];
      });
    }

    const successCount = results.filter((r) => r.success).length;
    const failureCount = results.length - successCount;
    // eslint-disable-next-line no-console
    console.log(`[firebase] multicast complete: ${successCount} ok, ${failureCount} failed`);
    if (failureCount > 0) {
      const sample = results.find((r) => !r.success);
      // eslint-disable-next-line no-console
      console.error(`[firebase] first failure: ${sample.errorCode} — ${sample.error}`);
    }
    return { successCount, failureCount, results };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`[firebase] multicast failed: ${err.message}`);
    throw toAppError(err);
  }
}

module.exports = {
  initFirebase,
  sendToToken,
  sendMulticast,
  // Exposed for tests / health checks.
  isInitialized: () => initialized,
};
