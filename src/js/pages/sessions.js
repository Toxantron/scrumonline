import { $(id), $$(selector), setText, setHidden, cloneTemplate } from '../lib/dom.js';
import { debounce } from '../lib/format.js';

/**
 * Initialize the sessions page functionality
 */
export function initSessions() {
  const sessionList = document.getElementById('session-list');
  const sessionListEmpty = document.getElementById('session-list-empty');
  const sessionListError = document.getElementById('session-list-error');
  
  if (!sessionList) return;

  // Helper functions
  function showError(message) {
    sessionListError.textContent = message;
    setHidden(sessionListError, false);
    setHidden(sessionList, true);
    setHidden(sessionListEmpty, true);
  }

  function hideError() {
    setHidden(sessionListError, true);
  }

  function showEmpty() {
    setHidden(sessionListEmpty, false);
    setHidden(sessionList, true);
    hideError();
  }

  function clearList() {
    while (sessionList.firstChild) {
      sessionList.removeChild(sessionList.firstChild);
    }
  }

  function showSessions(sessions) {
    clearList();
    hideError();
    
    if (sessions.length === 0) {
      showEmpty();
      return;
    }
    
    setHidden(sessionListEmpty, true);
    setHidden(sessionList, false);
    
    const template = document.getElementById('session-row-template');
    if (!template) {
      showError('Missing session template');
      return;
    }
    
    sessions.forEach(session => {
      const row = cloneTemplate('session-row-template');
      row.dataset.sessionId = session.id;
      
      // Set session data
      const nameElement = row.querySelector('[data-role="name"]');
      const memberCountElement = row.querySelector('[data-role="member-count"]');
      const lockElement = row.querySelector('[data-role="lock"]');
      
      if (nameElement) setText(nameElement, session.name);
      if (memberCountElement) setText(memberCountElement, session.memberCount);
      if (lockElement && session.isPrivate) {
        lockElement.textContent = '🔒';
      }
      
      // Add event listeners for actions
      const openButton = row.querySelector('[data-action="open"]');
      const joinButton = row.querySelector('[data-action="join"]');
      
      if (openButton) {
        openButton.addEventListener('click', (e) => {
          e.preventDefault();
          if (session.isPrivate) {
            handlePrivateSessionOpen(row, session.id);
          } else {
            window.location.href = `/session/${session.id}`;
          }
        });
      }
      
      if (joinButton) {
        joinButton.addEventListener('click', (e) => {
          e.preventDefault();
          if (session.isPrivate) {
            handlePrivateSessionJoin(row, session.id);
          } else {
            window.location.href = `/join/${session.id}`;
          }
        });
      }
      
      // Add event listeners for password form actions
      const passwordContinueButton = row.querySelector('[data-action="continue"]');
      const passwordCancelButton = row.querySelector('[data-action="cancel"]');
      
      if (passwordContinueButton) {
        passwordContinueButton.addEventListener('click', (e) => {
          e.preventDefault();
          const passwordInput = row.querySelector('[data-role="password"]');
          const passwordGroup = row.querySelector('[data-role="password-group"]');
          const passwordError = row.querySelector('[data-role="password-error"]');
          
          if (passwordInput && passwordGroup && passwordError) {
            const password = passwordInput.value.trim();
            
            // Validate password
            if (!password) {
              passwordGroup.classList.add('has-error');
              passwordError.hidden = false;
              passwordError.setAttribute('aria-invalid', 'true');
              passwordInput.focus();
              return;
            }
            
            // Clear previous errors
            passwordGroup.classList.remove('has-error');
            passwordError.hidden = true;
            passwordError.removeAttribute('aria-invalid');
            
            // Submit password
            submitPassword(row, session.id, password);
          }
        });
      }
      
      if (passwordCancelButton) {
        passwordCancelButton.addEventListener('click', (e) => {
          e.preventDefault();
          clearPasswordForm(row);
        });
      }
      
      sessionList.appendChild(row);
    });
  }

  function handlePrivateSessionOpen(row, sessionId) {
    const passwordForm = row.querySelector('[data-role="password-form"]');
    const passwordInput = row.querySelector('[data-role="password"]');
    
    if (passwordForm) {
      setHidden(passwordForm, false);
      row.dataset.mode = 'open';
      if (passwordInput) {
        passwordInput.focus();
      }
    }
  }

  function handlePrivateSessionJoin(row, sessionId) {
    const passwordForm = row.querySelector('[data-role="password-form"]');
    const passwordInput = row.querySelector('[data-role="password"]');
    
    if (passwordForm) {
      setHidden(passwordForm, false);
      row.dataset.mode = 'join';
      if (passwordInput) {
        passwordInput.focus();
      }
    }
  }

  function clearPasswordForm(row) {
    const passwordForm = row.querySelector('[data-role="password-form"]');
    const passwordInput = row.querySelector('[data-role="password"]');
    const passwordGroup = row.querySelector('[data-role="password-group"]');
    const passwordError = row.querySelector('[data-role="password-error"]');
    
    if (passwordInput) {
      passwordInput.value = '';
    }
    
    if (passwordGroup) {
      passwordGroup.classList.remove('has-error');
    }
    
    if (passwordError) {
      passwordError.hidden = true;
      passwordError.removeAttribute('aria-invalid');
    }
    
    if (passwordForm) {
      setHidden(passwordForm, true);
    }
  }

  async function submitPassword(row, sessionId, password) {
    const passwordGroup = row.querySelector('[data-role="password-group"]');
    const passwordError = row.querySelector('[data-role="password-error"]');
    
    try {
      const response = await fetch(`/api/session/check/${sessionId}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password })
      });
      
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        
        // Mark error on password field
        passwordGroup.classList.add('has-error');
        passwordError.hidden = false;
        passwordError.setAttribute('aria-invalid', 'true');
        row.querySelector('[data-role="password"]').focus();
        
        return;
      }
      
      const data = await response.json();
      
      if (data.success !== true) {
        // Mark error on password field
        passwordGroup.classList.add('has-error');
        passwordError.hidden = false;
        passwordError.setAttribute('aria-invalid', 'true');
        row.querySelector('[data-role="password"]').focus();
        return;
      }
      
      // Navigate based on mode
      const mode = row.dataset.mode;
      if (mode === 'open') {
        window.location.href = `/session/${sessionId}`;
      } else if (mode === 'join') {
        window.location.href = `/join/${sessionId}`;
      }
      
      // Clear form
      clearPasswordForm(row);
      
    } catch (error) {
      // Mark error on password field
      passwordGroup.classList.add('has-error');
      passwordError.hidden = false;
      passwordError.setAttribute('aria-invalid', 'true');
      row.querySelector('[data-role="password"]').focus();
    }
  }

  async function loadSessions() {
    try {
      const response = await fetch('/api/session/active', {
        method: 'GET',
        credentials: 'same-origin'
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (!Array.isArray(data)) {
        throw new Error('Invalid data format');
      }
      
      showSessions(data);
    } catch (error) {
      showError('Failed to load sessions: ' + error.message);
    }
  }

  // Initialize on load
  loadSessions();
}