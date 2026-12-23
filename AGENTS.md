# ScrumOnline — Agent Guide

ScrumOnline is a PHP planning poker web app. A **Scrum Master** creates a
session, starts polls, reveals votes, and wipes session data. **Team members**
join a session and estimate with cards.

Stack: PHP ^8.6, Doctrine ORM 2.15, MySQL 8.0.33, Apache with `mod_rewrite`,
Bootstrap 3, and vanilla JavaScript ES modules. No frontend build step and no
automated test suite.

## 1. Request flow

Page requests:

```
GET /...
  → src/index.php                 CSP, config, source registry, router
  → src/router.php                URL → {page, view, script, ids}
  → src/views/layout.php          chrome; includes view and page script
  → src/views/<view>.php          server-rendered HTML and <template> blocks
  → src/js/pages/<script>.js      page behaviour (ES module)
```

API requests:

```
/api/{controller}/{method}[/{id}[/{mid}]]
  → src/.htaccess                 rewrites to api.php?c=...&m=...&id=...&mid=...
  → src/api.php                   whitelists controller, reflects public method
  → src/controllers/{controller}-controller.php
  → src/model/*.php               Doctrine entities
```

Key facts:

- `src/api.php` only allows controllers `jira`, `poll`, `session`,
  `statistics`. Only public methods declared on the concrete controller may be
  called; inherited helpers are blocked.
- Controller files end with `return new ...Controller($entityManager, ...)`.
- Throw `Exception` for validation/domain errors: the API returns HTTP 400 with
  `{"error": "..."}`. A Guzzle `RequestException` becomes HTTP 502.
- API responses are the JSON-encoded return value. `BoolResponse` and
  `NumericResponse` live in `src/controllers/response.php`.
- Session auth is cookie based (`session-token-{sessionId}`) and checked in
  `ControllerBase::verifyToken()` / `tokenProvided()`.
- The page's `data-page`, `data-session-id`, `data-member-id`, and
  `data-join-id` attributes on `<body>` are the bridge from PHP to JS.

## 2. Page and view map

| Page (route) | Functionality | PHP view | Page JS | Backend controller(s) |
| --- | --- | --- | --- | --- |
| Home (`/`) | Create a session (name, card set, private flag) or join by session id. | [`src/views/home.php`](src/views/home.php) | [`src/js/pages/home.js`](src/js/pages/home.js) using [`create-session.js`](src/js/components/create-session.js) and [`join-session.js`](src/js/components/join-session.js) | [`session-controller.php`](src/controllers/session-controller.php) (`create`, `member`) |
| Sessions (`/sessions`) | List active sessions, show private lock, prompt for password, open or join. | [`src/views/sessions.php`](src/views/sessions.php) | [`src/js/pages/sessions.js`](src/js/pages/sessions.js) | [`session-controller.php`](src/controllers/session-controller.php) (`active`, `check`) |
| Join (`/join`, `/join/{id}`) | Join form; checks whether a password is required and supports qualified invite tokens. | [`src/views/join.php`](src/views/join.php) + [`partials/join-form.php`](src/views/partials/join-form.php) | [`src/js/pages/join.js`](src/js/pages/join.js) using [`join-session.js`](src/js/components/join-session.js) | [`session-controller.php`](src/controllers/session-controller.php) (`requiresPassword`, `member`) |
| Master (`/session/{id}`) | Host screen: invite link/QR, start/stop polls, source tabs, live vote cards, team removal, statistics, wipe. | [`src/views/master.php`](src/views/master.php) + [`views/sources/*.php`](src/views/sources/) | [`src/js/pages/master.js`](src/js/pages/master.js) + [`js/plugins/*.js`](src/js/plugins/) | [`poll-controller.php`](src/controllers/poll-controller.php), [`session-controller.php`](src/controllers/session-controller.php), [`statistics-controller.php`](src/controllers/statistics-controller.php), [`jira-controller.php`](src/controllers/jira-controller.php) |
| Member (`/member/{sessionId}/{memberId}`) | Show topic/description and cards; place or retract a vote; leave; detect removal. | [`src/views/member.php`](src/views/member.php) | [`src/js/pages/member.js`](src/js/pages/member.js) | [`poll-controller.php`](src/controllers/poll-controller.php) (`topic`, `vote`), [`session-controller.php`](src/controllers/session-controller.php) (`cardset`, `membercheck`, `member`) |
| Removed (`/removal`) | Static message after a member was removed. | [`src/views/removal.php`](src/views/removal.php) | — | — |
| Not found (`/...`) | Static 404 page, also used for private sessions without a token. | [`src/views/not-found.php`](src/views/not-found.php) | — | — |
| Layout (all pages) | Navbar, dropdowns, cookie notice, loads the page module. | [`src/views/layout.php`](src/views/layout.php) + [`partials/cookie-notice.php`](src/views/partials/cookie-notice.php) | [`src/js/layout.js`](src/js/layout.js) + [`components/cookie-notice.js`](src/js/components/cookie-notice.js) | — |

The home and join pages share the join form: `partials/join-form.php` +
`components/join-session.js`. The master page renders one tab per active
ticketing source; see section 8.

## 3. Change map: open these files first

| If the task is about… | Open |
| --- | --- |
| Create-session form | [`home.php`](src/views/home.php) → [`create-session.js`](src/js/components/create-session.js) → [`session-controller.php`](src/controllers/session-controller.php) `create` |
| Join form, password prompt, invite token | [`partials/join-form.php`](src/views/partials/join-form.php) → [`join-session.js`](src/js/components/join-session.js) → [`session-controller.php`](src/controllers/session-controller.php) `requiresPassword`, `member` |
| Active session list and password dialog | [`sessions.php`](src/views/sessions.php) → [`sessions.js`](src/js/pages/sessions.js) → [`session-controller.php`](src/controllers/session-controller.php) `active`, `check` |
| Master poll start/stop | [`views/sources/default.php`](src/views/sources/default.php) → [`master.js`](src/js/pages/master.js) `setupDefaultPollControls`, `startPoll`, `stopPoll` → [`poll-controller.php`](src/controllers/poll-controller.php) `topic`, `close` |
| Master live cards, team list, member removal | [`master.php`](src/views/master.php) (`#vote-cards`, `#team-list`, `vote-card-template`) → [`master.js`](src/js/pages/master.js) `handlePollResult`, `renderVotes`, `renderTeam`, `removeMember` → [`poll-controller.php`](src/controllers/poll-controller.php) `current`; [`session-controller.php`](src/controllers/session-controller.php) `member` |
| Member cards, voting, leaving | [`member.php`](src/views/member.php) (`member-card-template`) → [`member.js`](src/js/pages/member.js) → [`poll-controller.php`](src/controllers/poll-controller.php) `topic`, `vote`; [`session-controller.php`](src/controllers/session-controller.php) `cardset`, `membercheck`, `member` |
| Statistics table | [`master.php`](src/views/master.php) (`#statistics-panel`) → [`master.js`](src/js/pages/master.js) `fetchStatistics`, `renderStatistics` → [`statistics-controller.php`](src/controllers/statistics-controller.php) `calculate` + [`statistics/*.php`](src/controllers/statistics/) |
| Ticketing tabs and issue panel | [`source-registry.php`](src/views/source-registry.php), [`views/sources/*.php`](src/views/sources/), [`js/plugins/*.js`](src/js/plugins/); JIRA also uses [`jira-controller.php`](src/controllers/jira-controller.php) |
| Invite link and QR code | [`master.php`](src/views/master.php) (`#invite`) → [`master.js`](src/js/pages/master.js) `buildInviteLink`; reads the `session-token-{id}` cookie, no endpoint |
| Wipe session | [`master.php`](src/views/master.php) (`#wipe-session`) → [`master.js`](src/js/pages/master.js) `wipeSessionData` → [`session-controller.php`](src/controllers/session-controller.php) `wipe` |
| Navbar, dropdowns, cookie notice | [`layout.php`](src/views/layout.php), [`layout.js`](src/js/layout.js), [`partials/cookie-notice.php`](src/views/partials/cookie-notice.php), [`cookie-notice.js`](src/js/components/cookie-notice.js) |
| URL → page/view/script mapping | [`router.php`](src/router.php) and [`index.php`](src/index.php) |
| API dispatch, error handling, auth | [`api.php`](src/api.php), [`bootstrap.php`](src/bootstrap.php), [`response.php`](src/controllers/response.php) |

## 4. API map

All paths below are relative to `/api/`. `{id}` is the session id; `{mid}` is
the member id.

| Endpoint | Methods | Handler | Current caller |
| --- | --- | --- | --- |
| `/session/active` | GET | `SessionController::active` | `sessions.js` |
| `/session/create` | POST (JSON) | `create` | `create-session.js` |
| `/session/member/{id}[/{mid}]` | PUT (add), DELETE (remove) | `member` | `join-session.js`, `master.js`, `member.js` |
| `/session/requiresPassword/{id}` | GET | `requiresPassword` | `join-session.js`, `master.js` |
| `/session/membercheck/{id}/{mid}` | GET | `membercheck` | `member.js` |
| `/session/check/{id}` | POST (JSON password) | `check` | `sessions.js` |
| `/session/cardset/{id}` | GET | `cardset` | `member.js` |
| `/session/cardsets` | GET | `cardsets` | API consumers; card sets are server-rendered on the home page |
| `/session/wipe/{id}` | POST | `wipe` | `master.js` |
| `/poll/topic/{id}` | GET (with `?last=`), POST (JSON) | `PollController::topic` | `member.js`, `master.js` |
| `/poll/vote/{id}/{mid}` | POST, DELETE | `vote` | `member.js` |
| `/poll/current/{id}` | GET (with `?last=`) | `current` | `master.js` |
| `/poll/close/{id}` | POST | `close` | `master.js` |
| `/statistics/calculate/{id}` | GET | `StatisticsController::calculate` | `master.js` |
| `/jira/getIssues` | POST (form data) | `JiraController::getIssues` | `plugins/jira.js` |

Notes:

- `poll/current` and `poll/topic` compare `?last=<timestamp>` against the
  session timestamp and return `{"unchanged": true}` when nothing changed.
- `session/member` accepts `?token=...` for qualified invite links and a JSON
  `password` for private sessions. `session/create` and `poll/topic` read JSON;
  `jira/getIssues` reads form fields (`base_url`, `project`, `jql`,
  `username`, `password`).
- Removing a member re-evaluates and possibly closes the current poll. Poll
  evaluation is shared in
  [`session-evaluation.php`](src/controllers/session-evaluation.php).

## 5. Backend support files

| File | Role |
| --- | --- |
| [`src/bootstrap.php`](src/bootstrap.php) | Autoload, config, Doctrine `EntityManager`, `ControllerBase` (entity lookup, JSON input, save helpers, HMAC token creation/verification, cookies). |
| [`src/api.php`](src/api.php) | API entrypoint: controller whitelist, method reflection, JSON response, error mapping. |
| [`src/router.php`](src/router.php) | `scrum_resolve_route()`: path → page, view, script, title, ids, status. |
| [`src/controllers/response.php`](src/controllers/response.php) | `BoolResponse`, `NumericResponse`. |
| [`src/controllers/session-evaluation.php`](src/controllers/session-evaluation.php) | `SessionEvaluation::evaluatePoll()` and `highlightVotes()` (average, consensus, min/max highlighting). |
| [`src/controllers/user-vote.php`](src/controllers/user-vote.php) | `UserVote` shape used by the master poll response. |
| [`src/controllers/card-frequency.php`](src/controllers/card-frequency.php) | `CardFrequency` helper used for highlight/consensus calculation. |
| [`src/controllers/statistic.php`](src/controllers/statistic.php) | `IStatistic` interface and `Statistic` result object. |

## 6. Models (Doctrine entities)

| Entity | File | Relationships / notes |
| --- | --- | --- |
| `Session` | [`src/model/session.php`](src/model/session.php) | Has members, polls, current poll; name, private flag, token, card set index (or `CUSTOM_CARD_SET` = -1 for the comma separated `customDeck`), last action timestamp. `date_idx` on `lastAction`. |
| `Member` | [`src/model/member.php`](src/model/member.php) | Belongs to a session; has votes. |
| `Poll` | [`src/model/poll.php`](src/model/poll.php) | Belongs to a session; topic, description, URL, start/end time, result average, consensus, votes. |
| `Vote` | [`src/model/vote.php`](src/model/vote.php) | Belongs to a poll and member; value is the card label (string, max 8 characters), `highlighted` flag. |

Entity model diagram: [`src/model/EntityModel.png`](src/model/EntityModel.png).

## 7. Frontend shared modules

| Module | Role |
| --- | --- |
| [`src/js/lib/api.js`](src/js/lib/api.js) | `get`, `post`, `put`, `deleteRequest`, `postForm`; throws `Error` with `.status` and `.data`. Prefer these over raw `fetch`. |
| [`src/js/lib/dom.js`](src/js/lib/dom.js) | `$`, `$$`, `setText`, `setHidden`, `toggleClass`, `cloneTemplate`, `decodeEntities`, `safeUrl`. |
| [`src/js/lib/polling.js`](src/js/lib/polling.js) | `createPoller({ interval, request, onResult, onError })`; adaptive backoff and slower polling when the tab is unfocused. |
| [`src/js/lib/markdown.js`](src/js/lib/markdown.js) | Showdown + DOMPurify: `renderMarkdown`, `renderJiraMarkup`, `setSafeHtml`. |
| [`src/js/lib/format.js`](src/js/lib/format.js) | `formatClock`, `formatDate`, `debounce`. |
| [`src/js/lib/cookies.js`](src/js/lib/cookies.js) | `getCookie(name)`. |
| [`src/js/lib/j2m.js`](src/js/lib/j2m.js) | JIRA markup → Markdown conversion. |
| [`src/js/plugins/registry.js`](src/js/plugins/registry.js) | `registerSource(id, init)` and `initSources(masterFacade)` for master source panels. |
| [`src/js/vendor/showdown.min.js`](src/js/vendor/showdown.min.js) | Global Markdown renderer, loaded by `layout.php`. |
| [`src/js/vendor/purify.min.js`](src/js/vendor/purify.min.js) | Global DOMPurify sanitizer, loaded by `layout.php`. |

UI contract used across views and page modules:

- IDs identify single nodes (`#member-topic`, `#session-list`).
- `data-role="..."` marks values the JS reads/writes.
- `data-action="..."` marks clickable actions.
- Repeating markup lives in `<template id="...">` and is cloned with
  `cloneTemplate()`. Page JS modules export an `initX()` function and bootstrap
  themselves at the bottom of the file.

## 8. Ticketing plugins (master source tabs)

| Source id | PHP view | JS module | Backend |
| --- | --- | --- | --- |
| `default` | [`views/sources/default.php`](src/views/sources/default.php) | — (wired directly in `master.js`) | `poll-controller.php` |
| `jira` | [`views/sources/jira.php`](src/views/sources/jira.php) | [`js/plugins/jira.js`](src/js/plugins/jira.js) | [`jira-controller.php`](src/controllers/jira-controller.php) |
| `github` | [`views/sources/github.php`](src/views/sources/github.php) | [`js/plugins/github.js`](src/js/plugins/github.js) | Direct GitHub REST API from the browser |
| `gitlab` | [`views/sources/gitlab.php`](src/views/sources/gitlab.php) | [`js/plugins/gitlab.js`](src/js/plugins/gitlab.js) | Direct GitLab REST API from the browser |
| `add` | [`views/sources/add.php`](src/views/sources/add.php) | — | — |

How source tabs are assembled:

1. [`src/views/source-registry.php`](src/views/source-registry.php) defines the
   fixed registry and resolves configured names with `scrum_active_sources()`.
2. `src/index.php` includes the registry, computes `$pluginScripts`, and
   `layout.php` loads them as modules.
3. `master.php` renders one tab and one panel per active source.
4. Each JS plugin calls `registerSource('<id>', ({ root, master }) => { ... })`;
   `master.js` calls `initSources()` with a facade exposing `sessionId`,
   `startPoll`, `stopPoll`, `showError`.
5. Enable a plugin by id in `$plugins` in `src/config.php`
   (see `src/sample-config.php`). The PHP view/script names are never derived
   from user input.

## 9. Statistics plugins

`StatisticsController::calculate()` auto-loads every PHP file in
[`src/controllers/statistics/`](src/controllers/statistics/) and expects each
file to return an `IStatistic` instance.

| Statistic class | File | Type |
| --- | --- | --- |
| `AverageAttempts` | [`statistics/AverageAttempts.php`](src/controllers/statistics/AverageAttempts.php) | numeric |
| `DiscussionTime` | [`statistics/DiscussionTime.php`](src/controllers/statistics/DiscussionTime.php) | time |
| `EstimationProphet` | [`statistics/EstimationProphet.php`](src/controllers/statistics/EstimationProphet.php) | nominal |
| `EstimationTime` | [`statistics/EstimationTime.php`](src/controllers/statistics/EstimationTime.php) | time |
| `PollCount` | [`statistics/PollCount.php`](src/controllers/statistics/PollCount.php) | numeric |

Add one from `src/controllers/statistics/` with
`bash generate-plugin.sh PluginName` (the script writes into the current
directory). Keep the class comment, implement `getType()` and
`evaluate($session)`, and return `new PluginName()` at the end. The master
statistics table links each row to the plugin source file, so file names are
part of the UI contract.

## 10. Configuration and runtime

| File | Purpose |
| --- | --- |
| [`src/sample-config.php`](src/sample-config.php) | Tracked config template: `$token_salt`, `$conn`, `$host`, `$cardSets`, `$src`, `$plugins`, `$jiraConfiguration`, `$layout_switch`. |
| `src/config.php` | Runtime config, ignored by git. Docker copies the sample on build; local setups create it from the sample. |
| [`Dockerfile`](Dockerfile) | PHP 8.6 + Apache, document root `/var/www/html/src`, enables rewrite, installs Composer and PDO MySQL. |
| [`docker-compose.yml`](docker-compose.yml) | App on port `8001`, MySQL 8.0.33 on `3306`, phpMyAdmin on `8000`. |
| [`entrypoint.sh`](entrypoint.sh) | Waits for MySQL, then first-run `composer install`, Doctrine proxy generation, and schema creation. |
| [`cli-config.php`](cli-config.php) | Doctrine CLI bootstrap. |

Card sets are configured in `$cardSets`; a session references one by index or
carries a custom deck (`customDeck`, sentinel index `CUSTOM_CARD_SET` = -1).
The session card set determines valid vote values; invalid values are rejected
by `poll-controller.php`.

## 11. Development environment

Develop and verify inside WSL, not on the Windows host. PHP and Docker are
installed in WSL and are not available from PowerShell.

Translate the Windows repo path by prefixing `/mnt/`, lowercasing the drive
letter, dropping the colon, and replacing backslashes with forward slashes:
`C:\Development\scrumonline` becomes `/mnt/c/Development/scrumonline`.

Interactive shell:

```bash
wsl
cd /mnt/c/Development/scrumonline
```

One-off command from Windows:

```bash
wsl -e bash -lc "cd /mnt/c/Development/scrumonline && php -l src/views/master.php"
```

If the tooling is in another distro, list distros with `wsl -l -v` and pass
`-d <distro>`. Docker also runs inside WSL; use `docker` / `docker compose`
there, not from Windows.

Local Docker run:

```bash
wsl -e bash -lc "cd /mnt/c/Development/scrumonline && docker compose up --build"
```

Open `http://localhost:8001`; phpMyAdmin is at `http://localhost:8000`.
Do not install PHP, Node, or Docker on Windows just to verify a change, and
keep Windows paths (`C:\...`) out of commands that run inside WSL.

The local dev database and its Docker volumes are disposable: do not back up
or restore dev data around rebuilds, container recreation or `docker compose
down -v`, and do not spend effort preserving sessions or votes. The entrypoint
re-creates the schema on a fresh database, so dev data may come and go without
notice.

## 12. File and coding conventions

- Tracked files use LF line endings, enforced by `.gitattributes`. Never commit
  CRLF: a surviving `\r` becomes part of the token inside the container, which
  previously broke `entrypoint.sh` under `/bin/sh` (`[ "0\r" -eq 0 ]` reports
  "Illegal number"). `.bat` and `.cmd` files are the only exceptions and keep
  CRLF for `cmd.exe`.
- Every PHP view starts with `<?php defined('SCRUMONLINE') || exit; ?>`.
- Do not commit `src/config.php`, `vendor/`, `node_modules/`, `*.lock`
  (except `composer.lock`), or `proxies/`.
- A new page needs a route in `src/router.php` with `page`, `view`, `script`,
  `title`, ids, and `status`, plus a view in `src/views/` and a page module in
  `src/js/pages/`. The layout loads `/js/pages/<script>` automatically.
- A new API endpoint is a public method on an existing whitelisted controller;
  add a new controller to `$allowedControllers` in `src/api.php`.
- Use `src/js/lib/api.js` and `src/js/lib/dom.js` instead of duplicating fetch
  and DOM helpers. Use `setSafeHtml()` only with markdown/DOMPurify output.
- Preserve the `data-role` / `data-action` / `<template>` contract when moving
  markup between PHP and JS.
- Do not trust plugin/ticketing ids from request data: source views and scripts
  come from `src/views/source-registry.php`.

## 13. Commit conventions

This repository follows [Conventional Commits](https://www.conventionalcommits.org/).
Every commit message uses:

```
<type>(<scope>): <subject>

<body>

<footer>
```

- **Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`,
  `ci`, `chore`, `revert`
- **Scope** is optional, but use it when it narrows the change:
  `fix(docker)`, `docs(api)`, `chore(composer)`
- **Subject**: imperative mood ("add", not "added"), lowercase, no trailing
  period, 72 characters max
- **Body**: explain *what* and *why*, not *how* — the diff already shows how.
  Wrap at 72 characters
- **Footer**: `BREAKING CHANGE: <description>` for incompatible changes;
  reference issues with `Refs: #123`

Examples from this history:

```
feat: upgrade all dependencies
fix(docker): keep the database gate schema-free and TLS-agnostic
feat(frontend): add master polling and statistics
```

Keep one logical change per commit. Do not mix formatting churn or dependency
bumps with behavioural changes.

## 14. Verification and reference docs

There is no automated test suite. For a change:

1. Lint every changed PHP file inside WSL:
   `php -l <file>` (repeat or loop over the changed files).
2. Start the stack with `docker compose up --build` and exercise the affected
   page/API flow at `http://localhost:8001`; watch the browser console and
   network tab for module or API errors.
3. For API changes, check the success path and the error path (HTTP 400/403/502
   and the `{error}` body).

Reference documentation:

- [Developer documentation](doc/Developer-Documentation.md)
- [OpenAPI/Swagger specification](doc/swagger.yaml)
- [Deployment guide](doc/Deployment.md)
- [Cookie and token model](doc/Cookies.md)
- [JIRA integration](doc/Jira.md)
- [Statistics plugin notes](src/controllers/statistics/README.md)
- [Project README](README.md)
