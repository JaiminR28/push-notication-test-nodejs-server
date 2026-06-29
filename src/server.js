'use strict';

/**
 * Server entry point.
 *
 * Responsibilities (kept separate from app wiring in app.js):
 *   1. Load configuration.
 *   2. Initialize Firebase (fail fast if credentials are missing/invalid).
 *   3. Start the HTTP listener.
 *   4. Handle graceful shutdown and fatal errors.
 */

const config = require('./config/env');
const app = require('./app');
const { initFirebase } = require('./services/firebase.service');

function start() {
  // Real-creds-only policy: refuse to start without valid Firebase credentials.
  try {
    initFirebase();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`[startup] Firebase initialization failed:\n  ${err.message}`);
    process.exit(1);
  }

  const server = app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(`[startup] LEV8 Notification Simulator listening on http://localhost:${config.port}`);
    // eslint-disable-next-line no-console
    console.log(`[startup] API docs available at http://localhost:${config.port}/docs`);
    // eslint-disable-next-line no-console
    console.log(`[startup] Environment: ${config.nodeEnv}`);
  });

  // Graceful shutdown.
  const shutdown = (signal) => {
    // eslint-disable-next-line no-console
    console.log(`[shutdown] ${signal} received, closing server…`);
    server.close(() => {
      // eslint-disable-next-line no-console
      console.log('[shutdown] server closed.');
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  // Last-resort safety nets.
  process.on('unhandledRejection', (reason) => {
    // eslint-disable-next-line no-console
    console.error('[fatal] unhandled promise rejection:', reason);
  });
  process.on('uncaughtException', (err) => {
    // eslint-disable-next-line no-console
    console.error('[fatal] uncaught exception:', err);
    process.exit(1);
  });
}

start();
