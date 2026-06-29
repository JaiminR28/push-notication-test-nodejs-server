'use strict';

/**
 * HTTP request logging via Morgan.
 *
 * Uses a concise "dev" format in development and the standard "combined"
 * Apache format in production. Centralizing this keeps `app.js` clean and
 * lets us tweak logging in one place.
 */

const morgan = require('morgan');
const config = require('../config/env');

const format = config.isProduction ? 'combined' : 'dev';

module.exports = morgan(format);
