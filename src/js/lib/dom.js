/**
 * Get a single element by ID
 * @param {string} id - The element ID, optionally prefixed with '#'
 * @returns {Element|null} The element or null if not found
 */
export function $(id) {
  return document.getElementById(id.replace(/^#/, ''));
}

/**
 * Get multiple elements by CSS selector
 * @param {string} selector - CSS selector
 * @returns {NodeList} NodeList of matching elements
 */
export function $$(selector) {
  return document.querySelectorAll(selector);
}

/**
 * Set text content of an element
 * @param {Element} element - The element to update
 * @param {string} text - The text to set
 */
export function setText(element, text) {
  element.textContent = text;
}

/**
 * Set hidden state of an element
 * @param {Element} element - The element to update
 * @param {boolean} hidden - Whether to hide the element
 */
export function setHidden(element, hidden) {
  element.hidden = hidden;
}

/**
 * Toggle a CSS class on an element
 * @param {Element} element - The element to update
 * @param {string} className - The CSS class name
 * @param {boolean} force - Whether to add or remove the class
 */
export function toggleClass(element, className, force) {
  element.classList.toggle(className, force);
}

/**
 * Clone a template element
 * @param {string} id - The template ID
 * @returns {Element} The cloned element
 */
export function cloneTemplate(id) {
  const template = $(id);
  if (!template) {
    throw new Error(`Missing template: ${id}`);
  }
  return template.content.cloneNode(true).firstElementChild;
}

/**
 * Decode HTML entities in text
 * @param {string} text - Text with HTML entities
 * @returns {string} Decoded text
 */
export function decodeEntities(text) {
  const textarea = document.createElement('textarea');
  textarea.innerHTML = text;
  return textarea.value;
}

/**
 * Validate and sanitize a URL
 * @param {string} value - The URL to validate
 * @param {string} fallback - Fallback URL if invalid
 * @returns {string} Valid URL or fallback
 */
export function safeUrl(value, fallback = '#') {
  try {
    const url = new URL(value, window.location.href);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return url.href;
    }
    return fallback;
  } catch {
    return fallback;
  }
}