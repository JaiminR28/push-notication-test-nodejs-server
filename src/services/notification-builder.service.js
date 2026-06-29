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
 *   { notification: { title, body }, data: { ...string values } }
 *
 * Note: FCM requires every value in `data` to be a string.
 */

const {
  ISSUE_TYPE_TITLES,
  DEFAULT_NOTIFICATION_TITLE,
  DEFAULT_DEEP_LINK_SCREEN,
} = require('../config/constants');
const { stripHtml, truncate } = require('../utils/html');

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
 * Map an entry's issueType to a notification title.
 * @param {string} issueType
 * @returns {string}
 */
function titleForIssueType(issueType) {
  return ISSUE_TYPE_TITLES[issueType] || DEFAULT_NOTIFICATION_TITLE;
}

/**
 * Derive a human-readable body from an entry: prefer the title, fall back to a
 * stripped/truncated description, then the issue number.
 * @param {object} entry
 * @returns {string}
 */
function bodyForEntry(entry) {
  const title = (entry.title || '').trim();
  const description = truncate(stripHtml(entry.description), 150);
  const base = title || description || entry.issueNumber || 'New entry';
  // Prefix with the issue number for quick context when available.
  return entry.issueNumber ? `${entry.issueNumber}: ${base}` : base;
}

/**
 * Build a full FCM payload from an entry object.
 * @param {object} entry  One entry from entries.json.
 * @returns {{ notification: { title: string, body: string }, data: Record<string,string> }}
 */
function buildFromEntry(entry) {
  const title = titleForIssueType(entry.issueType);
  const body = bodyForEntry(entry);

  // Deep-link data: tells the mobile app where to navigate.
  const data = toStringData({
    entryId: entry.id,
    issueType: entry.issueType,
    issueNumber: entry.issueNumber,
    priority: entry.priority,
    status: entry.status,
    screen: DEFAULT_DEEP_LINK_SCREEN,
  });

  return { notification: { title, body }, data };
}

/**
 * Build a full FCM payload from custom input.
 * @param {{ title: string, body: string, data?: object }} input
 * @returns {{ notification: { title: string, body: string }, data: Record<string,string> }}
 */
function buildCustom({ title, body, data = {} }) {
  // Default the deep-link screen if the caller didn't provide one.
  const mergedData = { screen: DEFAULT_DEEP_LINK_SCREEN, ...data };
  return {
    notification: { title, body },
    data: toStringData(mergedData),
  };
}

module.exports = {
  buildFromEntry,
  buildCustom,
  // exported for reuse/testing
  titleForIssueType,
  toStringData,
};
