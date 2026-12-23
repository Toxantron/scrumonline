/**
 * Master page JavaScript for ScrumOnline
 * Handles session management, invite links, source tabs, poll controls,
 * team completion, and session wiping.
 */

import { get, post, deleteRequest } from '../lib/api.js';
import { $, $$, setText, setHidden, toggleClass, cloneTemplate, decodeEntities } from '../lib/dom.js';
import { getCookie } from '../lib/cookies.js';
import { initSources } from '../plugins/registry.js';
import { createPoller } from '../lib/polling.js';
import { formatClock } from '../lib/format.js';

// Session ID of this page, read from the body dataset on initialization
let sessionId = null;

// Shared state of the page
const state = {
  currentSourceId: 'default',
  timestamp: 0,
  flipped: false,
  consensus: false,
  votes: [],
  statistics: null,
  lastTopic: ''
};

// Module variables for stopwatch
let stopwatchInterval = null;
let elapsedMs = 0;

/**
 * Initialize the master page
 */
export async function initMaster() {
  // Read session ID from body dataset
  sessionId = document.body.dataset.sessionId;
  if (!sessionId) {
    return;
  }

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

  // Create poller
  const poller = createPoller({
    interval: 400,
    request: () => get(`/api/poll/current/${sessionId}?last=${state.timestamp}`),
    onResult: handlePollResult,
    onError: (error) => console.warn('Poll failed', error)
  });

  // Start polling
  poller.start();
}

// Bootstrap the page module when it is loaded
initMaster();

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
  
  // Show the selected panel. The tabs share the data-source-id attribute,
  // so scope the lookup to the panel itself instead of a bare attribute
  // selector ($ is getElementById and would never match).
  const [selectedPanel] = $$(`.source-panel[data-source-id="${sourceId}"]`);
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
      const url = $('#default-url')?.value ?? '';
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
    
    // Reset state on successful start
    state.flipped = false;
    state.consensus = false;
    
    // Reset all votes
    state.votes.forEach(vote => {
      vote.placed = false;
      vote.active = false;
    });
    
    renderVotes();
    resetStopwatch();
    startStopwatch();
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
    // Bind the session id for plugins: they call startPoll(topic,
    // description, url) and stopPoll() without knowing the session id.
    // Passing the raw functions would put the topic into the session id
    // slot and request /api/poll/topic/<topic> instead of the session.
    startPoll: (topic, description = '', url = '') => startPoll(sessionId, topic, description, url),
    stopPoll: () => stopPoll(sessionId),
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
    stopwatch.textContent = '00:00';
  }
}

/**
 * Reset the stopwatch
 */
function resetStopwatch() {
  if (stopwatchInterval) {
    clearInterval(stopwatchInterval);
  }
  elapsedMs = 0;
  const stopwatch = $('#stopwatch');
  if (stopwatch) {
    stopwatch.textContent = '00:00';
  }
}

/**
 * Start the stopwatch
 */
function startStopwatch() {
  resetStopwatch();
  stopwatchInterval = setInterval(() => {
    elapsedMs += 1000;
    const stopwatch = $('#stopwatch');
    if (stopwatch) {
      stopwatch.textContent = formatClock(elapsedMs);
    }
  }, 1000);
}

/**
 * Stop the stopwatch
 */
function stopStopwatch() {
  if (stopwatchInterval) {
    clearInterval(stopwatchInterval);
    stopwatchInterval = null;
  }
}

/**
 * Handle poll results
 * @param {Object} result - The poll result from the API
 */
async function handlePollResult(result) {
  if (result.unchanged) {
    return;
  }

  const wasFlipped = state.flipped;
  state.timestamp = result.timestamp;
  state.votes = [...result.votes].sort((a, b) => a.id - b.id);
  state.flipped = result.flipped;
  state.consensus = result.consensus;

  // Update session name
  const sessionName = $('#session-name');
  if (sessionName) {
    setText(sessionName, result.name);
  }

  // Fetch statistics if flipped and wasn't already flipped
  if (!wasFlipped && state.flipped) {
    await fetchStatistics();
  }

  // Handle topic update
  if (result.topic !== '') {
    setTeamComplete(true);
    
    if (result.topic !== state.lastTopic) {
      state.lastTopic = result.topic;
      const topicInput = $('#default-topic');
      const descriptionInput = $('#default-description');
      if (topicInput && descriptionInput) {
        topicInput.value = result.topic;
        descriptionInput.value = result.description;
      }
    }
  }

  // Render votes and team
  renderVotes();
  renderTeam();

  // Stop stopwatch if flipped
  if (state.flipped) {
    stopStopwatch();
  }
}

/**
 * Render vote cards
 */
function renderVotes() {
  const voteCards = $('#vote-cards');
  if (!voteCards) {
    return;
  }

  // Get existing card containers
  const existingCards = new Map();
  const existingCardElements = voteCards.querySelectorAll('.card-container[data-member-id]');
  existingCardElements.forEach(card => {
    const memberId = card.dataset.memberId;
    existingCards.set(memberId, card);
  });

  // Process each vote
  state.votes.forEach(vote => {
    let cardElement = existingCards.get(vote.id.toString());
    
    if (!cardElement) {
      // Clone template for new card
      cardElement = cloneTemplate('vote-card-template');
      cardElement.dataset.memberId = vote.id;
      const removeButton = cardElement.querySelector('[data-action="remove-member"]');
      if (removeButton) {
        removeButton.addEventListener('click', (event) => {
          event.preventDefault();
          removeMember(vote.id);
        });
      }
      voteCards.appendChild(cardElement);
    }

    // Update card content
    const cardFlip = cardElement.querySelector('.card-flip');
    const cardFront = cardElement.querySelector('.card.front');
    const cardBack = cardElement.querySelector('.card.back');
    const frontInner = cardElement.querySelector('[data-role="front-inner"]');
    const valueElement = cardElement.querySelector('[data-role="value"]');
    const nameElement = cardElement.querySelector('[data-role="name"]');
    const removeButton = cardElement.querySelector('[data-action="remove-member"]');

    if (cardFlip) {
      cardFlip.classList.toggle('flipped', state.flipped);
    }

    if (cardFront) {
      cardFront.classList.toggle('active', vote.active);
    }

    // Only members that already voted show the '?' placeholder, everyone
    // else keeps an empty card frame
    if (frontInner) {
      frontInner.hidden = !vote.placed;
    }

    if (cardBack) {
      cardBack.classList.toggle('active', vote.active);
      cardBack.classList.toggle('confirmed', state.consensus);
    }

    if (valueElement) {
      valueElement.textContent = decodeEntities(vote.value ?? '');
    }

    if (removeButton) {
      removeButton.hidden = !vote.canDelete;
    }

    if (nameElement) {
      nameElement.textContent = vote.name ?? '';
    }
  });

  // Remove cards that are no longer in the votes list
  existingCards.forEach((cardElement, memberId) => {
    if (!state.votes.some(vote => vote.id.toString() === memberId)) {
      cardElement.remove();
    }
  });
}

/**
 * Render team list
 */
function renderTeam() {
  const teamList = $('#team-list');
  if (!teamList) {
    return;
  }

  // Clear existing items
  teamList.innerHTML = '';

  // Add team members
  state.votes.forEach((vote, index) => {
    const listItem = document.createElement('li');
    listItem.className = 'list-group-item';
    listItem.textContent = `${index + 1}. ${vote.name}`;
    teamList.appendChild(listItem);
  });
}

/**
 * Remove a member from the session
 * @param {number} memberId - The member ID to remove
 */
async function removeMember(memberId) {
  try {
    const response = await deleteRequest(`/api/session/member/${sessionId}/${memberId}`);
    clearError();
    // Refresh the poll data to update the UI by triggering a new poll
    // This will cause the UI to reload with updated member list
  } catch (error) {
    showError(error.message || 'Failed to remove member');
  }
}

/**
 * Fetch statistics for the session
 */
async function fetchStatistics() {
  try {
    const response = await get(`/api/statistics/calculate/${sessionId}`);
    
    if (Array.isArray(response)) {
      if (!state.statistics) {
        // Initialize statistics with enabled false for new items
        state.statistics = response.map(item => ({ ...item, enabled: false }));
      } else {
        // Merge with existing statistics, preserving enabled state
        const existingNames = new Set(state.statistics.map(item => item.name));
        const newItems = response.filter(item => !existingNames.has(item.name));
        const merged = [...state.statistics];
        
        // Update existing items
        state.statistics.forEach(item => {
          const found = response.find(r => r.name === item.name);
          if (found) {
            item.enabled = found.enabled || item.enabled;
          }
        });
        
        // Add new items with enabled false
        newItems.forEach(item => {
          merged.push({ ...item, enabled: false });
        });
        
        state.statistics = merged;
      }
      
      renderStatistics();
    }
  } catch (error) {
    showError(error.message || 'Failed to fetch statistics');
  }
}

/**
 * Render statistics table
 */
function renderStatistics() {
  const statisticsEmpty = $('#statistics-empty');
  const statisticsTable = $('#statistics-table');
  const statisticsBody = $('#statistics-body');
  
  if (!statisticsEmpty || !statisticsTable || !statisticsBody) {
    return;
  }
  
  if (!state.statistics) {
    setHidden(statisticsEmpty, false);
    setHidden(statisticsTable, true);
    statisticsBody.innerHTML = '';
    return;
  }
  
  setHidden(statisticsEmpty, true);
  setHidden(statisticsTable, false);
  statisticsBody.innerHTML = '';
  
  const baseUrl = statisticsBody.dataset.sourceUrl;
  
  // Sort by enabled status (enabled first)
  const sorted = [...state.statistics].sort((a, b) => 
    Number(!a.enabled) - Number(!b.enabled)
  );
  
  // Render each statistic
  sorted.forEach(statistic => {
    const row = cloneTemplate('statistic-row-template');
    row.dataset.statisticName = statistic.name;
    
    const checkbox = row.querySelector('[data-role="enabled"]');
    const link = row.querySelector('[data-role="link"]');
    const valueElement = row.querySelector('[data-role="value"]');
    
    if (checkbox) {
      checkbox.checked = statistic.enabled;
      checkbox.addEventListener('change', (event) => {
        statistic.enabled = event.target.checked;
        renderStatistics(); // Re-render to reflect change
      });
    }
    
    if (link) {
      link.textContent = statistic.name;
      if (baseUrl) {
        link.href = `${baseUrl}/${encodeURIComponent(statistic.name)}.php`;
      } else {
        // No docs base configured: there is no plugin source to link to,
        // so show the statistic name as plain text instead of a dead link.
        const name = document.createElement('span');
        name.textContent = statistic.name;
        link.replaceWith(name);
      }
    }
    
    if (valueElement) {
      valueElement.textContent = statistic.value ?? '';
      valueElement.hidden = !statistic.enabled;
    }
    
    statisticsBody.appendChild(row);
  });
}