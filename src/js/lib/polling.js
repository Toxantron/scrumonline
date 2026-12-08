/**
 * Create a poller with adaptive interval
 * @param {Object} options - Polling options
 * @param {number} options.interval - Base interval in ms
 * @param {Function} options.request - Request function to call
 * @param {Function} options.onResult - Callback for successful results
 * @param {Function} options.onError - Callback for errors
 * @returns {Object} Poller object with start and stop methods
 */
export function createPoller({ interval, request, onResult, onError }) {
  let timerId = null;
  let scale = 2.5; // Scale goes from 1.0 to 5.0 and starts in the middle
  let isRunning = false;
  
  // Scale goes from 1.0 to 5.0 and starts in the middle
  const minScale = 1.0;
  const maxScale = 5.0;
  
  /**
   * Perform a polling tick
   * @private
   */
  async function tick() {
    if (!isRunning) return;
    
    try {
      const result = await request();
      onResult(result);
      
      // Scale goes from 1.0 to 5.0 and starts in the middle
      if (scale > minScale) {
        scale -= 0.05;
      }
    } catch (error) {
      onError(error);
      
      // Increase scale 4 times faster than decrease
      if (scale < maxScale) {
        scale += 0.2;
      }
    }
    
    // Schedule next tick only after current request settles
    if (isRunning) {
      const adjustedInterval = interval * scale;
      // Quadruple polling interval while tab is out of focus
      const finalInterval = document.hasFocus() ? adjustedInterval : adjustedInterval * 4;
      timerId = setTimeout(tick, finalInterval);
    }
  }
  
  /**
   * Start the poller
   */
  function start() {
    if (isRunning) return;
    isRunning = true;
    tick();
  }
  
  /**
   * Stop the poller
   */
  function stop() {
    isRunning = false;
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
  }
  
  return {
    start,
    stop
  };
}