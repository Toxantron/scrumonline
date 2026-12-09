import { initCookieNotice } from './components/cookie-notice.js';

function initNavbar() {
  const navbarToggle = document.getElementById('navbar-toggle');
  const navbar = document.getElementById('navbar');
  
  if (!navbarToggle || !navbar) {
    return;
  }
  
  navbarToggle.addEventListener('click', function(e) {
    e.preventDefault();
    
    const isExpanded = navbar.classList.contains('in');
    navbar.classList.toggle('in', !isExpanded);
    navbarToggle.classList.toggle('collapsed', !isExpanded);
    navbarToggle.setAttribute('aria-expanded', !isExpanded ? 'true' : 'false');
  });
}

function initDropdowns() {
  document.addEventListener('click', function(e) {
    // Handle dropdown toggle. The click can land on the button itself or on
    // its inner label and caret span, so resolve the toggle from the target.
    const toggle = e.target.closest('[data-action="toggle-dropdown"]');
    if (toggle) {
      e.preventDefault();
      const dropdown = toggle.closest('.dropdown');
      if (dropdown) {
        const isOpen = dropdown.classList.contains('open');
        dropdown.classList.toggle('open', !isOpen);
        toggle.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
      }
    }
  });
  
  // Close dropdowns on outside click or Escape key
  document.addEventListener('click', function(e) {
    if (e.target.closest('.dropdown')) {
      return; // Clicked inside a dropdown, don't close it
    }
    
    const openDropdowns = document.querySelectorAll('.dropdown.open');
    openDropdowns.forEach(dropdown => {
      dropdown.classList.remove('open');
      const toggle = dropdown.querySelector('[data-action="toggle-dropdown"]');
      if (toggle) {
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  });
  
  // Close on Escape key
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      const openDropdowns = document.querySelectorAll('.dropdown.open');
      openDropdowns.forEach(dropdown => {
        dropdown.classList.remove('open');
        const toggle = dropdown.querySelector('[data-action="toggle-dropdown"]');
        if (toggle) {
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    }
  });
}

// Initialize all components
initNavbar();
initDropdowns();
initCookieNotice();