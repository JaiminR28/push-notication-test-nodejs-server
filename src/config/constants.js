'use strict';

/**
 * Application-wide constants.
 *
 * All "magic strings" live here so behaviour is configured in one place and
 * stays consistent across the builder, services, and controllers.
 */

// JSON "collections" (file names without extension) used by the repositories.
const COLLECTIONS = {
  DEVICES: 'devices',
  ENTRIES: 'entries',
  NOTIFICATIONS: 'notifications',
};

// Supported device platforms.
const PLATFORMS = {
  IOS: 'ios',
  ANDROID: 'android',
  WEB: 'web',
};

// LEV8 issue types (as found in real entry objects) → notification title.
// The builder (Phase 6) keys off `entry.issueType` against this map.
const ISSUE_TYPE_TITLES = {
  issue: '📝 New Issue',
  incident: '🚨 New Incident',
  hazard: '⚠️ New Hazard',
  logOnly: '📋 New Log Entry',
};

// Used when an entry has an unknown / missing issueType.
const DEFAULT_NOTIFICATION_TITLE = '🔔 New Entry';

// Default mobile screen the notification deep-links into.
const DEFAULT_DEEP_LINK_SCREEN = 'IssueDetails';

// Notification history status values.
const NOTIFICATION_STATUS = {
  SENT: 'sent',
  FAILED: 'failed',
};

module.exports = {
  COLLECTIONS,
  PLATFORMS,
  ISSUE_TYPE_TITLES,
  DEFAULT_NOTIFICATION_TITLE,
  DEFAULT_DEEP_LINK_SCREEN,
  NOTIFICATION_STATUS,
};
