# Migration Task 22 — Integration checkpoint

**Depends on:** Tasks 01–21
**Modify:** only new frontend files if fixes are needed
**Read first:** `MigrationPlan.md`, `src/new-index.php`,
`src/views/master.php`, `src/js/pages/master.js`,
`src/js/pages/member.js`

## Goal

Prove that the new frontend works for every route and feature before the legacy
files are removed. Do not delete any legacy file in this task.

## Do

1. Start the stack:

   ```bash
   docker compose down && docker compose build --no-cache && docker compose up
   ```

2. Open `http://localhost:8001/?new=1`. The temporary switch sets the
   `scrum_frontend` cookie and routes following requests to the new frontend.

3. Test every route:

   - `/`
   - `/sessions`
   - `/join`
   - `/join/<public-id>`
   - `/join/<private-id>`
   - `/session/<id>`
   - `/member/<session-id>/<member-id>`
   - `/removal`
   - `/404.html`
   - an unknown path

4. Test the manual matrix:

   **Home and sessions**

   - create a public session with each card set
   - create a private session
   - empty name and missing private password show errors
   - the card-set dropdown opens, selects, updates the label, and closes
   - the join panel prefills the member name after a first join
   - the session list shows name, member count, and lock
   - Open/Join work for public sessions
   - Open/Join on a private session expand the password form
   - wrong password shows an error; correct password navigates
   - Cancel collapses the password form

   **Join and private access**

   - joining a public session redirects to the member view
   - joining a private session with the correct password works
   - an invite link with `?token=` joins without a password prompt
   - a private master URL without a token redirects to `/404.html`
   - a private master URL with the token cookie works

   **Master**

   - session id and name appear
   - invite link and QR code contain the id and token
   - the team list updates when members join or leave
   - Team complete shows the poll and statistics panels
   - starting and stopping the default poll work
   - cards show `?` before the flip and values after
   - the flip animation works
   - min/max highlights and consensus styling work
   - the stopwatch starts on a new poll and stops on flip
   - removing a member removes the card and team row
   - Wipe confirms, deletes, and redirects
   - switching source tabs preserves values and issue lists

   **Member**

   - the topic and description appear
   - the topic link opens the issue URL
   - cards render decoded entities
   - selecting a card votes and highlights it
   - a confirmed card removes the vote when clicked again
   - changing a vote before the flip works
   - voting after the close shows an error and clears the active state
   - a removed member is redirected to `/removal`
   - leaving returns to `/`

   **Statistics and plugins**

   - statistics appear after the first flip
   - checkboxes show/hide values
   - enabled statistics sort above disabled ones
   - statistic links and "Want more?" work
   - values update without resetting checkboxes
   - default, `+`, JIRA, GitHub, and GitLab panels work
   - plugin errors appear in the panel, not in `alert()`

5. Test the security checks:

   - a session name containing HTML renders as text
   - a member name containing HTML renders as text
   - a topic containing HTML renders as text
   - a description containing `<script>` is sanitized
   - `grep -R "innerHTML" src/js` shows only `dom.js` (`decodeEntities`) and
     `markdown.js` (`setSafeHtml`)
   - `grep -R "eval\|new Function\|document.write" src/js` returns nothing
   - no inline `<script>` exists in the served HTML

6. Check the browser console and Network tab:

   - no JavaScript errors
   - no 404s for new assets
   - no CSP violations
   - no requests to `ajax.googleapis.com`, `cdn.jsdelivr.net`, or
     `cdnjs.cloudflare.com` (the Google Charts QR image is the only allowed
     external image)

7. Fix issues only in the new frontend files. Keep fixes small and commit them
   separately, for example:

   ```text
   fix(frontend): correct member card rendering
   ```

8. Do not delete legacy files yet.

## Acceptance

- Every route and matrix item works in the new frontend.
- The old app still works when the `scrum_frontend` cookie is absent.
- No CSP violation and no unexpected external request.
- All fixes are committed.

## Verify

Repeat the failed checks after each fix. Use a private window to test the old
app.

## Commit

One or more `fix(frontend): ...` or `feat(frontend): ...` commits for the
integration fixes. No cleanup commit in this task.
