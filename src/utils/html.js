'use strict';

/**
 * Small text helpers used by the notification builder.
 *
 * LEV8 entry `description` fields contain HTML (e.g. "<p>sdfa</p>"). FCM
 * notification bodies must be plain text, so we strip tags and collapse
 * whitespace before display.
 */

/**
 * Remove HTML tags and decode a few common entities from a string.
 * @param {string} [html='']
 * @returns {string} Plain-text, whitespace-collapsed string.
 */
function stripHtml(html = '') {
  if (typeof html !== 'string') return '';
  return html
    .replace(/<[^>]*>/g, ' ') // drop tags
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Truncate a string to `max` characters, appending an ellipsis if cut.
 * @param {string} [text='']
 * @param {number} [max=150]
 * @returns {string}
 */
function truncate(text = '', max = 150) {
  if (typeof text !== 'string') return '';
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

module.exports = { stripHtml, truncate };
