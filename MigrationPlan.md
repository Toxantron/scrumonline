# ScrumOnline Phase 2 — Frontend Migration Plan

## Goal

Replace the AngularJS 1.6 frontend with server-rendered PHP views and vanilla
JavaScript ES modules. Keep the PHP backend, REST API, database schema, and
Bootstrap 3 visual style unchanged.

Constraints:

- No AngularJS, jQuery, Bootstrap JavaScript, Modernizr, or CDN scripts.
- No npm, bundler, TypeScript, or frontend build step.
- No backend or API changes.
- Strict Content-Security-Policy with `script-src 'self'` and no inline scripts.
- The existing Bootstrap 3 layout, cards, colours, and responsive behaviour stay
  as they are.
- Only Showdown and DOMPurify are added as vendored static files.

The migration runs on `migrate/phase-2`. The branch is isolated and is merged
only after Task 12 and the definition of done pass. There is no runtime feature
switch and no parallel entry point.

## Decision: vanilla JavaScript ES modules

| Option | Runtime / build | CSP | Fit | Verdict |
| --- | --- | --- | --- | --- |
| **Vanilla ES modules + PHP views** | Two vendored libs, no build | `script-src 'self'` | Five pages, small DOM, explicit polling and card updates | **Chosen** |
| Alpine.js | ~15 KB, no build | Standard build needs `unsafe-eval`; CSP build adds setup | Forms are easier, polling and card reconciliation remain imperative | Rejected: extra dependency, CSP risk |
| htmx | ~14 KB, no build | CSP friendly | Requires server-rendered HTML fragments; this backend returns JSON | Rejected: would require backend changes |
| petite-vue | ~6 KB, no build | Uses `new Function` | Small, but incompatible with a strict CSP | Rejected |
| Preact / lit | ~10–15 KB | CSP friendly | Components and bundler are overkill for five pages | Rejected |
| Angular (modern) | Large, npm + TypeScript + build | Build-time | Completes the rewrite but adds all the DevOps we want to remove | Rejected |
| Stimulus | Small, no build | CSP friendly | Good augmentation, still another dependency | Rejected |

**Why vanilla is the best fit**

- The app has five real pages. The web server can route; no client-side router
  is needed.
- The only complex UI is the master and member polling screens. Explicit DOM
  updates are easy to review, debug, and hand to a small coding model.
- No framework lifecycle, template language, or digest cycle to learn.
- Docker only serves PHP and static files. There is no Node step in production
  or CI.
- A strict CSP is simple because every script is local.
- Removing jQuery and Bootstrap JS removes two unrelated runtime dependencies.

**Accepted trade-offs**

- Navigation causes a full page load. This is fine for a planning-poker app.
- Vote cards are updated in place to preserve the CSS flip animation. This is a
  small, explicit reconcile function, not a framework.
- Ticketing plugins get a new, smaller JavaScript API.

## Target architecture

```text
Browser
  |
  v
Apache / .htaccess
  |-- /api/*   -> src/api.php                 (unchanged)
  |-- /css/*   -> static files                (unchanged)
  |-- /js/*    -> static scripts               (new)
  |
  v
src/index.php                                 (entry point)
  -> src/router.php                           (path -> page/view/script/ids)
  -> src/views/layout.php                     (HTML shell)
  -> src/views/<page>.php                     (server-rendered content)
  -> src/js/pages/<page>.js                   (page behaviour)
       -> src/js/lib/api.js                   (fetch wrapper)
       -> src/js/lib/polling.js               (adaptive polling)
       -> src/js/lib/markdown.js              (Showdown + DOMPurify)
       -> src/js/plugins/*.js                 (ticketing behaviour)
```

### Target directory layout

```text
src/
  index.php                       # entry point
  router.php
  views/
    .htaccess                     # deny direct Apache access
    layout.php
    source-registry.php
    home.php
    join.php
    sessions.php
    master.php
    member.php
    removal.php
    not-found.php
    partials/
      join-form.php
      cookie-notice.php
    sources/
      default.php
      add.php
      jira.php
      github.php
      gitlab.php
  js/
    layout.js
    lib/
      api.js
      dom.js
      cookies.js
      format.js
      polling.js
      markdown.js
      j2m.js
    components/
      create-session.js
      join-session.js
      cookie-notice.js
    pages/
      home.js
      join.js
      sessions.js
      master.js
      member.js
    plugins/
      registry.js
      jira.js
      github.js
      gitlab.js
    vendor/
      showdown.min.js
      purify.min.js
      README.md
  css/                            # unchanged except two rules added in Task 1
```

`src/index.php` is replaced directly. There is no `new-index.php`, no
`?new=1` switch, and no `src/templates/` directory after Task 5.

## API contract (do not change)

| Method | URL | Request | Response |
| --- | --- | --- | --- |
| GET | `/api/session/active` | – | `[{id,name,isPrivate,memberCount,requiresPassword}]` |
| POST | `/api/session/create` | `{name,cardSet,isPrivate,password}` | `{value:id}` |
| PUT | `/api/session/member/{id}` (+ optional `?token=`) | `{name,password}` | `{sessionId,memberId}` |
| DELETE | `/api/session/member/{id}/{mid}` | – | empty |
| GET | `/api/session/requiresPassword/{id}` | – | `{success:boolean}` |
| GET | `/api/session/membercheck/{id}/{mid}` | – | `{success:boolean}` |
| POST | `/api/session/check/{id}` | `{password}` | `{success:boolean}` |
| GET | `/api/session/cardset/{id}` | – | `["1","2","&#9749;",...]` |
| DELETE | `/api/session/wipe/{id}` | – | empty |
| GET | `/api/poll/current/{id}?last={ts}` | – | poll object |
| GET | `/api/poll/topic/{id}?last={ts}` | – | topic object |
| POST | `/api/poll/topic/{id}` | `{topic,description,url}` | empty |
| POST | `/api/poll/close/{id}` | – | empty |
| POST | `/api/poll/vote/{id}/{mid}` | `{vote:string}` | empty |
| DELETE | `/api/poll/vote/{id}/{mid}` | – | empty |
| GET | `/api/statistics/calculate/{id}` | – | `[{name,type,value}]` |
| POST | `/api/jira/getIssues` | form: `base_url,username,password,project,jql` | JIRA search JSON |

Poll object: `{name,timestamp,topic,description,url,flipped,consensus,votes:[{id,name,placed,value,active,canDelete}],unchanged?}`

Topic object: `{timestamp,topic,description,url,votable,unchanged?}`

The API returns `{error:"..."}` with HTTP 400, 403, 404, or 502. The shared
`api.js` throws an `Error` with `.status` and `.data`. GitHub and GitLab plugins
call their public APIs directly from the browser.

## Rules for every task

- Work only on the files listed in that task.
- Do not change `src/api.php`, `src/bootstrap.php`, `src/controllers/`,
  `src/model/`, `composer.json`, `Dockerfile`, `docker-compose.yml`, or
  `entrypoint.sh`. Task 5 is the only task that replaces `src/index.php` and
  deletes legacy frontend files.
- No new package-manager dependencies, npm, bundler, TypeScript, or CDN links.
  The two vendored browser libraries in Task 1 are the only new static files
  that are not written by hand.
- New JavaScript uses ES modules, `const`/`let`, and `async`/`await`. Keep the
  `var` statements inside the converted J2M code.
- No inline `<script>` and no inline event handlers. Bind with
  `addEventListener`.
- Use `textContent` for names, topics, card labels, and error messages. Use
  `setSafeHtml()` only for sanitised descriptions. Do not assign `innerHTML`
  anywhere else. The one exception is `decodeEntities()` in `dom.js`, which may
  use a temporary `<textarea>` to decode HTML entities.
- Use `safeUrl()` for external links and image URLs. Every link opened in a new
  tab uses `rel="noopener noreferrer"`.
- Keep the existing Bootstrap classes, columns, and CSS. The only CSS changes
  are the two rules in Task 1.
- Every new PHP file that is not an entry point (views, partials, router,
  registry) starts with:
  `<?php defined('SCRUMONLINE') || exit; ?>`
- Escape all dynamic PHP output with `htmlspecialchars(..., ENT_QUOTES, 'UTF-8')`.
- Save files as UTF-8 with LF line endings.
- One logical change per commit. Use Conventional Commits.
- Create only the files listed. If a file listed as existing is missing, stop
  and report; do not invent a replacement.
- The legacy AngularJS frontend is deleted in Task 5. After that commit, do not
  reference `src/templates/`, `src/js/main.js`, `src/js/bootstrap*.js`,
  `src/js/modernizr-2.8.3.min.js`, `src/js/J2M.js`, or the legacy plugin files.
- Intermediate commits may serve pages before their page module exists. Do not
  add a feature switch, a temporary entry point, or a parallel Angular app to
  hide that state. The branch is not merged until Task 12 passes.

## How to run a task

1. Start a fresh chat for each task.
2. Give the model only the `MigrationTask-NN-*.md` file and the files listed
   under **Read first** in that task file. Do not give it this plan; Task 12 is
   the only exception because it needs the definition of done and verification
   commands.
3. Prompt: `Execute only this task. Change only the listed files. Run the verification. Stop and report.`
4. Review the diff. Run the verification yourself. Commit with the suggested
   message.
5. Do not skip ahead. Later tasks assume earlier files exist.
6. If a task fails, fix or revert it before continuing.

## Task index

| # | Task file | Goal |
| --- | --- | --- |
| 1 | [MigrationTask-01-foundation.md](MigrationTask-01-foundation.md) | Vendors, CSS, view guard, core helpers, Markdown/J2M |
| 2 | [MigrationTask-02-layout-chrome.md](MigrationTask-02-layout-chrome.md) | Layout shell, partials, navbar, dropdowns, cookie notice |
| 3 | [MigrationTask-03-page-views.md](MigrationTask-03-page-views.md) | Home, join, sessions, member, removal, not-found views |
| 4 | [MigrationTask-04-sources-master-shell.md](MigrationTask-04-sources-master-shell.md) | Source registry, source panels, master shell |
| 5 | [MigrationTask-05-entry-point.md](MigrationTask-05-entry-point.md) | Router, replace `src/index.php`, delete AngularJS |
| 6 | [MigrationTask-06-home-join-sessions.md](MigrationTask-06-home-join-sessions.md) | Home, join, and sessions behaviour |
| 7 | [MigrationTask-07-member-page.md](MigrationTask-07-member-page.md) | Member cards, voting, topic polling |
| 8 | [MigrationTask-08-plugins-jira.md](MigrationTask-08-plugins-jira.md) | Plugin registry and JIRA plugin |
| 9 | [MigrationTask-09-plugins-github-gitlab.md](MigrationTask-09-plugins-github-gitlab.md) | GitHub and GitLab plugins |
| 10 | [MigrationTask-10-master-part1.md](MigrationTask-10-master-part1.md) | Master bootstrap, tabs, invite, default poll, wipe |
| 11 | [MigrationTask-11-master-part2.md](MigrationTask-11-master-part2.md) | Master polling, vote cards, stopwatch, statistics |
| 12 | [MigrationTask-12-docs-verification.md](MigrationTask-12-docs-verification.md) | Documentation and full verification |

## Definition of done

All routes work and return the expected status:

- `/`, `/sessions`, `/join`, `/join/{id}`, `/session/{id}`,
  `/member/{sid}/{mid}`, `/removal`, `/404.html`, and unknown paths.

All behaviour works:

- Create public and private sessions with every card set; empty name and missing
  private password show validation errors.
- Join public and private sessions, with correct and wrong passwords, and with
  a valid invite token; expired tokens fall back to the password field.
- The session list renders name, member count, lock, Open/Join, password
  expansion, and Cancel.
- The master page guards private sessions, builds the invite link and QR URL,
  switches source tabs, starts/stops the default poll, marks the team complete,
  flips cards, highlights min/max and consensus, runs the stopwatch, removes
  members, wipes the session, and renders statistics.
- The member page follows the topic, renders decoded cards, places, changes, and
  removes votes, redirects a removed member to `/removal`, and leaves to `/`.
- The default, `+`, JIRA, GitHub, and GitLab panels work; plugin errors appear
  in the panel, not in `alert()`.
- Statistics appear after the first flip, checkboxes show/hide values, enabled
  rows sort first, values update without resetting checkboxes, and links work.

Security and compatibility:

- The served HTML contains no AngularJS attributes, jQuery, Bootstrap JS,
  Modernizr, or CDN script tags.
- CSP is present with `script-src 'self'`; the browser console has no CSP
  violations and no unexpected external script requests.
- `innerHTML` appears only in `dom.js` (`decodeEntities`) and `markdown.js`
  (`setSafeHtml`) in the new code, excluding `src/js/vendor/`; no `eval`,
  `new Function`, or `document.write` in the new code.
- The Bootstrap 3 layout and visual style are unchanged.
- No API endpoint, method, payload, or response shape changed.
- `AGENTS.md`, `doc/Developer-Documentation.md`, and
  `doc/Deployment-Apache.md` describe the new frontend.

## Verification commands

Use what is available. Do not install new tooling for the migration.

```bash
# PHP syntax check for every file
find src -name "*.php" -print0 | xargs -0 -n1 php -l

# If PHP is only available in the running container
docker compose exec app-web sh -c 'find src -name "*.php" -print0 | xargs -0 -n1 php -l'

# API smoke test
curl -s http://localhost:8001/api/session/active

# Routes and status codes
for path in / /sessions /join /join/0 /session/1 /removal /404.html /does-not-exist; do
  curl -s -o /dev/null -w "%{http_code} $path\n" "http://localhost:8001$path"
done

# CSP header
curl -sI http://localhost:8001/ | grep -i '^content-security-policy:'

# Security and legacy checks
grep -R "innerHTML" src/js --exclude-dir=vendor
grep -R "eval\|new Function\|document.write" src/js --exclude-dir=vendor
grep -R "angular\|ng-\|jquery\|bootstrap\.min\.js\|modernizr\|templates/" \
  src --exclude-dir=vendor --exclude="*.css" --exclude="*.map"

# Start the stack
docker compose down && docker compose build --no-cache && docker compose up
```

The first grep must only find `dom.js` (`decodeEntities`) and `markdown.js`
(`setSafeHtml`). The second grep must be empty, and the third must find no
runtime references. Vendored libraries are excluded because their minified
internals are not our code.

For JavaScript, use the browser DevTools console. If Node is installed, a module
syntax check is optional:

```bash
node --input-type=module --check < src/js/lib/api.js
```

Run the definition-of-done matrix in two browser windows (master and member)
after Task 11. Repeat the failed check after every fix. Use the browser Network
tab to confirm that no external scripts load. External images are limited to the
Google Charts QR image and ticketing avatars; GitHub and GitLab API calls are
expected.

## Rollback

- The migration lives on `migrate/phase-2` and is not merged until Task 12
  passes. To abandon it, delete the branch.
- Each task is a separate commit. Revert the failing task commit. If the
  failure is in the entry point, revert the Task 5 commit and reapply it after
  fixing the views. The branch is not merged until the fix passes.
- After merge, revert the migration commit series. The backend, API, database,
  and deployment were never changed, so no data migration or service rollback is
  required.
- Do not restore the legacy frontend with a feature flag, cookie, or parallel
  entry point. Use git.
