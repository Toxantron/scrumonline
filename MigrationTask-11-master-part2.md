# Migration Task 11 — Master page part 2: polling, cards, stopwatch, statistics

**Depends on:** Tasks 07, 10
**Modify:** `src/js/pages/master.js`
**Read first:** `src/js/pages/master.js`, `src/views/master.php`,
`src/js/lib/polling.js`, `src/js/lib/format.js`, `src/js/lib/dom.js`

## Goal

Add live polling, in-place vote cards with the CSS flip, the team list,
stopwatch, member removal, and statistics.

## Key implementation notes

Merge imports; do not import `dom.js` twice. Add `createPoller`, `formatClock`,
`cloneTemplate`, `decodeEntities`, `setHidden`, `setText`.

**State**

Extend the existing `state` with `timestamp: 0`, `flipped: false`,
`consensus: false`, `votes: []`, `statistics: null`, `lastTopic: ''`. Do not
declare a second state object.

**Stopwatch**

Module variables: timer handle, elapsed ms.

- `resetStopwatch()` clears the interval, zeroes elapsed, writes `00:00` to
  `#stopwatch`.
- `startStopwatch()` resets, then every 1000 ms adds 1000 and writes
  `formatClock(ms)`.
- `stopStopwatch()` clears the interval, leaves the last value.

Start on successful `startPoll`; stop when the server reports `flipped`.

**`startPoll` reset**

After a successful topic POST: set `state.flipped = false` and
`state.consensus = false`; set every vote's `placed`/`active` false;
`renderVotes()`; `resetStopwatch()`; `startStopwatch()`; clear error.

**`handlePollResult(result)`**

- Return for `unchanged`.
- Remember `wasFlipped`; update `state.timestamp`, `state.votes` (copy, sort by
  `id`), `state.flipped`, `state.consensus`.
- Set `#session-name` to `result.name`.
- If `!wasFlipped && state.flipped`, `fetchStatistics()`.
- If `result.topic !== ''`: `setTeamComplete(true)`; if it differs from
  `state.lastTopic`, store it and copy `result.topic`/`result.description` into
  `#default-topic`/`#default-description`.
- `renderVotes()`, `renderTeam()`; if `state.flipped`, stop the stopwatch.

**`renderVotes()`**

- Read `#vote-cards`; return when missing.
- Map existing `.card-container[data-member-id]` elements.
- For each vote, reuse or clone `#vote-card-template`; new cards get
  `data-member-id`; bind `[data-action="remove-member"]` to
  `removeMember(vote.id)`; append new cards.
- Toggle `.flipped` on `.card-flip` from `state.flipped`; `.active` on
  `.card.front` from `vote.active`; set
  `[data-role="front-inner"].hidden = !vote.placed`; `.active` on `.card.back`
  from `vote.active` and `.confirmed` from `state.consensus`.
- Set `[data-role="value"].textContent = decodeEntities(vote.value ?? '')`;
  `[data-action="remove-member"].hidden = !vote.canDelete`;
  `[data-role="name"].textContent = vote.name ?? ''`.
- Remove cards whose ids are no longer in `state.votes`. Never replace an
  existing card during updates; in-place reuse preserves the flip.

**`renderTeam()`**

Clear `#team-list`; append `<li class="list-group-item">` with
`${index + 1}. ${vote.name}` per vote.

**`removeMember(memberId)`**

`DELETE /api/session/member/{sessionId}/{memberId}`; clear error on success,
show `error.message` on failure.

**Statistics**

`fetchStatistics()`: `GET /api/statistics/calculate/{sessionId}`; require an
array. If `state.statistics` is null, copy and add `enabled: false`; otherwise
merge by `name`, preserving `enabled`, appending new items with
`enabled: false`. Call `renderStatistics()`; on error show the message.

`renderStatistics()`:

- Null: show `#statistics-empty`, hide `#statistics-table`, clear
  `#statistics-body`, return.
- Otherwise hide empty, show table, clear body.
- Base URL: `#statistics-body.dataset.sourceUrl`.
- Sort a copy by `Number(!enabled)` ascending (enabled first).
- Per statistic clone `#statistic-row-template`: set `data-statistic-name`, the
  checkbox `.checked`, link text `name`, link `href`
  `${baseUrl}/${encodeURIComponent(name)}.php`, value text, and
  `value.hidden = !enabled`.
- On checkbox `change`, update `enabled` and re-render.
- Do not touch the static "Want more?" `<tfoot>` row.

**Poll loop**

Create
``const poller = createPoller({ interval: 400, request: () => api.get(`/api/poll/current/${sessionId}?last=${state.timestamp}`), onResult: handlePollResult, onError: (error) => console.warn('Poll failed', error) });``
before the final `if (sessionId)` block. Start inside `initMaster()` immediately
after `initSources(master)`. No top-level `await`.

## Acceptance

- Master updates team, session name, and cards; cards flip only on server
  `flipped`.
- Card values decode for display, raw values untouched; `.active` min/max and
  `.confirmed` consensus work.
- Stopwatch starts on a new poll and stops on flip.
- Statistics appear after the first flip, preserve checkboxes, sort enabled
  first, and links/"Want more?" work.
- Member removal removes card/team row; existing cards are never replaced.
- No `alert()` or `innerHTML`.

## Verify

Use master/member windows: start poll, vote, flip, check statistics/checkboxes,
remove a member, wipe. Confirm the flip animation, stopwatch, and console/Network
are clean.

## Commit

```text
feat(frontend): add master polling and statistics
```
