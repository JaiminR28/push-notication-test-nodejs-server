'use strict';

const AppError = require('../utils/app-error');

/**
 * Body validation middleware factory.
 *
 * Returns middleware that ensures every field in `requiredFields` is present
 * and non-empty on `req.body`. Centralizing this keeps controllers focused on
 * orchestration and produces a consistent 400 error envelope.
 *
 * @param {string[]} requiredFields
 * @returns {import('express').RequestHandler}
 */
function requireFields(requiredFields) {
  return function validate(req, res, next) {
    const body = req.body || {};
    const missing = requiredFields.filter((field) => {
      const value = body[field];
      return value === undefined || value === null || value === '';
    });

    if (missing.length > 0) {
      return next(
        AppError.badRequest(
          `Missing required field(s): ${missing.join(', ')}`,
          'VALIDATION_ERROR'
        )
      );
    }
    return next();
  };
}

module.exports = { requireFields };
