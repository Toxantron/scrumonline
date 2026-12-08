/**
 * GitLab plugin for ScrumOnline
 */
import { registerSource } from './registry.js';
import { $(getConverter) from './lib/dom.js';
import { renderMarkdown, setSafeHtml } from './lib/markdown.js';
import { formatDate } from './lib/format.js';

/**
 * Initialize GitLab source
 * @param {Object} params - Initialization parameters
 * @param {Element} params.root - The root element
 * @param {Object} params.master - The master facade
 */
registerSource('gitlab', ({ root, master }) => {
  // Cache elements
  const config = root.querySelector('#gitlab-config');
  const loaded = root.querySelector('#gitlab-loaded');
  const form = root.querySelector('#gitlab-form');
  const serverInput = root.querySelector('#gitlab-server');
  const repoInput = root.querySelector('#gitlab-repo');
  const privateCheckbox = root.querySelector('#gitlab-private');
  const authSection = root.querySelector('#gitlab-auth');
  const tokenInput = root.querySelector('#gitlab-token');
  const loadButton = root.querySelector('#gitlab-load');
  const errorElement = root.querySelector('#gitlab-error');
  const issuesList = root.querySelector('#gitlab-issues');
  const issueDetail = root.querySelector('#gitlab-issue');
  const avatarElement = root.querySelector('#gitlab-avatar');
  const titleLinkElement = root.querySelector('#gitlab-title-link');
  const titleElement = root.querySelector('#gitlab-title');
  const labelsElement = root.querySelector('#gitlab-labels');
  const authorElement = root.querySelector('#gitlab-author');
  const createdElement = root.querySelector('#gitlab-created');
  const descriptionElement = root.querySelector('#gitlab-description');
  const startButton = root.querySelector('#gitlab-start');
  const stopButton = root.querySelector('#gitlab-stop');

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
      master.startPoll(selectedIssue.title, selectedIssue.renderedDescription, selectedIssue.web_url);
    }
  });

  // Handle stop button
  stopButton.addEventListener('click', () => {
    master.stopPoll();
  });

  /**
   * Load GitLab issues
   */
  async function loadIssues() {
    const server = serverInput.value.trim();
    const repo = repoInput.value.trim();
    
    if (!server || !repo) {
      showError('Server and repository are required');
      return;
    }

    let token;
    if (privateCheckbox.checked) {
      token = tokenInput.value.trim();
      if (!token) {
        showError('Token is required for private repositories');
        return;
      }
    }

    try {
      // Normalize server URL
      let normalizedServer = server.trim();
      if (normalizedServer.endsWith('/')) {
        normalizedServer = normalizedServer.slice(0, -1);
      }
      if (!normalizedServer.endsWith('/')) {
        normalizedServer += '/';
      }

      // Clear previous errors and hide config
      showError('');
      config.hidden = true;
      loaded.hidden = false;

      // Build request URL
      const url = `${normalizedServer}api/v4/projects/${encodeURIComponent(repo)}/issues?per_page=100`;

      // Build request options
      const headers = {};
      if (privateCheckbox.checked) {
        headers['Private-Token'] = token;
      }

      // Fetch issues
      const response = await fetch(url, {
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
        renderedDescription: renderMarkdown(issue.description || '')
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
      issueElement.textContent = `#${issue.iid}: ${issue.title}`;

      // Add click handler
      issueElement.addEventListener('click', (e) => {
        e.preventDefault();
        selectedIssue = issue;
        renderSelected();
        // Update active class
        document.querySelectorAll('#gitlab-issues .list-group-item').forEach(el => {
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
    if (avatarElement && selectedIssue.author?.avatar_url) {
      avatarElement.src = selectedIssue.author.avatar_url;
      avatarElement.hidden = false;
    } else if (avatarElement) {
      avatarElement.hidden = true;
    }

    // Render title link
    if (titleLinkElement) {
      titleLinkElement.href = selectedIssue.web_url;
      titleLinkElement.textContent = `#${selectedIssue.iid}`;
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
          const name = typeof label === 'string' ? label : label.name;
          const labelElement = document.createElement('span');
          labelElement.className = 'label label-default';
          labelElement.textContent = name;
          labelsElement.appendChild(labelElement);
        });
      } else {
        labelsElement.hidden = true;
      }
    }

    // Render author
    if (authorElement) {
      authorElement.textContent = selectedIssue.author?.name ?? '';
    }

    // Render created date
    if (createdElement) {
      createdElement.textContent = formatDate(selectedIssue.created_at);
    }

    // Render description
    if (descriptionElement) {
      setSafeHtml(descriptionElement, selectedIssue.renderedDescription);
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