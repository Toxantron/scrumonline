# Migration Task 10 — Master page part 1: bootstrap and controls

**Depends on:** Tasks 01, 04, 05, 08, 09
**Create:** `src/js/pages/master.js`
**Read first:** `src/views/master.php`, `src/js/lib/api.js`,
`src/js/lib/dom.js`, `src/js/lib/cookies.js`,
`src/js/plugins/registry.js`

## Goal

Load the master page, guard private sessions, build the invite link/QR, switch
source tabs, start/stop the default poll, mark the team complete, and wipe the
session. Polling, cards, and statistics come in Task 11.

## Key implementation notes

Read `sessionId` from `document.body.dataset.sessionId` and `#master-error`.
Return early when empty. Keep one `state` object (Task 11 extends it); after
load, `state.currentSourceId` is the active tab's `data-source-id`, or `default`.

**Errors**

`showError(message)` writes `#master-error` and toggles `hidden`;
`clearError()` clears it.

**Private-session guard**

`GET /api/session/requiresPassword/{sessionId}`. If `data.success` is true,
redirect with `window.location.replace('/404.html')`. A `400`, `403`, or `404`
also redirects. Other errors show the message and abort. Return a boolean so
`initMaster` stops when not allowed.

**Invite**

- Token: `getCookie('session-token-' + sessionId)`.
- Base: `#invite.dataset.joinBase` (already ends in `/join/`).
- `joinUrl = base + sessionId`, plus `?token=${encodeURIComponent(token)}` when
  present. Set `#join-link.href` and text.
- `#join-qr.src` =
  `https://chart.googleapis.com/chart?chs=300x300&cht=qr&chl=${encodeURIComponent(joinUrl)}&choe=UTF-8`;
  unhide it. This is the only external image.

**Source tabs**

Delegate `[data-action="select-source"]` inside `#source-tabs`; prevent default,
find the closest `li[data-source-id]`, call `selectSource(id)`. It toggles
`active` on tabs and `hidden` on `.source-panel[data-source-id]`; never replace
panels, so plugin state survives.

**Poll control**

- `startPoll(topic, description = '', url = '')`: trim topic; empty shows
  `Please enter a topic.` and stops. `POST /api/poll/topic/{sessionId}` with
  `{ topic, description: description || '', url: url || '' }`; clear error on
  success, otherwise show.
- `stopPoll()` posts `/api/poll/close/{sessionId}` and handles errors the same.
- `#default-form` submit reads `#default-topic`/`#default-description`, validates,
  calls `startPoll`; `#default-stop` calls `stopPoll`.

**Team complete and wipe**

- `setTeamComplete(true)` hides `#team-panel` and shows `#live-poll` and
  `#statistics-panel`; `#team-complete` invokes it.
- `#wipe-session` confirms with `Do you want to delete the session and wipe all associated data?`,
  deletes `/api/session/wipe/{sessionId}`, redirects to `/404.html`; on error
  show the message.

**Facade and initialization**

Build `master` with exactly `sessionId`, `startPoll`, `stopPoll`, `showError`.
`initMaster` order: guard, invite, tabs, default source, chrome controls,
`initSources(master)`. Task 11 starts polling after `initSources`. Do not define
vote/team/stopwatch/statistics/polling code here; do not declare a second state
object. Use `setHidden`/`setText`; no jQuery or `innerHTML`.

## Acceptance

- Public master loads; a private session without a token redirects to
  `/404.html`.
- Invite link/QR contain the session id and token when present.
- Tabs switch without losing plugin state; default start/stop call the API and
  surface errors.
- Team complete shows poll/statistics; wipe confirms, deletes, redirects.
- Plugins initialize with the facade; no polling/statistics code yet.

## Verify

With the stack running, test a public and private master: invite link, QR, tab
switching, default start/stop, Team complete, Wipe, private guard, and plugin
initialization. Polling is not expected until Task 11.

## Commit

```text
feat(frontend): add master page controls
```
