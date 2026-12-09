import { debounce } from '../lib/format.js';

/**
 * Initialize the join form functionality
 */
export function initJoinForm() {
  const form = document.getElementById('join-form');
  if (!form) return;

  // Get form elements
  const idInput = document.getElementById('join-id');
  const nameInput = document.getElementById('join-name');
  const passwordInput = document.getElementById('join-password');
  const idGroup = document.getElementById('join-id-group');
  const nameGroup = document.getElementById('join-name-group');
  const passwordGroup = document.getElementById('join-password-group');
  const idError = document.getElementById('join-id-error');
  const nameError = document.getElementById('join-name-error');
  const passwordError = document.getElementById('join-password-error');
  const submitButton = document.getElementById('join-submit');
  const errorDiv = document.getElementById('join-error');

  // State variables
  let passwordRequired = false;
  let debounceTimer = null;

  // Helper functions
  function setError(group, errorElement, message) {
    if (message) {
      group.classList.add('has-error');
      errorElement.hidden = false;
      errorElement.setAttribute('aria-invalid', 'true');
    } else {
      group.classList.remove('has-error');
      errorElement.hidden = true;
      errorElement.removeAttribute('aria-invalid');
    }
  }

  function clearErrors() {
    setError(idGroup, idError, '');
    setError(nameGroup, nameError, '');
    setError(passwordGroup, passwordError, '');
    errorDiv.hidden = true;
    errorDiv.textContent = '';
  }

  function showPasswordGroup() {
    passwordGroup.hidden = false;
  }

  function hidePasswordGroup() {
    passwordGroup.hidden = true;
  }

  function setSubmitDisabled(disabled) {
    submitButton.disabled = disabled;
  }

  // Get invite token from URL
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');

  // Check password for session ID
  async function checkPassword() {
    clearErrors();
    
    // If we have a token, we don't need password checking
    if (token) {
      hidePasswordGroup();
      return;
    }

    const id = (idInput.value || '').trim();
    
    // Skip if empty or non-numeric
    if (!id || !/^\d+$/.test(id)) {
      if (id) {
        setError(idGroup, idError, 'Invalid session ID');
      }
      return;
    }

    try {
      setSubmitDisabled(true);
      const response = await fetch(`/api/session/requiresPassword/${id}`, {
        method: 'GET',
        credentials: 'same-origin'
      });
      
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (response.status === 400) {
          setError(idGroup, idError, 'Invalid session ID');
        } else {
          setError(idGroup, idError, data.error || 'Error checking session');
        }
        return;
      }
      
      const data = await response.json();
      
      if (data.success) {
        passwordRequired = true;
        showPasswordGroup();
      } else {
        passwordRequired = false;
        hidePasswordGroup();
      }
    } catch (error) {
      setError(idGroup, idError, 'Error checking session');
    } finally {
      setSubmitDisabled(false);
    }
  }

  // Debounced check password function
  const debouncedCheckPassword = debounce(checkPassword, 400);

  // Input event handlers
  idInput.addEventListener('input', () => {
    clearErrors();
    if (idInput.value.trim()) {
      debouncedCheckPassword();
    } else {
      hidePasswordGroup();
    }
  });

  nameInput.addEventListener('input', () => {
    clearErrors();
  });

  passwordInput.addEventListener('input', () => {
    clearErrors();
  });

  // Form submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    clearErrors();
    
    const id = (idInput.value || '').trim();
    const name = (nameInput.value || '').trim();
    let password = (passwordInput.value || '').trim();
    
    // Validate inputs
    let valid = true;
    
    if (!id || !/^\d+$/.test(id)) {
      setError(idGroup, idError, 'Please enter a valid session ID');
      valid = false;
    }
    
    if (!name) {
      setError(nameGroup, nameError, 'Please enter your name');
      valid = false;
    }
    
    if (passwordRequired && !password) {
      setError(passwordGroup, passwordError, 'Please enter the password');
      valid = false;
    }
    
    if (!valid) return;
    
    // Disable submit button during request
    setSubmitDisabled(true);
    
    try {
      const body = { name, password };
      const url = token 
        ? `/api/session/member/${id}?token=${encodeURIComponent(token)}`
        : `/api/session/member/${id}`;
      
      const response = await fetch(url, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        
        if (response.status === 403) {
          // Password required
          showPasswordGroup();
          setError(idGroup, idError, 'Password required');
        } else if (response.status === 400) {
          // Invalid session ID
          setError(idGroup, idError, data.error || 'Invalid session ID');
        } else {
          // Other error
          errorDiv.textContent = data.error || 'An error occurred';
          errorDiv.hidden = false;
        }
        return;
      }
      
      const result = await response.json();
      
      // Navigate to member page
      window.location.href = `/member/${result.sessionId}/${result.memberId}`;
    } catch (error) {
      errorDiv.textContent = 'An error occurred';
      errorDiv.hidden = false;
    } finally {
      setSubmitDisabled(false);
    }
  });

  // Check password on load if ID is present and no token
  if (idInput.value && !token) {
    setTimeout(() => {
      debouncedCheckPassword();
    }, 100);
  }
}