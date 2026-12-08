/**
 * Plugin registry for source panels
 */
const registry = new Map();

/**
 * Register a source initializer
 * @param {string} id - The source ID
 * @param {Function} init - The initializer function
 */
export function registerSource(id, init) {
  registry.set(id, init);
}

/**
 * Initialize all registered sources
 * @param {Object} master - The master facade
 */
export function initSources(master) {
  const panels = document.querySelectorAll('.source-panel[data-source-id]');
  
  panels.forEach(panel => {
    const sourceId = panel.dataset.sourceId;
    const initializer = registry.get(sourceId);
    
    if (initializer) {
      try {
        initializer({ root: panel, master });
      } catch (error) {
        console.error(`Failed to initialize source ${sourceId}:`, error);
      }
    }
  });
}