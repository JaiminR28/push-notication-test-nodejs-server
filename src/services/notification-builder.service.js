'use strict';

/**
 * Notification builder.
 *
 * Turns a LEV8 entry (or custom input) into a complete FCM message payload.
 * ALL notification formatting/deep-link logic lives here so it can be ported
 * to .NET as one cohesive unit, and so the rest of the app never hand-builds
 * a payload.
 *
 * Output shape (consumed by firebase.service):
 *   {
 *     notification: { title, body },
 *     data: { ...string values },
 *     android: { priority, notification: { channelId, sound, ... } },
 *     apns:    { payload: { aps: { alert, sound, ... } }, fcmOptions: { imageUrl } },
 *   }
 *
 * The `android` / `apns` blocks are the server-side equivalent of the mobile
 * client's `Platform.select`, so an FCM push renders like a local toast.
 *
 * Note: FCM requires every value in `data` to be a string.
 */

const {
  PREFIX_TEMPLATES,
  DEFAULT_TEMPLATE,
  DEFAULT_DEEP_LINK_SCREEN,
  ANDROID_CHANNEL_ID,
  ANDROID_SOUND,
  IOS_SOUND,
  NOTIFICATION_ACCENT_COLOR,
  BODY_TRUNCATE_LEN,
  SUBTITLE_TRUNCATE_LEN,
  IMAGE_SOURCE_FIELD,
} = require('../config/constants');
const { stripHtml, truncate } = require('../utils/html');
const { formatDueDate, formatShortDate } = require('../utils/date');

/**
 * Coerce every value of an object to a string (FCM data requirement).
 * Null/undefined values are dropped.
 * @param {object} [obj={}]
 * @returns {Record<string,string>}
 */
function toStringData(obj = {}) {
  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined || value === null) continue;
    out[key] = typeof value === 'string' ? value : JSON.stringify(value);
  }
  return out;
}

/**
 * Resolve the template for an entry from its `prefix` (ISU/HAZ/LOG/INC),
 * falling back to a generic default for unknown/missing prefixes.
 * @param {object} entry
 * @returns {typeof DEFAULT_TEMPLATE}
 */
function templateForEntry(entry) {
  return PREFIX_TEMPLATES[entry.prefix] || DEFAULT_TEMPLATE;
}

/** True when a string looks like an http(s) URL usable as a notification image. */
function isImageUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value.trim());
}

/**
 * Build the multi-line notification body, mirroring the client's per-type
 * layout. Empty lines are skipped so a blank description leaves no gaps.
 * @param {object} entry
 * @param {typeof DEFAULT_TEMPLATE} template
 * @returns {string}
 */
function buildRichBody(entry, template) {
  const desc = truncate(stripHtml(entry.description), BODY_TRUNCATE_LEN);
  const lines = [desc || entry.issueNumber || 'New entry'];

  if (template.showDue) {
    const due = formatDueDate(entry.dueDateTime);
    if (due) lines.push(`🗓️ Due: ${due}`);
  }

  if (template.priorityLabel && entry.priority) {
    lines.push(`⚡️ ${template.priorityLabel}: ${entry.priority}`);
  }

  if (template.showCreatedBy) {
    const creator = entry.createdByName || entry.createdBy;
    if (creator) lines.push(`👤 created By: ${creator}`);
  }

  lines.push('read more >>');
  return lines.join('\n');
}

/**
 * Build the compact iOS subtitle line. Prefers a short snippet of the entry's
 * description (ending with an ellipsis when truncated); falls back to the
 * "Due Jul 02 · High" metadata line when there's no description.
 * Returns '' when there's nothing meaningful to show.
 * @param {object} entry
 * @param {typeof DEFAULT_TEMPLATE} template
 * @returns {string}
 */
function buildSubtitle(entry, template) {
  const desc = stripHtml(entry.description);
  if (desc) return truncate(desc, SUBTITLE_TRUNCATE_LEN);

  const parts = [];
  if (template.showDue) {
    const due = formatShortDate(entry.dueDateTime);
    if (due) parts.push(`Due ${due}`);
  }
  if (template.priorityLabel && entry.priority) parts.push(entry.priority);
  return parts.join(' · ');
}

/**
 * Assemble the Android delivery block (channel, custom sound, accent color,
 * high priority, optional BigPicture image).
 * @param {string|undefined} imageUrl
 * @returns {object}
 */
function buildAndroidConfig(imageUrl) {
  const notification = {
    channelId: ANDROID_CHANNEL_ID,
    sound: ANDROID_SOUND,
    color: NOTIFICATION_ACCENT_COLOR,
    notificationPriority: 'PRIORITY_HIGH',
    visibility: 'PUBLIC',
  };
  // A body with newlines expands as BigText automatically; an image upgrades
  // it to BigPicture.
  if (imageUrl) notification.image = imageUrl;
  return { priority: 'high', notification };
}

/**
 * Assemble the APNS delivery block. The subtitle requires the `alert` object
 * form; `mutable-content` lets a Notification Service Extension attach the image.
 * @param {{ title: string, subtitle?: string, body: string }} alert
 * @param {string|undefined} imageUrl
 * @returns {object}
 */
function buildApnsConfig(alert, imageUrl) {
  const aps = {
    alert: { title: alert.title, body: alert.body },
    sound: IOS_SOUND,
    'mutable-content': 1,
    'interruption-level': 'active',
  };
  if (alert.subtitle) aps.alert.subtitle = alert.subtitle;
  const apns = { payload: { aps } };
  if (imageUrl) apns.fcmOptions = { imageUrl };
  return apns;
}

/**
 * Build a full FCM payload from an entry object.
 * @param {object} entry  One entry from entries.json.
 * @returns {object} FCM message: { notification, data, android, apns }.
 */
function buildFromEntry(entry) {
  const template = templateForEntry(entry);
  const title = `${template.emoji} ${template.label} • ${entry.title || ''}`.trim();
  const body = buildRichBody(entry, template);
  const subtitle = buildSubtitle(entry, template);
  const imageUrl = isImageUrl(entry[IMAGE_SOURCE_FIELD]) ? entry[IMAGE_SOURCE_FIELD].trim() : undefined;

  // Deep-link data: tells the mobile app where to navigate.
  const data = toStringData({
    type: template.dataType,
    entryId: entry.id,
    prefix: entry.prefix,
    issueNumber: entry.issueNumber,
    priority: entry.priority,
    status: entry.status,
    screen: DEFAULT_DEEP_LINK_SCREEN,
  });

  return {
    notification: { title, body },
    data,
    android: buildAndroidConfig(imageUrl),
    apns: buildApnsConfig({ title, subtitle, body }, imageUrl),
  };
}

/**
 * Build a full FCM payload from custom input. Custom/broadcast sends get the
 * same per-platform delivery treatment (channel + sounds) as entry sends. An
 * optional `data.imageUrl` attaches an image; everything else is caller-defined.
 * @param {{ title: string, body: string, data?: object }} input
 * @returns {object} FCM message: { notification, data, android, apns }.
 */
function buildCustom({ title, body, data = {} }) {
  // Default the deep-link screen if the caller didn't provide one.
  const { imageUrl: rawImage, subtitle, ...rest } = data;
  const imageUrl = isImageUrl(rawImage) ? rawImage.trim() : undefined;
  const mergedData = { screen: DEFAULT_DEEP_LINK_SCREEN, ...rest };

  return {
    notification: { title, body },
    data: toStringData(mergedData),
    android: buildAndroidConfig(imageUrl),
    apns: buildApnsConfig({ title, subtitle, body }, imageUrl),
  };
}

module.exports = {
  buildFromEntry,
  buildCustom,
  // exported for reuse/testing
  templateForEntry,
  buildRichBody,
  toStringData,
};
