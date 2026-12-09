import { get, post, deleteRequest } from '../lib/api.js';
import { $, $$, setText, setHidden, toggleClass, cloneTemplate, decodeEntities, safeUrl } from '../lib/dom.js';
import { createPoller } from '../lib/polling.js';
import { setSafeHtml } from '../lib/markdown.js';

/**
 * Member voting page handler
 */
export function initMemberPage() {
  // Read session and member IDs from data attributes
  const sessionId = document.body.dataset.sessionId;
  const memberId = document.body.dataset.memberId;
  
  // Check if required elements are present
  const cardsContainer = $('#member-cards');
  const errorElement = $('#member-error');
  
  if (!sessionId || !memberId || !cardsContainer || !errorElement) {
    return;
  }
  
  // State variables
  let cards = [];
  let currentCard = null;
  let votable = false;
  let leaving = false;
  let voting = false;
  let timestamp = 0;
  let topic = '';
  let description = '';
  let topicUrl = '';
  let poller = null;
  
  /**
   * Show an error message
   * @param {string} message - Error message to display
   */
  function showError(message) {
    setText(errorElement, message);
    setHidden(errorElement, false);
  }
  
  /**
   * Hide the error message
   */
  function clearError() {
    setHidden(errorElement, true);
  }
  
  /**
   * Load card set for the session
   */
  async function loadCards() {
    try {
      const response = await get(`/api/session/cardset/${sessionId}`);
      
      if (!Array.isArray(response)) {
        throw new Error('Invalid card set response');
      }
      
      // The API returns the plain card labels of the session card set
      cards = response.map(label => ({ value: label, label }));
      
      // Clear existing cards
      cardsContainer.innerHTML = '';
      
      // Render each card
      cards.forEach(card => {
        const cardElement = cloneTemplate('member-card-template');
        const cardValueElement = cardElement.querySelector('[data-role="value"]');
        const cardContainer = cardElement.querySelector('[data-role="card"]');
        
        if (cardValueElement && cardContainer) {
          // Set card label with decoded entities
          setText(cardValueElement, decodeEntities(card.label));
          
          // Store raw value in data attribute
          cardContainer.dataset.value = card.value;
          
          // Add click handler
          cardContainer.addEventListener('click', () => handleCardClick(card));
          
          cardsContainer.appendChild(cardElement);
        }
      });
      
      // Start polling only after at least one card is rendered
      if (cards.length > 0) {
        startPolling();
      }
    } catch (error) {
      showError(`Failed to load cards: ${error.message}`);
    }
  }
  
  /**
   * Handle card click events
   * @param {Object} card - The card that was clicked
   */
  async function handleCardClick(card) {
    // Ignore clicks while voting or leaving
    if (voting || leaving) {
      return;
    }
    
    // Check if this is the currently confirmed card
    if (currentCard && currentCard.value === card.value) {
      // Remove vote
      await removeVote();
    } else {
      // Place vote
      await placeVote(card);
    }
  }
  
  /**
   * Place a vote for a card
   * @param {Object} card - The card to vote for
   */
  async function placeVote(card) {
    if (voting) return;
    
    voting = true;
    
    // Clear any previous error
    clearError();
    
    // Get the card element to visually indicate voting
    const cardElements = $$('.card[data-value="' + card.value + '"]');
    
    try {
      if (cardElements.length > 0) {
        const cardElement = cardElements[0];
        // Mark as active
        toggleClass(cardElement, 'active', true);
        // Remove confirmed class if present
        toggleClass(cardElement, 'confirmed', false);
      }
      
      // Make the API request
      await post(`/api/poll/vote/${sessionId}/${memberId}`, { vote: card.value });
      
      // If successful, mark as confirmed
      currentCard = card;
      
      // A new vote replaces the previous one, so clear the selection on
      // every card before confirming this one
      $$('.card').forEach(cardElement => {
        toggleClass(cardElement, 'active', false);
        toggleClass(cardElement, 'confirmed', false);
      });
      if (cardElements.length > 0) {
        toggleClass(cardElements[0], 'confirmed', true);
      }
    } catch (error) {
      // On failure, restore UI state
      if (cardElements.length > 0) {
        const cardElement = cardElements[0];
        toggleClass(cardElement, 'active', false);
      }
      
      // Show error
      showError(`Failed to place vote: ${error.message}`);
    } finally {
      voting = false;
    }
  }
  
  /**
   * Remove current vote
   */
  async function removeVote() {
    if (voting || !currentCard) return;
    
    voting = true;
    
    // Clear any previous error
    clearError();
    
    // Get the current card element
    const cardElements = $$('.card[data-value="' + currentCard.value + '"]');
    
    try {
      if (cardElements.length > 0) {
        const cardElement = cardElements[0];
        // Mark as active during removal
        toggleClass(cardElement, 'active', true);
      }
      
      // Make the API request
      await deleteRequest(`/api/poll/vote/${sessionId}/${memberId}`);
      
      // Clear current card
      currentCard = null;
      
      // Update UI for successful removal
      if (cardElements.length > 0) {
        const cardElement = cardElements[0];
        toggleClass(cardElement, 'active', false);
        toggleClass(cardElement, 'confirmed', false);
      }
    } catch (error) {
      // On failure, restore UI state
      if (cardElements.length > 0) {
        const cardElement = cardElements[0];
        toggleClass(cardElement, 'active', false);
      }
      
      // Show error
      showError(`Failed to remove vote: ${error.message}`);
    } finally {
      voting = false;
    }
  }
  
  /**
   * Check membership status
   */
  async function checkMembership() {
    try {
      const result = await get(`/api/session/membercheck/${sessionId}/${memberId}`);
      
      if (result.success === false) {
        // Member is not in session, redirect to join page
        window.location.href = `/join/${sessionId}`;
        return false;
      } else if (result.success === null) {
        // Request error
        showError('Failed to check membership status');
        return false;
      }
      
      return true;
    } catch (error) {
      showError(`Membership check failed: ${error.message}`);
      return false;
    }
  }
  
  /**
   * Handle membership change during polling
   */
  async function handleMembershipChange() {
    try {
      const result = await get(`/api/session/membercheck/${sessionId}/${memberId}`);
      
      if (result.success === false && !leaving) {
        // Member removed from session, redirect to removal page
        window.location.href = '/removal';
        return false;
      }
      
      return true;
    } catch (error) {
      console.warn('Membership check failed during polling:', error.message);
      return true;
    }
  }
  
  /**
   * Start polling for topic updates
   */
  function startPolling() {
    // Create a poller for topic updates
    poller = createPoller({
      interval: 500,
      request: async () => {
        // Check membership first
        const isMember = await handleMembershipChange();
        if (!isMember) {
          return;
        }
        
        const response = await get(`/api/poll/topic/${sessionId}?last=${timestamp}`);
        return response;
      },
      onResult: (result) => {
        // Handle the topic update
        if (result && result.unchanged !== true) {
          // Update timestamp with the server-provided value (seconds since epoch)
          timestamp = result.timestamp;
          
          // Check if topic has changed or poll is reopening
          if (result.votable && !votable) {
            // Poll is reopening, reset cards
            resetCards();
          }
          
          // Update topic information
          topic = result.topic || '';
          description = result.description || '';
          topicUrl = result.url || '';
          
          // Update UI
          const topicElement = $('#member-topic');
          const descriptionElement = $('#member-description');
          const topicLinkElement = $('#member-topic-link');
          
          if (topicElement) {
            setText(topicElement, topic || 'No topic');
          }
          
          if (descriptionElement) {
            setSafeHtml(descriptionElement, description);
          }
          
          if (topicLinkElement) {
            topicLinkElement.href = safeUrl(topicUrl, '#');
          }
          
          // Store votable state
          votable = result.votable;
          
          // Also handle confirmed votes if they changed
          if (result.confirmedVotes !== undefined) {
            // In a real implementation, this would update confirmed votes
            // This is just a placeholder for the logic that would be needed
          }
        }
      },
      onError: (error) => {
        console.warn('Polling error:', error.message);
      }
    });
    
    poller.start();
  }
  
  /**
   * Reset cards when topic changes
   */
  function resetCards() {
    // Clear current card
    currentCard = null;
    
    // Reset all card states
    const cardElements = $$('.card');
    cardElements.forEach(cardElement => {
      toggleClass(cardElement, 'active', false);
      toggleClass(cardElement, 'confirmed', false);
    });
  }
  
  /**
   * Initialize the page
   */
  async function init() {
    // Check membership first
    const isValidMember = await checkMembership();
    if (!isValidMember) {
      return;
    }
    
    // Load cards
    await loadCards();
    
    // Set up leave button
    const leaveButton = $('#member-leave');
    if (leaveButton) {
      leaveButton.addEventListener('click', async () => {
        if (leaving) return;
        
        leaving = true;
        clearError();
        
        try {
          await deleteRequest(`/api/session/member/${sessionId}/${memberId}`);
          window.location.href = '/';
        } catch (error) {
          leaving = false;
          showError(`Failed to leave session: ${error.message}`);
        }
      });
    }
  }
  
  // Initialize the page
  init();
}

// Bootstrap the page module when it is loaded
initMemberPage();