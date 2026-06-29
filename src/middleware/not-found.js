'use strict';

const AppError = require('../utils/app-error');

/**
 * Catch-all for unmatched routes. Forwards a 404 AppError to the centralized
 * error handler so the response shape stays consistent with the rest of the API.
 */
function notFound(req, res, next) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;
