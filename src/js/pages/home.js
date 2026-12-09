import { initCreateSession } from '../components/create-session.js';
import { initJoinForm } from '../components/join-session.js';

/**
 * Initialize the home page functionality
 */
export function initHome() {
  initCreateSession();
  initJoinForm();
}

// Bootstrap the page module when it is loaded
initHome();