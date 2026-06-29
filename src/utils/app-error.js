'use strict';

/**
 * Operational application error.
 *
 * Carries an HTTP status code and an optional machine-readable code so the
 * centralized error handler can produce a consistent response without each
 * layer having to know about Express `res`. Services throw `AppError`;
 * the error-handling middleware translates it to an HTTP response.
 */
class AppError extends Error {
  /**
   * @param {string} message  Human-readable message returned to the client.
   * @param {number} [statusCode=500]  HTTP status code.
   * @param {string} [code]  Optional machine-readable error code.
   */
  constructor(message, statusCode = 500, code) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    // Flags errors we intentionally threw (vs. unexpected bugs).
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message, code) {
    return new AppError(message, 400, code);
  }

  static notFound(message, code) {
    return new AppError(message, 404, code);
  }

  static internal(message, code) {
    return new AppError(message, 500, code);
  }
}

module.exports = AppError;
