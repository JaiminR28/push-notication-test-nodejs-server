'use strict';

/**
 * Centralized environment configuration.
 *
 * This is the ONLY module that reads from `process.env`. Everything else
 * imports the typed `config` object below. Keeping env access in one place
 * makes the app easy to reason about and mirrors how a .NET backend would
 * bind configuration to a strongly-typed options object.
 */

const path = require('path');
const dotenv = require('dotenv');

// Load variables from `.env` into process.env (no-op if the file is absent).
dotenv.config();

const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

const config = {
  projectRoot: PROJECT_ROOT,
  port: parseInt(process.env.PORT, 10) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',

  firebase: {
    // Absolute path to the service account JSON, resolved from project root.
    // Used for local development.
    serviceAccountPath: path.resolve(
      PROJECT_ROOT,
      process.env.FIREBASE_SERVICE_ACCOUNT_PATH || 'firebase/service-account.json'
    ),
    // The full service account JSON as a string. Preferred on hosts where you
    // can't ship a file (e.g. Render): set FIREBASE_SERVICE_ACCOUNT_JSON to the
    // entire JSON on one line. When present, it wins over serviceAccountPath.
    serviceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON || null,
  },

  mongo: {
    // When set, the app stores data in MongoDB instead of local JSON files.
    uri: process.env.MONGODB_URI || null,
    dbName: process.env.MONGODB_DB || null,
  },

  notifications: {
    // Per-platform delivery tuning. These must stay in sync with the mobile app:
    //   - androidChannelId: the EXACT NotificationChannel id the app registers.
    //     Bump it (…_v2) whenever the sound changes — a channel's sound is
    //     locked at creation, so a new id forces Android to re-create it.
    //   - androidSound: the bare res/raw resource name on Android (NO extension).
    //   - iosSound: the bundled filename on iOS (WITH extension).
    androidChannelId: process.env.ANDROID_CHANNEL_ID || 'lev8_custom_sound_v1',
    androidSound: process.env.ANDROID_SOUND || 'custom2',
    iosSound: process.env.IOS_SOUND || 'custom2.wav',
  },
};

config.isDevelopment = config.nodeEnv === 'development';
config.isProduction = config.nodeEnv === 'production';

module.exports = config;
