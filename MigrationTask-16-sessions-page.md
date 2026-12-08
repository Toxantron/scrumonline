# Migration Task 16 — Sessions page behaviour

**Depends on:** Task 03, Task 06, Task 13
**Create:** `src/js/pages/sessions.js`
**Read first:** `src/views/sessions.php`, `src/js/main.js`
(`ListController`), `src/js/lib/api.js`, `src/js/lib/dom.js`

## Goal

Load the active session list, render one row per session, and handle opening,
joining, and password checks without Angular or Bootstrap JavaScript.

## Do

Implement `src/js/pages/sessions.js`:

1. Read `#session-list`, `#session-list-empty`, and `#session-list-error`. If
   the list is missing, return.
2. On load, call `api.get('/api/session/active')`.
3. Clear the list and hide the empty and error alerts before rendering.
4. If the response is not an array, throw an error.
5. If the array is empty, show `#session-list-empty` and stop.
6. For each session, clone `#session-row-template` and:

   - set `row.dataset.sessionId = session.id`
   - set the name with `textContent`
   - set the member count with `textContent`
   - show `[data-role="lock"]` only when `session.isPrivate` is true
   - append the row to `#session-list`
   - wire the row actions

7. Row actions:

   - `[data-action="open"]`:
     - if `!session.requiresPassword`, go to `/session/{id}`
     - otherwise show the password form, set `row.dataset.mode = 'open'`, and
       focus the password input
   - `[data-action="join"]`:
     - if `!session.requiresPassword`, go to `/join/{id}`
     - otherwise show the password form, set `row.dataset.mode = 'join'`, and
       focus the password input
   - `[data-action="cancel"]`: hide the password form, clear the input, and
     clear the error
   - password form submit:
     - `event.preventDefault()`
     - `api.post('/api/session/check/{id}', { password })`
     - if `data.success` is not `true`, throw `new Error('Wrong password')`
     - on success, go to `/session/{id}` or `/join/{id}` based on
       `row.dataset.mode`
     - on error, add `has-error` to `[data-role="password-group"]`, show
       `[data-role="password-error"]`, and select the input

8. Show fetch errors in `#session-list-error` with `error.message`. Hide the
   error alert on a successful load.

Use `cloneTemplate`, `setText`, `setHidden`, and `toggleClass` from
`src/js/lib/dom.js`. Do not use `alert()`.

## Acceptance

- The list renders every active session.
- Public sessions open/join directly.
- Private sessions expand a password form.
- Correct passwords navigate; wrong passwords show the error state.
- Cancel collapses the form and clears the error.
- The page works without Angular, jQuery, or Bootstrap JavaScript.

## Verify

With the stack running, open `/sessions?new=1` (the cookie from `?new=1` is
already set). Test a public session, a private session with a wrong password, a
private session with the correct password, and Cancel. Check the console.

## Commit

```text
feat(frontend): add sessions page module
```
