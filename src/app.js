'use strict';

/**
 * Express application wiring.
 *
 * This module builds and configures the Express app but does NOT start
 * listening — that is `server.js`'s job. Separating the two keeps the app
 * importable for tests and mirrors a clean .NET `Startup`/`Program` split.
 */

const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');

const requestLogger = require('./middleware/request-logger');
const notFound = require('./middleware/not-found');
const errorHandler = require('./middleware/error-handler');
const swaggerSpec = require('./config/swagger');
const apiRouter = require('./routes');
const { success } = require('./utils/api-response');

const app = express();

// --- Global middleware ---
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

/**
 * @openapi
 * /:
 *   get:
 *     summary: Health check
 *     description: Confirms the notification simulator is running.
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is up.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: LEV8 Notification Simulator Running }
 */
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'LEV8 Notification Simulator Running',
  });
});

// --- API documentation ---
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// Raw OpenAPI JSON (handy for codegen / importing into Postman).
app.get('/docs.json', (req, res) => success(res, swaggerSpec, 'OpenAPI specification'));

// --- API routes ---
app.use('/api', apiRouter);

// --- 404 + centralized error handling (must be last) ---
app.use(notFound);
app.use(errorHandler);

module.exports = app;
