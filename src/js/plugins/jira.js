import { registerSource } from './registry.js';
import { postForm } from '../lib/api.js';
import { setText, setHidden, safeUrl } from '../lib/dom.js';
import { renderJiraMarkup, setSafeHtml } from '../lib/markdown.js';
import { formatDate } from '../lib/format.js';

/**
 * Initialize the JIRA source panel
 * @param {Object} params - Initialization parameters
 * @param {Element} params.root - The root element of the panel
 * @param {Object} params.master - The master facade
 */
registerSource('jira', ({ root, master }) => {
  // Cache elements
  const configPanel = root.querySelector('#jira-config');
  const loadedPanel = root.querySelector('#jira-loaded');
  const errorElement = root.querySelector('#jira-error');
  const form = root.querySelector('#jira-form');
  const reloadButton = root.querySelector('#jira-reload');
  const startButton = root.querySelector('#jira-start');
  const stopButton = root.querySelector('#jira-stop');
  const issuesList = root.querySelector('#jira-issues');
  const issueDetail = root.querySelector('#jira-issue');
  const avatarElement = root.querySelector('#jira-avatar');
  const keyLink = root.querySelector('#jira-key-link');
  const keyElement = root.querySelector('#jira-key');
  const summaryElement = root.querySelector('#jira-summary');
  const creatorElement = root.querySelector('#jira-creator');
  const createdElement = root.querySelector('#jira-created');
  const descriptionElement = root.querySelector('#jira-description');

  // State
  let state = {
    issues: [],
    selected: null,
    baseUrl: ''
  };

  // Show error message
  function showError(message) {
    setText(errorElement, message);
    setHidden(errorElement, false);
  }

  // Hide error message
  function hideError() {
    setHidden(errorElement, true);
  }

  // Load issues from JIRA
  async function loadIssues() {
    // Clear previous errors
    hideError();
    
    // Read form values. The base url and project inputs are only rendered
    // when the server configuration does not ship them (disable_jira_fields
    // means the config provides base url, project and a full JQL).
    const baseUrlInput = root.querySelector('#jira-base-url');
    const projectInput = root.querySelector('#jira-project');
    const baseUrl = (baseUrlInput?.value || '').trim();
    const project = (projectInput?.value || '').trim();
    const username = root.querySelector('#jira-username')?.value || '';
    const password = root.querySelector('#jira-password')?.value || '';
    const jql = root.querySelector('#jira-jql')?.value || '';
    
    // Validate required fields that this instance is responsible for
    if (baseUrlInput && !baseUrl) {
      showError('JIRA base URL is required');
      return;
    }
    if (projectInput && !project) {
      showError('Project is required');
      return;
    }
    
    try {
      // Make API call; omit the connection fields the server provides so
      // empty form values cannot override the server configuration
      const payload = { username, password, jql };
      if (baseUrlInput) {
        payload.base_url = baseUrl;
        payload.project = project;
      }
      const response = await postForm('/api/jira/getIssues', payload);
      
      // Check for errors in response
      if (response.error) {
        throw new Error(response.error);
      }
      
      // Validate issues array
      if (!Array.isArray(response.issues)) {
        throw new Error('Invalid response: issues array expected');
      }
      
      // Process issues
      state.issues = response.issues.map(issue => ({
        ...issue,
        renderedDescription: renderJiraMarkup(issue.fields?.description || '')
      }));
      
      // Select first issue or null
      state.selected = state.issues.length > 0 ? state.issues[0] : null;
      
      // Normalize base URL (strip trailing slashes); the server echoes the
      // URL it actually used, which wins over the form value
      state.baseUrl = (response.base_url || baseUrl).replace(/\/+$/, '');
      
      // Hide config, show loaded
      setHidden(configPanel, true);
      setHidden(loadedPanel, false);
      
      // Render issues list and selected issue
      renderIssues();
      renderSelected();
      
    } catch (error) {
      // Show error and keep config visible
      showError(error.message || 'Failed to load issues');
    }
  }

  // Render the list of issues
  function renderIssues() {
    if (!issuesList) return;
    
    // Clear existing issues
    issuesList.innerHTML = '';
    
    // Add each issue to the list
    state.issues.forEach(issue => {
      const issueElement = document.createElement('a');
      issueElement.className = 'selectable list-group-item';
      issueElement.href = '#';
      issueElement.textContent = `${issue.key}: ${issue.fields?.summary}`;
      
      // Add click handler
      issueElement.addEventListener('click', (e) => {
        e.preventDefault();
        state.selected = issue;
        renderIssues();
        renderSelected();
      });
      
      issuesList.appendChild(issueElement);
    });
  }

  // Render the selected issue details
  function renderSelected() {
    if (!issueDetail || !keyElement || !summaryElement || !creatorElement || !createdElement || !descriptionElement) {
      return;
    }
    
    if (state.selected) {
      // Show issue detail
      setHidden(issueDetail, false);
      
      // Set key and link
      setText(keyElement, state.selected.key);
      keyLink.href = `${state.baseUrl}/browse/${encodeURIComponent(state.selected.key)}`;
      keyLink.target = '_blank';
      keyLink.rel = 'noopener noreferrer';
      
      // Set summary
      setText(summaryElement, state.selected.fields?.summary);
      
      // Set creator
      const creator = state.selected.fields?.creator;
      if (creator) {
        setText(creatorElement, creator.displayName);
      } else {
        setText(creatorElement, 'Unknown');
      }
      
      // Set created date
      setText(createdElement, formatDate(state.selected.fields?.created));
      
      // Set description
      setSafeHtml(descriptionElement, state.selected.renderedDescription);
      
      // Set avatar
      const avatarUrl = creator?.avatarUrls?.['48x48'] ?? '';
      if (avatarUrl) {
        avatarElement.src = avatarUrl;
        setHidden(avatarElement, false);
      } else {
        setHidden(avatarElement, true);
        avatarElement.removeAttribute('src');
      }
      
      // Update active class on list items
      const items = issuesList.querySelectorAll('.selectable');
      items.forEach((item, index) => {
        item.classList.toggle('active', state.selected === state.issues[index]);
      });
    } else {
      // Hide issue detail
      setHidden(issueDetail, true);
    }
  }

  // Wire up event handlers
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      loadIssues();
    });
  }
  
  if (reloadButton) {
    reloadButton.addEventListener('click', () => {
      // Hide loaded panel, show config
      setHidden(loadedPanel, true);
      setHidden(configPanel, false);
      hideError();
    });
  }
  
  if (startButton) {
    startButton.addEventListener('click', () => {
      if (state.selected) {
        const issue = state.selected;
        const topic = `${issue.key} ${issue.fields?.summary}`;
        const description = issue.renderedDescription;
        const url = `${state.baseUrl}/browse/${encodeURIComponent(issue.key)}`;
        master.startPoll(topic, description, url);
      }
    });
  }
  
  if (stopButton) {
    stopButton.addEventListener('click', () => {
      master.stopPoll();
    });
  }
});