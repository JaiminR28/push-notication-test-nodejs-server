'use strict';

/**
 * Application-wide constants.
 *
 * All "magic strings" live here so behaviour is configured in one place and
 * stays consistent across the builder, services, and controllers.
 */

const config = require('./env');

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

// Notification templates, keyed off the entry's `prefix` (clean: ISU/HAZ/LOG/INC).
// This mirrors the mobile client's `createNotificationData` switch 1:1, so an
// FCM push from the server renders identically to a locally-scheduled toast.
//
//   emoji         — leading glyph in the title
//   label         — human type name in the title ("Issue", "Hazard", …)
//   showDue       — include the "🗓️ Due: …" body line
//   priorityLabel — null = omit priority; otherwise "Priority" / "Severity"
//   showCreatedBy — include the "👤 created By: …" body line
const PREFIX_TEMPLATES = {
  ISU: { emoji: '⚠️', label: 'Issue', showDue: true, priorityLabel: 'Priority', showCreatedBy: true },
  HAZ: { emoji: '🚧', label: 'Hazard', showDue: true, priorityLabel: 'Priority', showCreatedBy: true },
  INC: { emoji: '🚨', label: 'Incident', showDue: true, priorityLabel: 'Severity', showCreatedBy: true },
  LOG: { emoji: '📝', label: 'Log', showDue: false, priorityLabel: null, showCreatedBy: false },
};

// Used when an entry has an unknown / missing prefix.
const DEFAULT_TEMPLATE = {
  emoji: '🔔',
  label: 'Entry',
  showDue: false,
  priorityLabel: null,
  showCreatedBy: false,
};

// Used when an entry has an unknown / missing prefix.
const DEFAULT_NOTIFICATION_TITLE = '🔔 New Entry';

// Default mobile screen the notification deep-links into.
const DEFAULT_DEEP_LINK_SCREEN = 'IssueDetails';

// FCM `data` payload for entry sends, matching the production app's shape:
//   { customerId, eventId, issueId, type }
// The server only sends "new entry" pushes, so `type` is always 'issueCreated'
// (prod also uses 'issueComment' / 'issueAttachment', which this server never
// emits). customerId/eventId come from the entry, falling back to these when
// absent.
const NOTIFICATION_EVENT_TYPE = 'issueCreated';
const DEFAULT_CUSTOMER_ID = '65';
const DEFAULT_EVENT_ID = '0';

// Per-platform delivery configuration (FCM equivalents of the client's
// `Platform.select`). Sound/channel names must also exist in the mobile app.
//
// These are env-overridable (see config/env.js → notifications) so the channel
// id and sounds can be coordinated with the mobile app without a code change.
//
// On Android 8+ the sound is owned by the CHANNEL, not the payload — a channel's
// sound is locked at creation and can't be changed afterwards. The versioned id
// (vs. the old 'default' channel that already exists with the system sound)
// forces Android to create the channel with our custom sound; bump the suffix
// (ANDROID_CHANNEL_ID=…_v2) whenever the sound changes. The mobile app MUST
// register this exact channel id with the matching sound.
const ANDROID_CHANNEL_ID = config.notifications.androidChannelId;
const ANDROID_SOUND = config.notifications.androidSound; // bare res/raw name on Android (no extension)
const IOS_SOUND = config.notifications.iosSound; // bundled filename on iOS (with extension)
const NOTIFICATION_ACCENT_COLOR = '#E11D48'; // small-icon tint on Android

// Characters to keep from the (stripped) description in the body. Client used 40.
const BODY_TRUNCATE_LEN = 40;

// Entry field used as the notification image (Android BigPicture / iOS attachment).
const IMAGE_SOURCE_FIELD = 'customerLogo';

// Notification history status values.
const NOTIFICATION_STATUS = {
  SENT: 'sent',
  FAILED: 'failed',
};

module.exports = {
  COLLECTIONS,
  PLATFORMS,
  PREFIX_TEMPLATES,
  DEFAULT_TEMPLATE,
  DEFAULT_NOTIFICATION_TITLE,
  DEFAULT_DEEP_LINK_SCREEN,
  NOTIFICATION_EVENT_TYPE,
  DEFAULT_CUSTOMER_ID,
  DEFAULT_EVENT_ID,
  ANDROID_CHANNEL_ID,
  ANDROID_SOUND,
  IOS_SOUND,
  NOTIFICATION_ACCENT_COLOR,
  BODY_TRUNCATE_LEN,
  IMAGE_SOURCE_FIELD,
  NOTIFICATION_STATUS,
};
