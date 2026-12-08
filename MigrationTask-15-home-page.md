# Migration Task 15 — Create-session component and home page

**Depends on:** Task 03, Task 05, Task 06, Task 13, Task 14
**Create:** `src/js/components/create-session.js`, `src/js/pages/home.js`
**Read first:** `src/views/home.php`, `src/views/partials/join-form.php`,
`src/js/main.js` (`CreateController`), `src/js/lib/api.js`,
`src/js/lib/dom.js`

## Goal

Make the home page create form and card-set dropdown work without Angular or
Bootstrap JavaScript. Reuse the join component from Task 14.

## Part A — `src/js/components/create-session.js`

Implement `initCreateSession()` with this behaviour:

1. Read `#create-session-form` and the fields. If the form or required fields
   are missing, return.
2. Read the menu items `#create-card-set-menu [data-card-set]`. If there are
   none, return; the server already shows a warning and disables the submit
   button.
3. Initialize `selectedIndex` from the first item's `data-card-set` attribute.
   The button label was already rendered by PHP.
4. On a menu item click:

   - `event.preventDefault()`
   - set `selectedIndex = Number(item.dataset.cardSet)`
   - set `#create-card-set-label.textContent = item.textContent.trim()`
   - move the `active` class to the clicked item's parent `<li>`
   - close the surrounding `.dropdown` by removing `open`

5. On `#create-private` change, toggle `#create-password-group.hidden`.
6. On submit:

   - `event.preventDefault()` and clear previous errors
   - trim the name; if empty, mark `#create-name-group` with `has-error`, show
     `#create-name-error`, focus the input, and stop
   - if private and the password is empty, mark
     `#create-password-group`, show `#create-password-error`, focus the input,
     and stop
   - disable `#create-submit` while the request is in flight
   - `api.post('/api/session/create', { name, cardSet: Number(selectedIndex), isPrivate: privateCheckbox.checked, password: passwordInput.value })`
   - on success, go to `/session/${data.value}` (validate `data.value` exists)
   - on error, show `error.message` in `#create-error`
   - always re-enable the submit button

7. Clear the name error when the user edits the name and the password error when
   the user edits the password.

Use `setText`, `setHidden`, and `toggleClass` where useful. Do not use
`alert()`.

## Part B — `src/js/pages/home.js`

```js
import { initCreateSession } from '../components/create-session.js';
import { initJoinForm } from '../components/join-session.js';

initCreateSession();
initJoinForm();
```

## Acceptance

- The create form creates public and private sessions.
- The card-set dropdown opens, selects, updates the label, and closes.
- The private checkbox shows/hides the password field.
- Empty name and missing private password show validation errors.
- The home page join form works through the Task 14 component.
- The page works without Angular, jQuery, or Bootstrap JavaScript.

## Verify

With the stack running, open `/?new=1`. Create one session with each card set,
create a private session, and join a session from the same page. Check the
browser console.

## Commit

```text
feat(frontend): add create session component and home page
```
