# Migration Task 17 — Member page behaviour

**Depends on:** Task 03, Task 04, Task 10, Task 13
**Create:** `src/js/pages/member.js`
**Read first:** `src/views/member.php`, `src/js/main.js`
(`MemberController`), `src/js/lib/api.js`, `src/js/lib/dom.js`,
`src/js/lib/polling.js`, `src/js/lib/markdown.js`

## Goal

Render the session card set, place and remove votes, follow the current topic,
and detect removal from the session.

## Reference implementation

Create `src/js/pages/member.js` with this structure. Keep the logic below; you
may only make small naming/formatting adjustments.

```js
import { api } from '../lib/api.js';
import { createPoller } from '../lib/polling.js';
import {
  cloneTemplate, decodeEntities, safeUrl, setText,
} from '../lib/dom.js';
import { setSafeHtml } from '../lib/markdown.js';

const sessionId = document.body.dataset.sessionId || '';
const memberId = document.body.dataset.memberId || '';
const cardsContainer = document.getElementById('member-cards');
const errorBox = document.getElementById('member-error');

let cards = [];
let currentCard = null;
let votable = false;
let leaving = false;
let voting = false;
let timestamp = 0;
let topic = '';
let description = '';
let topicUrl = '';
let poller = null;

function showError(message) {
  if (!errorBox) return;
  errorBox.textContent = message || '';
  errorBox.hidden = !message;
}

function clearError() {
  showError('');
}

function applyCardState(card) {
  if (!card.element) return;
  card.element.classList.toggle('active', Boolean(card.active));
  card.element.classList.toggle('confirmed', Boolean(card.confirmed));
}

function resetCards() {
  currentCard = null;
  for (const card of cards) {
    card.active = false;
    card.confirmed = false;
    applyCardState(card);
  }
}

function renderCards(values) {
  cardsContainer.replaceChildren();
  cards = values.map((raw) => {
    const wrapper = cloneTemplate('member-card-template');
    const element = wrapper.querySelector('[data-role="card"]');
    const label = wrapper.querySelector('[data-role="value"]');
    const card = {
      value: String(raw),
      element,
      active: false,
      confirmed: false,
    };
    if (label) label.textContent = decodeEntities(raw);
    if (element) element.addEventListener('click', () => selectCard(card));
    cardsContainer.append(wrapper);
    return card;
  });
}

async function selectCard(card) {
  if (voting || !card.element) return;
  voting = true;
  const wasConfirmed = card.confirmed;

  try {
    if (currentCard === card && card.confirmed) {
      await api.delete(`/api/poll/vote/${sessionId}/${memberId}`);
      card.confirmed = false;
      card.active = false;
      currentCard = null;
      applyCardState(card);
      clearError();
      return;
    }

    currentCard = card;
    card.active = true;
    applyCardState(card);
    await api.post(`/api/poll/vote/${sessionId}/${memberId}`, {
      vote: card.value,
    });
    resetCards();
    card.confirmed = true;
    currentCard = card;
    applyCardState(card);
    clearError();
  } catch (error) {
    card.active = false;
    card.confirmed = wasConfirmed;
    currentCard = wasConfirmed ? card : null;
    applyCardState(card);
    showError(error.message || 'Could not place the vote.');
  } finally {
    voting = false;
  }
}

async function selfCheck() {
  if (leaving) return null;
  try {
    const data = await api.get(
      `/api/session/membercheck/${sessionId}/${memberId}`
    );
    return Boolean(data && data.success);
  } catch {
    return null;
  }
}

async function loadCards() {
  try {
    const data = await api.get(`/api/session/cardset/${sessionId}`);
    if (!Array.isArray(data)) {
      throw new Error('Invalid card set response.');
    }
    renderCards(data);
  } catch (error) {
    showError(error.message || 'Could not load the card set.');
  }
}

function handleTopic(result) {
  if (!result || result.unchanged) return;
  timestamp = result.timestamp ?? timestamp;

  if (topic !== result.topic || (!votable && result.votable)) {
    resetCards();
    topic = result.topic || '';
    description = result.description || '';
    topicUrl = result.url || '';
    setText(document.getElementById('member-topic'), topic || 'No topic');
    setSafeHtml(document.getElementById('member-description'), description);
    const link = document.getElementById('member-topic-link');
    if (link) link.href = safeUrl(topicUrl, '#');
  }

  votable = Boolean(result.votable);
}

async function checkMembership() {
  const present = await selfCheck();
  if (present === false) {
    if (poller) poller.stop();
    window.location.replace('/removal');
  }
}

function startPolling() {
  poller = createPoller({
    interval: 500,
    request: () => api.get(`/api/poll/topic/${sessionId}?last=${timestamp}`),
    onResult: (result) => {
      handleTopic(result);
      checkMembership();
    },
    onError: (error) => console.warn('Topic poll failed', error),
  });
  poller.start();
}

async function leave() {
  if (leaving) return;
  leaving = true;
  try {
    await api.delete(`/api/session/member/${sessionId}/${memberId}`);
    window.location.href = '/';
  } catch (error) {
    leaving = false;
    showError(error.message || 'Could not leave the session.');
  }
}

async function initMember() {
  const present = await selfCheck();
  if (present === false) {
    window.location.replace(`/join/${sessionId}`);
    return;
  }
  if (present === null) {
    showError('Could not check session membership.');
    return;
  }

  await loadCards();
  if (cards.length === 0) return;
  startPolling();
}

document.getElementById('member-leave')?.addEventListener('click', leave);

if (cardsContainer && sessionId && memberId) {
  initMember();
}
```

## Acceptance

- Cards render with entities decoded for display (coffee cup, infinity, shrug).
- The **raw** card value is sent to the vote endpoint.
- A confirmed card toggles the vote off when clicked again.
- A failed vote does not leave the card stuck active.
- The topic and sanitised description update when the master starts a poll.
- A removed member is redirected to `/removal`.
- Leaving returns to `/`.
- The page works without Angular, jQuery, or Bootstrap JavaScript.

## Verify

Open a member URL with `?new=1`. Use two browser windows: master and member.
Start a poll, vote, change the vote, remove the vote, and remove the member from
the master view. Check the console.

## Commit

```text
feat(frontend): add member page module
```
