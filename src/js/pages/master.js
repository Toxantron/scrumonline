/**
 * Master page JavaScript for ScrumOnline
 * Handles session management, invite links, source tabs, poll controls,
 * team completion, and session wiping.
 */

import { get, post } from '../lib/api.js';
import { $, $$, setText, setHidden, toggleClass, cloneTemplate } from '../lib/dom.js';
import { getCookie } from '../lib/cookies.js';
import { initSources } from '../plugins/registry.js';

/**
 * Initialize the master page
 */
export async function initMaster() {
  // Read session ID from body dataset
  const sessionId = document.body.dataset.sessionId;
  if (!sessionId) {
    return;
  }

  // Initialize state
  const state = {
    currentSourceId: 'default'
  };

  // Private session guard
  if (!(await guardPrivateSession(sessionId))) {
    return;
  }

  // Build invite link/QR
  buildInviteLink(sessionId);

  // Setup source tabs
  setupSourceTabs();

  // Setup default poll controls
  setupDefaultPollControls(sessionId);

  // Setup team complete and wipe controls
  setupTeamCompleteAndWipe(sessionId);

  // Initialize sources
  initSources(createMasterFacade(sessionId));

  // Set up stopwatch
  setupStopwatch();
}

/**
 * Guard against private sessions without a token
 * @param {string} sessionId - The session ID
 * @returns {Promise<boolean>} True if access is allowed
 */
async function guardPrivateSession(sessionId) {
  try {
    const response = await get(`/api/session/requiresPassword/${sessionId}`);
    
    if (response.success === true) {
      // Redirect to 404 for private sessions without token
      window.location.replace('/404.html');
      return false;
    }
    
    return true;
  } catch (error) {
    // 400, 403, 404 also redirect
    if (error.status === 400 || error.status === 403 || error.status === 404) {
      window.location.replace('/404.html');
      return false;
    }
    
    // Other errors show message and abort
    showError(error.message || 'An error occurred');
    return false;
  }
}

/**
 * Build the invite link and QR code
 * @param {string} sessionId - The session ID
 */
function buildInviteLink(sessionId) {
  const token = getCookie('session-token-' + sessionId);
  const joinBase = $('#invite').dataset.joinBase;
  const joinUrl = joinBase + sessionId + (token ? `?token=${encodeURIComponent(token)}` : '');
  
  const joinLink = $('#join-link');
  joinLink.href = joinUrl;
  joinLink.textContent = joinUrl;
  
  const joinQr = $('#join-qr');
  joinQr.src = `https://chart.googleapis.com/chart?chs=300x300&cht=qr&chl=${encodeURIComponent(joinUrl)}&choe=UTF-8`;
  setHidden(joinQr, false);
}

/**
 * Setup source tab switching
 */
function setupSourceTabs() {
  const sourceTabs = $('#source-tabs');
  sourceTabs.addEventListener('click', (event) => {
    if (event.target.matches('[data-action="select-source"]')) {
      event.preventDefault();
      const tab = event.target.closest('li[data-source-id]');
      if (tab) {
        const sourceId = tab.dataset.sourceId;
        selectSource(sourceId);
      }
    }
  });
}

/**
 * Select a source tab
 * @param {string} sourceId - The source ID to select
 */
function selectSource(sourceId) {
  const activeTab = $('#source-tabs').querySelector('li.active');
  if (activeTab) {
    toggleClass(activeTab, 'active', false);
  }
  
  const newActiveTab = $('#source-tabs').querySelector(`li[data-source-id="${sourceId}"]`);
  if (newActiveTab) {
    toggleClass(newActiveTab, 'active', true);
  }
  
  // Hide all source panels
  const panels = $$('.source-panel[data-source-id]');
  panels.forEach(panel => {
    setHidden(panel, true);
  });
  
  // Show the selected panel
  const selectedPanel = $(`[data-source-id="${sourceId}"]`);
  if (selectedPanel) {
    setHidden(selectedPanel, false);
  }
  
  // Update state
  state.currentSourceId = sourceId;
}

/**
 * Setup default poll controls
 * @param {string} sessionId - The session ID
 */
function setupDefaultPollControls(sessionId) {
  const defaultForm = $('#default-form');
  const defaultStop = $('#default-stop');
  
  if (defaultForm) {
    defaultForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const topic = $('#default-topic').value.trim();
      const description = $('#default-description').value;
      const url = $('#default-url').value;
      startPoll(sessionId, topic, description, url);
    });
  }
  
  if (defaultStop) {
    defaultStop.addEventListener('click', (event) => {
      event.preventDefault();
      stopPoll(sessionId);
    });
  }
}

/**
 * Start a new poll
 * @param {string} sessionId - The session ID
 * @param {string} topic - The poll topic
 * @param {string} description - The poll description
 * @param {string} url - The poll URL
 */
async function startPoll(sessionId, topic, description = '', url = '') {
  // Validate topic
  if (!topic) {
    showError('Please enter a topic.');
    return;
  }
  
  try {
    const response = await post(`/api/poll/topic/${sessionId}`, {
      topic,
      description,
      url
    });
    
    clearError();
    // In a real implementation, we would update the UI with the new poll
  } catch (error) {
    showError(error.message || 'Failed to start poll');
  }
}

/**
 * Stop the current poll
 * @param {string} sessionId - The session ID
 */
async function stopPoll(sessionId) {
  try {
    const response = await post(`/api/poll/close/${sessionId}`);
    clearError();
    // In a real implementation, we would update the UI to show the poll is closed
  } catch (error) {
    showError(error.message || 'Failed to stop poll');
  }
}

/**
 * Setup team complete and wipe controls
 * @param {string} sessionId - The session ID
 */
function setupTeamCompleteAndWipe(sessionId) {
  const teamComplete = $('#team-complete');
  const wipeSession = $('#wipe-session');
  
  if (teamComplete) {
    teamComplete.addEventListener('click', (event) => {
      event.preventDefault();
      setTeamComplete(true);
    });
  }
  
  if (wipeSession) {
    wipeSession.addEventListener('click', (event) => {
      event.preventDefault();
      if (confirm('Do you want to delete the session and wipe all associated data?')) {
        wipeSessionData(sessionId);
      }
    });
  }
}

/**
 * Mark team as complete
 * @param {boolean} complete - Whether team is complete
 */
function setTeamComplete(complete) {
  if (complete) {
    setHidden($('#team-panel'), true);
    setHidden($('#live-poll'), false);
    setHidden($('#statistics-panel'), false);
  }
}

/**
 * Wipe session data
 * @param {string} sessionId - The session ID
 */
async function wipeSessionData(sessionId) {
  try {
    const response = await post(`/api/session/wipe/${sessionId}`);
    window.location.replace('/404.html');
  } catch (error) {
    showError(error.message || 'Failed to wipe session');
  }
}

/**
 * Create the master facade for plugins
 * @param {string} sessionId - The session ID
 * @returns {Object} The master facade
 */
function createMasterFacade(sessionId) {
  return {
    sessionId,
    startPoll,
    stopPoll,
    showError
  };
}

/**
 * Show an error message
 * @param {string} message - The error message to display
 */
function showError(message) {
  const errorElement = $('#master-error');
  if (errorElement) {
    setText(errorElement, message);
    setHidden(errorElement, false);
  }
}

/**
 * Clear the error message
 */
function clearError() {
  const errorElement = $('#master-error');
  if (errorElement) {
    setText(errorElement, '');
    setHidden(errorElement, true);
  }
}

/**
 * Setup the stopwatch
 */
function setupStopwatch() {
  // Implementation would go here for updating the stopwatch element
  // For now, we just set up the basic structure
  const stopwatch = $('#stopwatch');
  if (stopwatch) {
    // This would be implemented in a future task
    stopwatch.textContent = '00:00';
  }
}