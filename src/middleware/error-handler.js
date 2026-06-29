'use strict';

const config = require('../config/env');
const AppError = require('../utils/app-error');
const { failure } = require('../utils/api-response');

/**
 * Centralized error-handling middleware (must be registered last).
 *
 * Produces a consistent `{ success:false, message, error }` envelope for every
 * error. Operational `AppError`s map to their own status code; anything else is
 * treated as an unexpected 500 and its details are hidden in production.
 *
 * Express identifies error middleware by its four-argument signature, so
 * `next` must stay in the parameter list even though it is unused.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const isAppError = err instanceof AppError;
  const statusCode = isAppError ? err.statusCode : 500;

  // Client-facing message. For unexpected errors in production, stay generic.
  const message = isAppError || config.isDevelopment
    ? err.message
    : 'Internal server error';

  // Technical detail: include the underlying message/stack only in development.
  const errorDetail = config.isDevelopment ? (err.stack || err.message) : (isAppError ? err.code || null : null);

  // Always log the failure server-side.
  // eslint-disable-next-line no-console
  console.error(`[error] ${req.method} ${req.originalUrl} -> ${statusCode}: ${err.message}`);

  res.status(statusCode).json(failure(message, errorDetail));
}

module.exports = errorHandler;
