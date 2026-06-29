'use strict';

/**
 * Date helpers for notification formatting.
 *
 * LEV8 entries store timestamps as ISO-ish strings without a timezone
 * (e.g. "2026-07-02T13:21:00"). Notifications only ever show a calendar date,
 * so we format directly from the date parts and never apply a timezone shift.
 * Kept dependency-free to mirror the client's dayjs "MMM DD, YYYY" output.
 */

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/**
 * Format an ISO date string as "MMM DD, YYYY" (e.g. "Jul 02, 2026").
 * @param {string} [iso] Date or datetime string.
 * @returns {string} Formatted date, or '' for null/invalid input.
 */
function formatDueDate(iso) {
  if (typeof iso !== 'string' || iso.trim() === '') return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const day = String(date.getDate()).padStart(2, '0');
  return `${MONTHS[date.getMonth()]} ${day}, ${date.getFullYear()}`;
}

/**
 * Format an ISO date string as a compact "MMM DD" (e.g. "Jul 02").
 * Used for the iOS subtitle line.
 * @param {string} [iso]
 * @returns {string} Formatted date, or '' for null/invalid input.
 */
function formatShortDate(iso) {
  if (typeof iso !== 'string' || iso.trim() === '') return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const day = String(date.getDate()).padStart(2, '0');
  return `${MONTHS[date.getMonth()]} ${day}`;
}

module.exports = { formatDueDate, formatShortDate };
