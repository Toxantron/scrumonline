# Migration Task 06 — Home, join, and sessions behaviour

**Depends on:** Tasks 01, 03, 05
**Create:** `src/js/components/join-session.js`,
`src/js/components/create-session.js`, `src/js/pages/home.js`,
`src/js/pages/join.js`, `src/js/pages/sessions.js`
**Read first:** `src/views/home.php`, `src/views/partials/join-form.php`,
`src/views/sessions.php`, `src/js/lib/api.js`, `src/js/lib/dom.js`,
`src/js/lib/format.js`

## Goal

Make the create form, shared join form, card-set dropdown, and session list work
without Angular or Bootstrap JavaScript.

## Key implementation notes

**`join-session.js` — `initJoinForm()`**

- Read `#join-form` and fields; return if missing. Read the invite token once
  from `window.location.search`.
- State: `passwordRequired`, debounce timer. Helpers toggle `has-error`, glyph
  `hidden`, `aria-invalid`, password group, and `#join-error`.
- `checkPassword()`: skip when a token exists (hide password group, clear id
  error). Trim `#join-id`; skip empty/non-numeric. Call
  `GET /api/session/requiresPassword/{id}`; show the password group only when
  `data.success`; on error mark the id field and hide the group.
- Debounce id input 400 ms. Clear name/password errors on input. Check on load
  when the id is non-empty and no token exists.
- Submit: prevent default; id must match `/^\d+$/`, name non-empty, and password
  non-empty when the group is visible. Mark invalid fields and stop.
- Disable `#join-submit` in flight. `PUT /api/session/member/{id}` with
  `?token=` when present and `{ name, password }`. Navigate to
  `/member/{data.sessionId}/{data.memberId}` after validating both ids.
- `403` reveals/marks the password group; `400` marks the id; show
  `error.message` in `#join-error`; always re-enable. An expired token falls
  back to the password field; public sessions never show it.

**`create-session.js` — `initCreateSession()`**

- Read `#create-session-form` and fields; return if missing. Read
  `#create-card-set-menu [data-card-set]`; if none, return (PHP already warns
  and disables submit).
- `selectedIndex` starts at the first item; PHP rendered the label.
- Menu click: prevent default, set `selectedIndex`, update
  `#create-card-set-label.textContent`, move `active` to the clicked `<li>`,
  remove `open` from `.dropdown`.
- `#create-private` toggles `#create-password-group.hidden`.
- Submit: prevent default; name required; password required if private. Mark
  group, show glyph, focus, stop.
- Disable `#create-submit` in flight. `POST /api/session/create` with
  `{ name, cardSet: Number(selectedIndex), isPrivate, password }`. Navigate to
  `/session/{data.value}` after validation; on error show `error.message` in
  `#create-error`; always re-enable.
- Clear name/password errors on their inputs.

**`sessions.js`**

- Read `#session-list`, `#session-list-empty`, `#session-list-error`; return if
  the list is missing.
- `GET /api/session/active` on load; require an array, clear the list, hide
  alerts, and show the empty state when empty.
- Clone `#session-row-template`; set `row.dataset.sessionId`, name/member count
  with `textContent`, show `[data-role="lock"]` for private sessions, append,
  wire actions.
- Open/Join: public sessions navigate to `/session/{id}` or `/join/{id}`.
  Private sessions reveal `[data-role="password-form"]`, set `row.dataset.mode`
  to `open`/`join`, focus the input.
- Cancel hides/clears the form and error.
- Password submit: `POST /api/session/check/{id}` with `{ password }`; require
  `data.success === true`, else throw `Wrong password`; navigate using
  `row.dataset.mode`. On error add `has-error`, show glyph, select input.
- Show fetch errors in `#session-list-error`; hide on success.

**Page modules**

`pages/home.js` calls `initCreateSession()` and `initJoinForm()`;
`pages/join.js` calls `initJoinForm()`; `pages/sessions.js` runs its
initializer. Use `cloneTemplate`, `setText`, `setHidden`, `toggleClass`, and
`debounce`; no `alert()` or `innerHTML`.

## Acceptance

- Create public/private sessions with every card set; empty name and missing
  private password show errors.
- Dropdown opens/selects/updates/closes; private checkbox toggles the password
  field.
- Join works on `/` and `/join`, prefills the name, checks passwords, and joins
  public, private, and token sessions; wrong password shows an error and an
  expired token reveals the field.
- Session list handles Open/Join, passwords, Cancel, empty state, and fetch
  errors. Submit buttons disable in flight.
- No Angular, jQuery, or Bootstrap JavaScript.

## Verify

Open `/`, `/join`, `/join/<public-id>`, `/join/<private-id>`, and `/sessions`.
Create one session per card set and a private session; join from `/`; test
correct/wrong passwords, Cancel, and the empty list. Check console and Network.

If Node is installed:

```bash
node --input-type=module --check < src/js/pages/sessions.js
```

## Commit

```text
feat(frontend): add home, join, and sessions behaviour
```
