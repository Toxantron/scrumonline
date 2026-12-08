# Migration Task 21 — Master page part 2: polling, cards, stopwatch, statistics

**Depends on:** Task 03, Task 04, Task 09, Task 13, Task 20
**Modify:** `src/js/pages/master.js`
**Read first:** `src/js/pages/master.js`, `src/js/main.js`
(`MasterController`), `src/js/lib/polling.js`, `src/js/lib/format.js`,
`src/js/lib/dom.js`, `src/views/master.php`

## Goal

Add live polling, in-place vote cards that keep the CSS flip animation, the team
list, the stopwatch, member removal, and session statistics.

## Do

### 1. Imports

Merge the new names into the existing imports. Do not import `dom.js` twice:

```js
import { createPoller } from '../lib/polling.js';
import { formatClock } from '../lib/format.js';
import {
  cloneTemplate, decodeEntities, setHidden, setText,
} from '../lib/dom.js';
```

Keep the existing `api`, `getCookie`, and `initSources` imports.

### 2. State

Extend the existing `state` object from Task 20. Do not declare a second
`state`:

```js
Object.assign(state, {
  timestamp: 0,
  flipped: false,
  consensus: false,
  votes: [],
  statistics: null,
  lastTopic: '',
});
```

### 3. Stopwatch

Add module-level variables and functions:

```js
let stopwatchTimer = null;
let stopwatchMs = 0;

function resetStopwatch() {
  if (stopwatchTimer !== null) {
    clearInterval(stopwatchTimer);
    stopwatchTimer = null;
  }
  stopwatchMs = 0;
  setText(document.getElementById('stopwatch'), '00:00');
}

function startStopwatch() {
  resetStopwatch();
  stopwatchTimer = setInterval(() => {
    stopwatchMs += 1000;
    setText(document.getElementById('stopwatch'), formatClock(stopwatchMs));
  }, 1000);
}

function stopStopwatch() {
  if (stopwatchTimer !== null) {
    clearInterval(stopwatchTimer);
    stopwatchTimer = null;
  }
}
```

### 4. Update `startPoll`

Inside the successful `try` block, after the POST and before/after
`clearError()`, reset the poll UI:

```js
state.flipped = false;
state.consensus = false;
for (const vote of state.votes) {
  vote.placed = false;
  vote.active = false;
}
renderVotes();
resetStopwatch();
startStopwatch();
clearError();
```

### 5. `handlePollResult(result)`

- If `result.unchanged`, return.
- Save `const wasFlipped = state.flipped;`.
- Update `state.timestamp`, `state.votes` (copy and sort by `id`), `state.flipped`,
  and `state.consensus`.
- Set `#session-name` text to `result.name`.
- If `!wasFlipped && state.flipped`, call `fetchStatistics()`.
- If `result.topic !== ''`:
  - call `setTeamComplete(true)`
  - if `result.topic !== state.lastTopic`, store it and copy `result.topic` and
    `result.description` into `#default-topic` and `#default-description`
- Call `renderVotes()` and `renderTeam()`.
- If `state.flipped`, call `stopStopwatch()`.

### 6. `renderVotes()`

- Get `#vote-cards`. If missing, return.
- Build a map of existing `.card-container[data-member-id]` elements.
- For each vote in `state.votes`:
  - reuse the existing card or clone `#vote-card-template`
  - set `data-member-id` on new cards
  - attach a click listener on `[data-action="remove-member"]` that calls
    `removeMember(vote.id)`
  - append new cards to `#vote-cards`
  - toggle `.flipped` on `.card-flip` from `state.flipped`
  - toggle `.active` on `.card.front` from `vote.active`
  - set `[data-role="front-inner"].hidden = !vote.placed`
  - toggle `.active` on `.card.back` from `vote.active`
  - toggle `.confirmed` on `.card.back` from `state.consensus`
  - set `[data-role="value"].textContent = decodeEntities(vote.value ?? '')`
  - set `[data-action="remove-member"].hidden = !vote.canDelete`
  - set `[data-role="name"].textContent = vote.name ?? ''`
- Remove existing cards whose ids are no longer in `state.votes`.
- **Do not replace existing cards.** Reusing them is what keeps the CSS flip
  animation.

### 7. `renderTeam()`

- Clear `#team-list`.
- For each vote, create `<li class="list-group-item">` with
  `${index + 1}. ${vote.name}`.

### 8. `removeMember(memberId)`

- `await api.delete(`/api/session/member/${sessionId}/${memberId}`)`
- On success, `clearError()`.
- On error, `showError(error.message)`.

### 9. Statistics

`fetchStatistics()` (async):

- `api.get(`/api/statistics/calculate/${sessionId}`)`
- if the result is not an array, throw
- if `state.statistics` is null, set it to the result with `enabled: false` on
  each item
- otherwise merge by `name`, preserving `enabled`; append new items with
  `enabled: false`
- call `renderStatistics()`
- on error, `showError(error.message)`

`renderStatistics()`:

- If `state.statistics` is null: show `#statistics-empty`, hide
  `#statistics-table`, clear `#statistics-body`, and return.
- Otherwise hide the empty message, show the table, and clear the body.
- Read `baseUrl` from `#statistics-body.dataset.sourceUrl`.
- Sort a copy by `Number(!enabled)` ascending so enabled rows come first.
- For each statistic, clone `#statistic-row-template`:
  - set `data-statistic-name`
  - set the checkbox `.checked`
  - set the link text to `stat.name`
  - set the link `href` to `${baseUrl}/${encodeURIComponent(stat.name)}.php`
  - set the value text to `stat.value ?? ''`
  - set `value.hidden = !stat.enabled`
  - on checkbox `change`, update `stat.enabled` and call `renderStatistics()`
  - append the row
- Do not touch the static "Want more?" row in `<tfoot>`.

### 10. Poll loop

Add before the final `if (sessionId)` call:

```js
const poller = createPoller({
  interval: 400,
  request: () =>
    api.get(`/api/poll/current/${sessionId}?last=${state.timestamp}`),
  onResult: handlePollResult,
  onError: (error) => console.warn('Poll failed', error),
});
```

Inside `initMaster()`, after `initSources(master);`, start it:

```js
poller.start();
```

### 11. Order

Make sure `const poller` is declared before the final `if (sessionId)` call.
Do not use top-level `await`.

## Acceptance

- The master page updates the member list, session name, and vote cards.
- Cards flip only when the server says `flipped` is true.
- Card values are decoded for display but the raw server value is untouched.
- Min/max highlighting (`.active`) and consensus (`.confirmed`) work.
- The stopwatch starts on a new poll and stops on flip.
- Statistics appear after the first flip and preserve checkboxes on later polls.
- Removing a member removes their card and team row.
- No existing card element is replaced during a poll update.

## Verify

Use two browser windows (master and member) with `?new=1`. Start a poll, place
votes, flip, check statistics, remove a member, and wipe the session. Check the
console and the Network tab.

## Commit

```text
feat(frontend): add master polling and statistics
```
