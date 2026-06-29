'use strict';

/**
 * Consistent API response envelope helpers.
 *
 * Every successful response looks like:
 *   { success: true, message, data }
 * Every error response (built by the error handler) looks like:
 *   { success: false, message, error }
 *
 * Controllers use `success()`; the error middleware uses `failure()`.
 */

/**
 * Send a success response.
 * @param {import('express').Response} res
 * @param {*} data  Payload to return under `data`.
 * @param {string} [message='OK']
 * @param {number} [statusCode=200]
 */
function success(res, data = null, message = 'OK', statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

/**
 * Build a failure envelope (sent by the centralized error handler).
 * @param {string} message
 * @param {string|null} [error]  Optional technical detail.
 * @returns {{success: false, message: string, error: string|null}}
 */
function failure(message, error = null) {
  return {
    success: false,
    message,
    error,
  };
}

module.exports = { success, failure };
