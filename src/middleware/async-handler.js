'use strict';

/**
 * Wraps an async Express handler so rejected promises are forwarded to
 * `next()` and caught by the centralized error handler. This removes the
 * need for a try/catch in every controller.
 *
 * @param {Function} fn  async (req, res, next) => {...}
 * @returns {Function} Express middleware.
 */
function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
