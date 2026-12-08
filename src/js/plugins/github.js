/**
 * GitHub plugin for ScrumOnline
 */
import { registerSource } from './registry.js';
import { $(getConverter) from './lib/dom.js';
import { renderMarkdown, setSafeHtml } from './lib/markdown.js';
import { formatDate } from './lib/format.js';

/**
 * Initialize GitHub source
 * @param {Object} params - Initialization parameters
 * @param {Element} params.root - The root element
 * @param {Object} params.master - The master facade
 */
registerSource('github', ({ root, master }) => {
  // Cache elements
  const config = root.querySelector('#github-config');
  const loaded = root.querySelector('#github-loaded');
  const form = root.querySelector('#github-form');
  const repoInput = root.querySelector('#github-repo');
  const privateCheckbox = root.querySelector('#github-private');
  const authSection = root.querySelector('#github-auth');
  const userInput = root.querySelector('#github-user');
  const passwordInput = root.querySelector('#github-password');
  const loadButton = root.querySelector('#github-load');
  const errorElement = root.querySelector('#github-error');
  const issuesList = root.querySelector('#github-issues');
  const issueDetail = root.querySelector('#github-issue');
  const avatarElement = root.querySelector('#github-avatar');
  const titleLinkElement = root.querySelector('#github-title-link');
  const titleElement = root.querySelector('#github-title');
  const labelsElement = root.querySelector('#github-labels');
  const creatorElement = root.querySelector('#github-creator');
  const createdElement = root.querySelector('#github-created');
  const bodyElement = root.querySelector('#github-body');
  const startButton = root.querySelector('#github-start');
  const stopButton = root.querySelector('#github-stop');

  // State
  let currentIssues = [];
  let selectedIssue = null;

  // Toggle auth section based on private checkbox
  privateCheckbox.addEventListener('change', () => {
    authSection.hidden = !privateCheckbox.checked;
  });

  // Handle form submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await loadIssues();
  });

  // Handle start button
  startButton.addEventListener('click', () => {
    if (selectedIssue) {
      master.startPoll(selectedIssue.title, selectedIssue.renderedBody, selectedIssue.html_url);
    }
  });

  // Handle stop button
  stopButton.addEventListener('click', () => {
    master.stopPoll();
  });

  /**
   * Load GitHub issues
   */
  async function loadIssues() {
    const repo = repoInput.value.trim();
    if (!repo) {
      showError('Repository is required');
      return;
    }

    let user, password;
    if (privateCheckbox.checked) {
      user = userInput.value.trim();
      password = passwordInput.value.trim();
      if (!user || !password) {
        showError('User and password are required for private repositories');
        return;
      }
    }

    try {
      // Clear previous errors and hide config
      showError('');
      config.hidden = true;
      loaded.hidden = false;

      // Build request options
      const headers = {
        Accept: 'application/vnd.github+json'
      };

      if (privateCheckbox.checked) {
        headers.Authorization = `Basic ${btoa(`${user}:${password}`)}`;
      }

      // Fetch issues
      const response = await fetch(`https://api.github.com/repos/${repo}/issues?state=open&per_page=100`, {
        headers
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const issues = await response.json();
      if (!Array.isArray(issues)) {
        throw new Error('Invalid response format');
      }

      // Process issues
      currentIssues = issues.map(issue => ({
        ...issue,
        renderedBody: renderMarkdown(issue.body || '')
      }));

      // Select first issue if available
      if (currentIssues.length > 0) {
        selectedIssue = currentIssues[0];
        renderIssues();
        renderSelected();
      } else {
        showError('No issues found');
      }
    } catch (error) {
      showError(error.data?.message || error.message);
      config.hidden = false;
      loaded.hidden = true;
    }
  }

  /**
   * Render the list of issues
   */
  function renderIssues() {
    if (!issuesList) return;

    // Clear existing issues
    issuesList.innerHTML = '';

    if (!currentIssues.length) {
      return;
    }

    // Render each issue
    currentIssues.forEach((issue, index) => {
      const issueElement = document.createElement('a');
      issueElement.className = 'selectable list-group-item';
      issueElement.href = '#';
      issueElement.textContent = `#${issue.number}: ${issue.title}`;

      // Add click handler
      issueElement.addEventListener('click', (e) => {
        e.preventDefault();
        selectedIssue = issue;
        renderSelected();
        // Update active class
        document.querySelectorAll('#github-issues .list-group-item').forEach(el => {
          el.classList.remove('active');
        });
        issueElement.classList.add('active');
      });

      issuesList.appendChild(issueElement);
    });

    // Select first issue if none selected
    if (!selectedIssue && currentIssues.length > 0) {
      selectedIssue = currentIssues[0];
      renderSelected();
    }
  }

  /**
   * Render the selected issue details
   */
  function renderSelected() {
    if (!selectedIssue || !issueDetail) return;

    // Show the issue detail panel
    issueDetail.hidden = false;

    // Render avatar
    if (avatarElement && selectedIssue.user?.avatar_url) {
      avatarElement.src = selectedIssue.user.avatar_url;
      if (avatarElement.src.includes('?')) {
        avatarElement.src += '&s=50';
      } else {
        avatarElement.src += '?s=50';
      }
      avatarElement.hidden = false;
    } else if (avatarElement) {
      avatarElement.hidden = true;
    }

    // Render title link
    if (titleLinkElement) {
      titleLinkElement.href = selectedIssue.html_url;
      titleLinkElement.textContent = `#${selectedIssue.number}`;
    }

    // Render title
    if (titleElement) {
      titleElement.textContent = selectedIssue.title;
    }

    // Render labels
    if (labelsElement) {
      labelsElement.innerHTML = '';
      if (selectedIssue.labels && selectedIssue.labels.length > 0) {
        labelsElement.hidden = false;
        selectedIssue.labels.forEach(label => {
          const labelElement = document.createElement('span');
          labelElement.className = 'label label-default';
          labelElement.textContent = label.name;
          labelsElement.appendChild(labelElement);
        });
      } else {
        labelsElement.hidden = true;
      }
    }

    // Render creator
    if (creatorElement) {
      creatorElement.textContent = selectedIssue.user?.login ?? '';
    }

    // Render created date
    if (createdElement) {
      createdElement.textContent = formatDate(selectedIssue.created_at);
    }

    // Render body
    if (bodyElement) {
      setSafeHtml(bodyElement, selectedIssue.renderedBody);
    }
  }

  /**
   * Show error message
   * @param {string} message - Error message to display
   */
  function showError(message) {
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.hidden = !message;
    }
  }

  // Initial check for private repo
  if (privateCheckbox.checked) {
    authSection.hidden = false;
  } else {
    authSection.hidden = true;
  }
});