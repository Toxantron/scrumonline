/**
 * Initialize the create session form functionality
 */
export function initCreateSession() {
  const form = document.getElementById('create-session-form');
  if (!form) return;

  // Get form elements
  const nameInput = document.getElementById('create-name');
  const cardSetMenu = document.getElementById('create-card-set-menu');
  const cardSetLabel = document.getElementById('create-card-set-label');
  const privateCheckbox = document.getElementById('create-private');
  const passwordInput = document.getElementById('create-password');
  const nameGroup = document.getElementById('create-name-group');
  const passwordGroup = document.getElementById('create-password-group');
  const nameError = document.getElementById('create-name-error');
  const passwordError = document.getElementById('create-password-error');
  const customCheckbox = document.getElementById('create-custom');
  const cardSetDropdown = document.getElementById('create-card-set-dropdown');
  const customGroup = document.getElementById('create-custom-group');
  const customInput = document.getElementById('create-custom-deck');
  const customError = document.getElementById('create-custom-error');
  const submitButton = document.getElementById('create-submit');
  const errorDiv = document.getElementById('create-error');

  // State
  let selectedIndex = 0;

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
    setError(nameGroup, nameError, '');
    setError(passwordGroup, passwordError, '');
    setError(customGroup, customError, '');
    errorDiv.hidden = true;
    errorDiv.textContent = '';
  }

  function showPasswordGroup() {
    passwordGroup.hidden = false;
  }

  function hidePasswordGroup() {
    passwordGroup.hidden = true;
  }

  function showCustomGroup() {
    cardSetDropdown.hidden = true;
    customGroup.hidden = false;
  }

  function hideCustomGroup() {
    cardSetDropdown.hidden = false;
    customGroup.hidden = true;
  }

  function setSubmitDisabled(disabled) {
    submitButton.disabled = disabled;
  }

  // Initialize card set dropdown
  if (cardSetMenu) {
    const menuItems = cardSetMenu.querySelectorAll('li');
    
    // Set initial selected index to first item
    if (menuItems.length > 0) {
      selectedIndex = 0;
      menuItems[0].classList.add('active');
    }
    
    // Add event listeners for menu items
    menuItems.forEach((item, index) => {
      const link = item.querySelector('a.selectable');
      if (link) {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          
          // Remove active class from all items
          menuItems.forEach(i => i.classList.remove('active'));
          
          // Add active class to clicked item
          item.classList.add('active');
          
          // Update selected index
          selectedIndex = parseInt(link.dataset.cardSet, 10);
          
          // Update label
          const cardSetText = link.textContent;
          if (cardSetText) {
            cardSetLabel.textContent = cardSetText;
          }
          
          // Close dropdown
          const dropdown = cardSetMenu.parentElement;
          dropdown.classList.remove('open');
        });
      }
    });
  }

  // Private checkbox toggle
  if (privateCheckbox && passwordGroup) {
    privateCheckbox.addEventListener('change', () => {
      if (privateCheckbox.checked) {
        showPasswordGroup();
      } else {
        hidePasswordGroup();
      }
    });
  }

  // Custom cards checkbox swaps the card set dropdown for the deck input
  if (customCheckbox && cardSetDropdown && cardSetMenu) {
    customCheckbox.addEventListener('change', () => {
      clearErrors();

      if (customCheckbox.checked) {
        selectedIndex = -1;
        showCustomGroup();
      } else {
        const activeLink = cardSetMenu.querySelector('li.active a.selectable');
        selectedIndex = activeLink ? parseInt(activeLink.dataset.cardSet, 10) : 0;
        hideCustomGroup();
      }
    });
  }

  // Input event handlers
  nameInput.addEventListener('input', () => {
    clearErrors();
  });

  passwordInput.addEventListener('input', () => {
    clearErrors();
  });

  customInput.addEventListener('input', () => {
    clearErrors();
  });

  // Form submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    clearErrors();
    
    const name = (nameInput.value || '').trim();
    const isPrivate = privateCheckbox.checked;
    const password = (passwordInput.value || '').trim();
    
    // Validate inputs
    let valid = true;
    
    if (!name) {
      setError(nameGroup, nameError, 'Please enter a session name');
      valid = false;
    }
    
    if (isPrivate && !password) {
      setError(passwordGroup, passwordError, 'Please enter a password');
      valid = false;
    }
    
    // Validate the custom deck when the custom card set is selected
    let customDeck = null;
    if (selectedIndex === -1) {
      const values = (customInput.value || '').split(',')
        .map(value => value.trim())
        .filter(value => value !== '');
      if (values.length < 2) {
        setError(customGroup, customError, 'Enter at least two cards');
        valid = false;
      } else if (values.length > 20) {
        setError(customGroup, customError, 'Enter at most 20 cards');
        valid = false;
      } else if (values.some(value => value.length > 8)) {
        setError(customGroup, customError, 'Cards are limited to 8 characters');
        valid = false;
      } else {
        customDeck = values.join(',');
      }
    }
    
    if (!valid) return;
    
    // Disable submit button during request
    setSubmitDisabled(true);
    
    try {
      const body = {
        name,
        cardSet: selectedIndex,
        isPrivate,
        password: isPrivate ? password : undefined
      };
      
      if (selectedIndex === -1) {
        body.customDeck = customDeck;
      }
      
      const response = await fetch('/api/session/create', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        errorDiv.textContent = data.error || 'An error occurred';
        errorDiv.hidden = false;
        return;
      }
      
      const result = await response.json();
      
      // Navigate to session page
      window.location.href = `/session/${result.value}`;
    } catch (error) {
      errorDiv.textContent = 'An error occurred';
      errorDiv.hidden = false;
    } finally {
      setSubmitDisabled(false);
    }
  });
}