# Migration Task 07 — Member voting page

**Depends on:** Tasks 01, 03, 05
**Create:** `src/js/pages/member.js`
**Read first:** `src/views/member.php`, `src/js/lib/api.js`,
`src/js/lib/dom.js`, `src/js/lib/polling.js`, `src/js/lib/markdown.js`

## Goal

Render the card set, place/remove votes, follow the topic, and detect removal
from the session.

## Key implementation notes

Read `sessionId`/`memberId` from `document.body.dataset`, `#member-cards`, and
`#member-error`. Return early when the container or ids are missing.

State: `cards`, `currentCard`, `votable`, `leaving`, `voting`, `timestamp`,
`topic`, `description`, `topicUrl`, poller.

**Cards**

- `GET /api/session/cardset/{sessionId}`; require an array. Clone
  `#member-card-template`, find `[data-role="card"]` and `[data-role="value"]`,
  set the label with `decodeEntities(raw)`. Store the raw value and post it
  unchanged.
- Click: ignore while a vote request is in flight.
  - Current confirmed card: `DELETE /api/poll/vote/{sid}/{mid}`, clear
    `currentCard`, active, confirmed.
  - Otherwise mark active, `POST /api/poll/vote/{sid}/{mid}` with
    `{ vote: rawValue }`, reset others, set `currentCard`, mark confirmed.
  - On failure restore the previous card/state, clear the stuck active state,
    show the error.
- `#member-error` is the only error surface; clear on success.

**Membership**

- `GET /api/session/membercheck/{sid}/{mid}` returns `{success}`.
- Initial `false`: redirect to `/join/{sessionId}`; `null` (request error):
  show error and stop.
- During polling, `false`: stop the poller and redirect to `/removal`. Do not
  redirect while leaving.

**Topic polling**

- `GET /api/poll/topic/{sid}?last={timestamp}` with
  `createPoller({ interval: 500, ... })`.
- Ignore `unchanged`; always update `timestamp`.
- On topic change or reopening (`!votable && result.votable`), reset cards,
  store topic/description/url, and render:
  `#member-topic` text or `No topic`; `#member-description` via `setSafeHtml`;
  `#member-topic-link.href` via `safeUrl(url, '#')`.
- Store `votable` after handling. Poll errors warn in console; membership
  failures redirect. Check membership on every result, including `unchanged`.

**Leaving**

`#member-leave`: guard with `leaving`, call
`DELETE /api/session/member/{sid}/{mid}`, navigate to `/`; on failure reset the
guard and show the error.

**Initialization**

Check membership first. Load cards and start polling only when at least one card
rendered.

## Acceptance

- Cards show decoded entities (coffee, infinity, shrug); raw values are sent.
- Confirmed card click removes the vote; failed votes do not leave a card active.
- Topic and sanitised description update; safe topic link, empty URL -> `#`.
- Removed member goes to `/removal`; leaving returns to `/`.
- No Angular/jQuery/Bootstrap JS; no `alert()` or `innerHTML` outside
  `setSafeHtml`.

## Verify

The two-window check needs Task 10. Until then create a poll directly:

```bash
curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"topic":"Test","description":"","url":""}' \
  http://localhost:8001/api/poll/topic/<session-id>
```

Open the member URL; confirm cards render, vote placement/removal, and topic
following. After Task 10, repeat with master: start poll, vote/change/remove,
remove member, leave. Check console and Network.

## Commit

```text
feat(frontend): add member voting page
```
