import { toM } from './j2m.js';

/**
 * Create a Showdown converter lazily
 * @returns {Object} Showdown converter
 * @private
 */
function getConverter() {
  if (!window.showdown) {
    throw new Error('Showdown not available');
  }
  
  // Create a converter with the default settings
  return new window.showdown.Converter({
    tables: true,
    strikethrough: true,
    taskOptions: true
  });
}

/**
 * Sanitize HTML with DOMPurify
 * @param {string} html - HTML to sanitize
 * @returns {string} Sanitized HTML
 * @private
 */
function sanitizeHtml(html) {
  if (!window.DOMPurify) {
    throw new Error('DOMPurify not available');
  }
  
  return window.DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 's', 'ol', 'ul', 'li', 'blockquote', 'code', 'pre', 'a', 'img', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    ALLOWED_ATTR: ['href', 'title', 'alt', 'src', 'width', 'height'],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed']
  });
}

/**
 * Render Markdown text
 * @param {string} markdown - Markdown text
 * @returns {string} Rendered HTML
 */
export function renderMarkdown(markdown) {
  const converter = getConverter();
  const html = converter.makeHtml(markdown);
  return sanitizeHtml(html);
}

/**
 * Render Jira markup text
 * @param {string} jiraMarkup - Jira markup text
 * @returns {string} Rendered HTML
 */
export function renderJiraMarkup(jiraMarkup) {
  // Convert Jira markup to Markdown first
  const markdown = toM(jiraMarkup);
  // Then render Markdown to HTML
  return renderMarkdown(markdown);
}

/**
 * Set safe HTML content on an element
 * @param {Element} element - The element to update
 * @param {string} html - Safe HTML content
 */
export function setSafeHtml(element, html) {
  element.innerHTML = html;
}