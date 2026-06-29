'use strict';

/**
 * Swagger / OpenAPI configuration.
 *
 * The spec is assembled by `swagger-jsdoc` from the `@openapi` JSDoc blocks
 * placed alongside each route definition, and served by `swagger-ui-express`
 * at `/docs`. Documenting endpoints inline keeps the docs next to the code
 * that implements them.
 */

const swaggerJSDoc = require('swagger-jsdoc');
const path = require('path');
const config = require('./env');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'LEV8 Notification Simulator API',
      version: '1.0.0',
      description:
        'Production-style backend that builds and sends Firebase Cloud Messaging (FCM) push notifications for the LEV8 app. JSON files act as the database to ease a future migration to .NET / SQL Server.',
    },
    servers: [
      { url: `http://localhost:${config.port}`, description: 'Local development' },
    ],
    components: {
      schemas: {
        ApiSuccess: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'OK' },
            data: { type: 'object', nullable: true },
          },
        },
        ApiError: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Resource not found' },
            error: { type: 'string', nullable: true },
          },
        },
      },
    },
  },
  // Scan route files (and this app) for @openapi annotations.
  apis: [
    path.resolve(__dirname, '..', 'routes', '*.js'),
    path.resolve(__dirname, '..', 'app.js'),
  ],
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;
