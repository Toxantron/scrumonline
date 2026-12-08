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
- A strict CSP is simple because every script is a local module.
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
  |-- /js/*    -> static ES modules            (new)
  |
  v
src/index.php                                 (entry point; switch in Task 1)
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
  index.php                       # final entry point
  new-index.php                   # temporary test entry, deleted at cutover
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
  css/                            # unchanged except two rules added in Task 5
  templates/                      # legacy; deleted at cutover
```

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
`api.js` throws an `Error` with `.status` and `.data`.

## Rules for every task

- Work only on the files listed in that task.
- Do not change `src/api.php`, `src/bootstrap.php`, `src/controllers/`,
  `src/model/`, `composer.json`, `Dockerfile`, `docker-compose.yml`, or
  `entrypoint.sh`.
- No new package-manager dependencies, npm, bundler, TypeScript, or CDN links.
  The two vendored browser libraries in Task 2 are the only new static files.
- New JavaScript uses ES modules, `const`/`let`, and `async`/`await`. Keep the
  `var` statements inside the converted J2M code.
- No inline `<script>` and no inline event handlers. Bind with
  `addEventListener`.
- Use `textContent` for names, topics, card labels, and error messages. Use
  `setSafeHtml()` only for sanitised descriptions. Do not assign `innerHTML`
  anywhere else. The one exception is `decodeEntities()` in `dom.js`, which may
  use a temporary `<textarea>` to decode HTML entities.
- Use `safeUrl()` for external links and image URLs.
- Keep the existing Bootstrap classes, columns, and CSS. The only CSS changes
  are the two rules in Task 5.
- Every PHP file that is not an entry point starts with:
  `<?php defined('SCRUMONLINE') || exit; ?>`
- Escape all dynamic PHP output with `htmlspecialchars(..., ENT_QUOTES, 'UTF-8')`.
- Save files as UTF-8 with LF line endings.
- One logical change per commit. Use Conventional Commits.
- If a listed file does not exist yet, stop and report. Do not invent files.
- Do not delete legacy Angular files before Task 23.

## How to run a task

1. Start a fresh chat for each task.
2. Give the model the **API contract** and **Rules for every task** sections
   from this file, the `MigrationTask-NN-*.md` file, and the files under
   **Read first** in that task file.
3. Prompt: `Execute only this task. Change only the listed files. Run the verification. Stop and report.`
4. Review the diff. Run the verification yourself. Commit with the suggested
   message.
5. Do not skip ahead. Later tasks assume earlier files exist.
6. If a task fails, fix or revert it before continuing.

The old Angular app stays the default entry point until Task 23. New files are
inert until then. After Task 13, `?new=1` switches a browser to the new
frontend for testing without changing the default.

## Task index

| # | Task file | Goal |
| --- | --- | --- |
| 1 | [MigrationTask-01-safe-switch.md](MigrationTask-01-safe-switch.md) | Branch, baseline, temporary `?new=1` switch |
| 2 | [MigrationTask-02-vendor-libraries.md](MigrationTask-02-vendor-libraries.md) | Vendor Showdown and DOMPurify locally |
| 3 | [MigrationTask-03-js-helpers.md](MigrationTask-03-js-helpers.md) | DOM, API, cookie, format, and polling helpers |
| 4 | [MigrationTask-04-markdown-j2m.md](MigrationTask-04-markdown-j2m.md) | ES-module J2M and sanitised Markdown |
| 5 | [MigrationTask-05-views-partials-css.md](MigrationTask-05-views-partials-css.md) | CSS `[hidden]`, view guard, join and cookie partials |
| 6 | [MigrationTask-06-views-home-join-sessions.md](MigrationTask-06-views-home-join-sessions.md) | Server-rendered home, join, sessions views |
| 7 | [MigrationTask-07-source-views-default-add-jira.md](MigrationTask-07-source-views-default-add-jira.md) | Default, add, and JIRA source views |
| 8 | [MigrationTask-08-source-views-github-gitlab.md](MigrationTask-08-source-views-github-gitlab.md) | GitHub and GitLab source views |
| 9 | [MigrationTask-09-views-master.md](MigrationTask-09-views-master.md) | Source registry and master shell |
| 10 | [MigrationTask-10-views-member-removal-404.md](MigrationTask-10-views-member-removal-404.md) | Member, removal, and not-found views |
| 11 | [MigrationTask-11-router.md](MigrationTask-11-router.md) | PHP router |
| 12 | [MigrationTask-12-layout.md](MigrationTask-12-layout.md) | Layout shell, navbar, cookie notice module |
| 13 | [MigrationTask-13-new-entry.md](MigrationTask-13-new-entry.md) | `new-index.php` and `?new=1` integration |
| 14 | [MigrationTask-14-join-page.md](MigrationTask-14-join-page.md) | Join form component and join page |
| 15 | [MigrationTask-15-home-page.md](MigrationTask-15-home-page.md) | Create-session component and home page |
| 16 | [MigrationTask-16-sessions-page.md](MigrationTask-16-sessions-page.md) | Session list and password form behaviour |
| 17 | [MigrationTask-17-member-page.md](MigrationTask-17-member-page.md) | Member cards, voting, topic polling |
| 18 | [MigrationTask-18-plugin-registry-jira.md](MigrationTask-18-plugin-registry-jira.md) | Plugin registry and JIRA plugin |
| 19 | [MigrationTask-19-plugins-github-gitlab.md](MigrationTask-19-plugins-github-gitlab.md) | GitHub and GitLab plugins |
| 20 | [MigrationTask-20-master-part1.md](MigrationTask-20-master-part1.md) | Master bootstrap, tabs, invite, default poll, wipe |
| 21 | [MigrationTask-21-master-part2.md](MigrationTask-21-master-part2.md) | Master polling, vote cards, stopwatch, statistics |
| 22 | [MigrationTask-22-integration-check.md](MigrationTask-22-integration-check.md) | Full `?new=1` integration test and fixes |
| 23 | [MigrationTask-23-cutover-cleanup.md](MigrationTask-23-cutover-cleanup.md) | Make new frontend default; delete legacy files |
| 24 | [MigrationTask-24-documentation.md](MigrationTask-24-documentation.md) | Update developer documentation |

## Definition of done

- `/`, `/sessions`, `/join`, `/join/{id}`, `/session/{id}`,
  `/member/{sid}/{mid}`, `/removal`, `/404.html`, and unknown paths work.
- Creating, joining, voting, flipping, statistics, removing members, wipe, and
  all three ticketing plugins work.
- The served HTML contains no AngularJS attributes, no jQuery, no Bootstrap JS,
  no Modernizr, and no CDN script tags.
- CSP is present and the browser console has no CSP violations.
- The Bootstrap 3 layout and visual style are unchanged.
- No API endpoint, method, payload, or response shape changed.
- `AGENTS.md` and `doc/Developer-Documentation.md` describe the new frontend.

## Verification commands

Use what is available. Do not install new tooling for the migration.

```bash
# PHP syntax check
php -l src/views/home.php

# If PHP is only available in the running container
docker compose exec app-web php -l src/views/home.php

# API smoke test
curl -s http://localhost:8001/api/session/active

# Start the stack
docker compose down && docker compose build --no-cache && docker compose up
```

For JavaScript, use the browser DevTools console. If Node is installed, a module
syntax check is optional:

```bash
node --input-type=module --check < src/js/lib/api.js
```

## Rollback

- Until Task 23, the old Angular app is the default. Delete the
  `scrum_frontend` cookie or use a private window to return to it.
- After Task 23, revert the cutover and cleanup commits. The backend and API
  were never changed.
- Deployment only rebuilds the existing Docker image. There is no new service,
  port, Node build stage, or production dependency.
