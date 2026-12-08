# Migration Task 20 — Master page part 1: bootstrap and controls

**Depends on:** Task 03, Task 09, Task 13, Task 18
**Create:** `src/js/pages/master.js`
**Read first:** `src/views/master.php`, `src/js/main.js`
(`MasterController`), `src/js/lib/api.js`, `src/js/lib/dom.js`,
`src/js/lib/cookies.js`, `src/js/plugins/registry.js`

## Goal

Load the master page, guard private sessions, build the invite link and QR code,
switch source tabs, start/stop the default poll, mark the team complete, and
wipe the session. Polling and vote cards come in Task 21.

## Reference implementation

Create `src/js/pages/master.js` with this structure:

```js
import { api } from '../lib/api.js';
import { getCookie } from '../lib/cookies.js';
import { setHidden, setText } from '../lib/dom.js';
import { initSources } from '../plugins/registry.js';

const sessionId = document.body.dataset.sessionId || '';
const errorBox = document.getElementById('master-error');

const state = {
  currentSourceId:
    document.querySelector('#source-tabs li.active[data-source-id]')
      ?.dataset.sourceId ?? 'default',
};

function showError(message) {
  if (!errorBox) return;
  errorBox.textContent = message || '';
  errorBox.hidden = !message;
}

function clearError() {
  showError('');
}

async function guardPrivateSession() {
  try {
    const data = await api.get(`/api/session/requiresPassword/${sessionId}`);
    if (data && data.success) {
      window.location.replace('/404.html');
      return false;
    }
    return true;
  } catch (error) {
    if (error.status === 400 || error.status === 403) {
      window.location.replace('/404.html');
      return false;
    }
    showError(error.message || 'Could not check the session.');
    return false;
  }
}

function setJoinInvite() {
  const invite = document.getElementById('invite');
  if (!invite) return;

  const token = getCookie(`session-token-${sessionId}`);
  const fragment = `${sessionId}${
    token ? `?token=${encodeURIComponent(token)}` : ''
  }`;
  const joinUrl = (invite.dataset.joinBase || '') + fragment;

  const link = document.getElementById('join-link');
  if (link) {
    link.href = joinUrl;
    link.textContent = joinUrl;
  }

  const qr = document.getElementById('join-qr');
  if (qr) {
    qr.src =
      'https://chart.googleapis.com/chart?chs=300x300&cht=qr&chl=' +
      encodeURIComponent(joinUrl) +
      '&choe=UTF-8';
    qr.hidden = false;
  }
}

function selectSource(id) {
  state.currentSourceId = id;
  document.querySelectorAll('#source-tabs li[data-source-id]').forEach((item) => {
    item.classList.toggle('active', item.dataset.sourceId === id);
  });
  document.querySelectorAll('.source-panel[data-source-id]').forEach((panel) => {
    panel.hidden = panel.dataset.sourceId !== id;
  });
}

function initSourceTabs() {
  const tabs = document.getElementById('source-tabs');
  if (!tabs) return;

  tabs.addEventListener('click', (event) => {
    const link = event.target.closest('[data-action="select-source"]');
    if (!link) return;
    event.preventDefault();
    const item = link.closest('li[data-source-id]');
    if (item) selectSource(item.dataset.sourceId);
  });
}

async function startPoll(topic, description = '', url = '') {
  const value = String(topic ?? '').trim();
  if (!value) {
    showError('Please enter a topic.');
    return;
  }

  try {
    await api.post(`/api/poll/topic/${sessionId}`, {
      topic: value,
      description: description || '',
      url: url || '',
    });
    clearError();
  } catch (error) {
    showError(error.message || 'Could not start the poll.');
  }
}

async function stopPoll() {
  try {
    await api.post(`/api/poll/close/${sessionId}`);
    clearError();
  } catch (error) {
    showError(error.message || 'Could not stop the poll.');
  }
}

function setTeamComplete(value) {
  setHidden(document.getElementById('live-poll'), !value);
  setHidden(document.getElementById('team-panel'), value);
  setHidden(document.getElementById('statistics-panel'), !value);
}

function initDefaultSource() {
  const form = document.getElementById('default-form');
  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const topic =
        document.getElementById('default-topic')?.value.trim() ?? '';
      const description =
        document.getElementById('default-description')?.value ?? '';
      if (!topic) {
        showError('Please enter a topic.');
        return;
      }
      startPoll(topic, description, '');
    });
  }

  document
    .getElementById('default-stop')
    ?.addEventListener('click', stopPoll);
}

function initChromeControls() {
  document
    .getElementById('team-complete')
    ?.addEventListener('click', () => setTeamComplete(true));

  document
    .getElementById('wipe-session')
    ?.addEventListener('click', async () => {
      const confirmed = window.confirm(
        'Do you want to delete the session and wipe all associated data?'
      );
      if (!confirmed) return;

      try {
        await api.delete(`/api/session/wipe/${sessionId}`);
        window.location.href = '/404.html';
      } catch (error) {
        showError(error.message || 'Could not wipe the session.');
      }
    });
}

const master = {
  sessionId,
  startPoll,
  stopPoll,
  showError,
};

async function initMaster() {
  const allowed = await guardPrivateSession();
  if (!allowed) return;

  setJoinInvite();
  initSourceTabs();
  initDefaultSource();
  initChromeControls();
  initSources(master);
  // Task 21 starts the poll loop here.
}

if (sessionId) {
  initMaster();
}
```

Notes:

- Do not start polling yet.
- Do not define vote, team, stopwatch, or statistics functions yet.
- `state` is the single state object. Task 21 extends it; do not declare a
  second one.
- The `master` facade is the object passed to plugins. It must expose exactly
  `sessionId`, `startPoll`, `stopPoll`, and `showError`.

## Acceptance

- The master page loads for public sessions.
- A private session without a token redirects to `/404.html`.
- The invite link and QR URL contain the session id and token when present.
- Source tabs switch panels without removing them.
- Default source start/stop call the API.
- "Team complete" hides the team list and shows the poll and statistics panels.
- Wipe confirms, deletes, and redirects to `/404.html`.
- Plugins receive the facade and initialise without errors.

## Verify

Open a master page with `?new=1`. Test public and private sessions, the invite
link, tab switching, start/stop, Team complete, and Wipe. Polling is not expected
to work yet.

## Commit

```text
feat(frontend): add master page bootstrap and controls
```
