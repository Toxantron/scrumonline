/**
 * Format milliseconds as mm:ss
 * @param {number} milliseconds - The time in milliseconds
 * @returns {string} Formatted time string
 */
export function formatClock(milliseconds) {
  return new Date(milliseconds).toISOString().slice(14, 19);
}

/**
 * Format a date value as localized medium date and time
 * @param {string|number} value - The date value
 * @returns {string} Formatted date string or empty if invalid
 */
export function formatDate(value) {
  if (!value) return '';
  
  const date = new Date(value);
  if (isNaN(date.getTime())) return '';
  
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Debounce a function call
 * @param {Function} fn - The function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(fn, wait = 300) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn.apply(this, args), wait);
  };
}