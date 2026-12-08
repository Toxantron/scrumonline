# Migration Task 14 — Join form component and join page

**Depends on:** Task 03, Task 05, Task 06, Task 13
**Create:** `src/js/components/join-session.js`, `src/js/pages/join.js`
**Read first:** `src/views/partials/join-form.php`, `src/views/join.php`,
`src/js/lib/api.js`, `src/js/lib/dom.js`, `src/js/lib/format.js`,
`src/js/main.js` (`JoinController`)

## Goal

Make the shared join form work on the standalone join page. The same component
is reused by the home page in Task 15.

## Part A — `src/js/components/join-session.js`

Implement `initJoinForm()` with this behaviour:

1. Read `#join-form` and all fields from the DOM contract. If the form or a
   required field is missing, return.
2. Read the invite token once:

   ```js
   const token = new URLSearchParams(window.location.search).get('token') || '';
   ```

3. State: `passwordRequired` (boolean) and `checkTimer` (number/null).

4. Helpers:

   - `setFieldError(input, group, glyph, hasError)` toggles `has-error` on the
     group, toggles the glyph `hidden`, and sets `aria-invalid`
   - `showPasswordGroup(show)` sets `passwordRequired` and toggles `hidden` on
     `#join-password-group`
   - `showFormError(message)` writes to `#join-error` and toggles `hidden`
   - clear all field errors

5. `checkPassword()` (async):

   - if `token` is present, hide the password group and clear the id error
   - read and trim `#join-id`
   - skip empty or non-numeric ids; hide the password group and clear the id
     error
   - `api.get('/api/session/requiresPassword/' + encodeURIComponent(id))`
   - on success, show the password group only when `data.success` is true and
     clear the id error
   - on error, show the id error and hide the password group

6. On `#join-id` input: clear the id error, debounce the password check by
   400 ms. Clear the name/password field errors on their own inputs.

7. On load, if the id field is not empty and no token is present, run the
   password check immediately.

8. On submit:

   - `event.preventDefault()` and clear all errors
   - trim id and name
   - id must match `/^\d+$/`; name must be non-empty
   - if the password group is visible, the password must be non-empty
   - mark invalid fields with `has-error`, show their glyphs, and stop
   - disable `#join-submit` while the request is in flight
   - build:
     ```js
     const url = `/api/session/member/${encodeURIComponent(id)}` +
       (token ? `?token=${encodeURIComponent(token)}` : '');
     ```
   - `api.put(url, { name, password: passwordInput.value })`
   - on success, go to
     `/member/${data.sessionId}/${data.memberId}` (validate that both ids are
     present)
   - on error:
     - `403`: show the password group, mark the password field, and keep the
       form usable for retrying with a password
     - `400`: mark the id field
     - show `error.message` in `#join-error`
   - always re-enable the submit button

Use the shared `api`, `setText`, and `setHidden` helpers. Do not use `alert()`.

## Part B — `src/js/pages/join.js`

```js
import { initJoinForm } from '../components/join-session.js';

initJoinForm();
```

## Acceptance

- `/join` shows an empty id field.
- `/join/<id>` prefills the id and checks the password requirement.
- A public session joins without a password prompt.
- A private session shows the password field.
- A valid `?token=` link joins without asking for a password.
- An expired token falls back to a visible password field after a 403.
- Validation and API errors are visible.
- The submit button is disabled while the request is in flight.

## Verify

With the stack running, open `/?new=1`, then `/join`, `/join/<public-id>`, and
`/join/<private-id>` with both correct and wrong passwords. Check the console for
errors.

## Commit

```text
feat(frontend): add join form component
```
