export function initCookieNotice() {
  try {
    const notice = document.getElementById('cookie-notice');
    const dismissButton = document.getElementById('cookie-notice-dismiss');
    
    if (!notice || !dismissButton) {
      return;
    }
    
    // Check if user has already dismissed the notice
    const dismissed = localStorage.getItem('scrum-cookie-notice') === 'dismissed';
    
    if (!dismissed) {
      notice.classList.remove('hidden');
    }
    
    dismissButton.addEventListener('click', function() {
      try {
        localStorage.setItem('scrum-cookie-notice', 'dismissed');
      } catch (e) {
        // If storage fails, still hide the notice
      }
      notice.classList.add('hidden');
    });
  } catch (error) {
    // If there's an error, ensure the notice is hidden
    const notice = document.getElementById('cookie-notice');
    if (notice) {
      notice.classList.add('hidden');
    }
  }
}