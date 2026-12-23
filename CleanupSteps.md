# Clean-up Steps

Tracking document for the repository clean-up after the PHP 8.6 / vanilla JS
migration. **Done** items are implemented and verified; **follow-up** items are
proposals that have not been started.

## Done

### Deployment is Docker only

- Rewrote `doc/Deployment.md` around `docker compose`: quick start, `.env`
  reference, service/URL table, configuration guidance, common operations and
  Doctrine CLI usage.
- Deleted `doc/Deployment-Apache.md` and `doc/Deployment-Nginx.md` (bare-metal
  guides with stale "PHP >= 7.1" requirements).
- `README.md`: removed the reference to the external `chrisns/scrumonline`
  docker image; the quick start now uses `docker compose up --build -d` and
  documents first-run behaviour and the phpMyAdmin URL.

### Composer is fetched in the image, not vendored

- Deleted the 2 MB `bin/composer` phar.
- The Dockerfile already fetches Composer from getcomposer.org at build time,
  so no fetch change was needed.

### Card sets stripped down

- `src/sample-config.php`: the 12 sample sets are reduced to 6 - standard
  fibonacci-like series, classic fibonacci, T-shirt sizes, plus three demo
  variants of the standard series with `?`, a coffee cup and a shrug.
- A comment notes that custom decks at session creation are the normal path
  and the config list is mainly for on-prem deployments that want fixed
  defaults.
- `src/views/home.php`: removed the "?" link to `sample-config.php` on GitHub
  (its line anchor was already stale).
- `doc/Poker-Tutorial.md`: the "open a pull request for a new card set" hint
  now points to the Custom cards option.

### Bug fixes found during verification

- The shrug demo card used `&#F937;`, an invalid entity (missing `x`) in the
  Unicode Private Use Area - it rendered as literal text. Replaced with a
  literal emoji, which also fits the 8 character card value limit
  (`&#129335;` would be 9 characters).
- Voting with an emoji card failed with `SQLSTATE[1366] Incorrect string
  value`: tables were created as `utf8mb3` and the PDO connection declared no
  charset. The ASCII entity cards (`&#9749;`) had masked this because they are
  stored as plain text. Added `'charset' => 'utf8mb4'` to `$conn` in
  `src/sample-config.php` and to the Dockerfile's appended connection config,
  converted the dev database tables, and documented the one-time conversion
  for existing databases in `doc/Deployment.md`. This also fixes custom decks
  with emoji and non-ASCII member names.

### Verification

- `php -l` on changed PHP files, inside WSL.
- `docker compose up --build`; the home page renders all six sets including
  the coffee cup and shrug cards.
- End-to-end: shrug vote returns HTTP 200, the value round-trips as U+1F937,
  the poll closes with consensus; an emoji custom deck can be created; a
  fibonacci regression vote works.
- Test sessions were removed from the dev database afterwards.
- Note: existing sessions that reference removed or reordered card set indices
  show different or no cards; a fresh database or re-picking the set is the
  remedy (documented in `doc/Deployment.md`).

### Dead weight and migration leftovers

- Removed the `ng-class="{'has-error': ...}"` AngularJS remnants from
  `src/views/home.php` and `src/views/partials/join-form.php`; validation is
  handled by the vanilla JS modules since the migration.
- Deleted the never-loaded `bootstrap.css`, `bootstrap.css.map`,
  `bootstrap-theme.css`, `bootstrap-theme.css.map` and
  `bootstrap-theme.min.css`, plus the redundant `normalize.css` (normalize
  v3.0.3 is already bundled inside `bootstrap.min.css`) and its `<link>` in
  `src/views/layout.php`.
- Deleted `compatibility_check.php` (PHP 8.1 migration artifact, the stack
  runs 8.6), its AGENTS.md row, and the empty untracked `tests/` directory.
  A smoke-test suite stays a future option (no PHPUnit in `composer.json`).
- Deleted `.vscode/launch.json` (listens for XDebug, but the image ships no
  XDebug).
- Deleted the orphaned `build.sh`; the Dockerfile and `entrypoint.sh` handle
  dependencies.

### Verification

- `php -l` on the changed PHP views, inside WSL.
- `docker compose up --build`; home and master pages render, the remaining
  stylesheets (`bootstrap.min.css`, `main.css`, `scrumonline.css`) load and
  `normalize.css` is no longer referenced.
- End-to-end: session created, member joined, poll started, vote placed and
  the value round-trips through `poll/current`; test session removed
  afterwards.

### Docker hardening

- `Dockerfile`: dropped the unused `mysqli` and `pcntl` extensions (Doctrine
  uses `pdo_mysql`, nothing in `src/` needs the other two) for a smaller
  image with fewer CVEs.
- `composer.lock` is committed now (`.gitignore` already whitelisted it). The
  Dockerfile copies `composer.json` + `composer.lock` before `composer
  install`, so builds resolve from the lock (reproducible) and the dependency
  layer stays cached when only sources change.
- `entrypoint.sh`: the first-run check tested the unsubstituted template
  placeholder `CONTAINER_ALREADY_STARTED_PLACEHOLDER`, so every fresh
  container re-ran `composer install`, proxy generation and schema creation;
  `orm:schema-tool:create` failed against an existing schema and the error
  was swallowed. Initialization is now gated on the real `sessions` table and
  the script runs under `set -e`, so failures surface instead of hiding
  behind a broken app.
- `docker-compose.yml`: dropped the obsolete `version: "3"` (Compose warned
  on every command), pinned phpMyAdmin to `5.2.3` instead of `latest`, and
  bound the MySQL and phpMyAdmin ports to `127.0.0.1` so neither service is
  reachable from the network.
- Added an `app-config` volume mounted at `/etc/scrumonline`: a `config.php`
  placed there overrides the image-built configuration on every start, so
  on-prem customizations survive image rebuilds without a re-bake. The
  entrypoint applies it; `doc/Deployment.md` documents the workflow.

### Verification

- `docker compose build` installs dependencies from the committed lock file;
  `php -m` in the image shows `pdo_mysql` but no `mysqli`/`pcntl`.
- `docker compose up -d` on a fresh database runs the full initialization and
  creates the schema; a subsequent container start logs `Database schema
  already present. Skipping initialization.` instead of re-running the setup.
  Compose no longer emits the obsolete `version` warning.
- `docker compose ps` shows the `127.0.0.1:3306` and `127.0.0.1:8000`
  bindings; phpMyAdmin 5.2.3 responds on port 8000.
- End-to-end: session created, member joined, poll started, an invalid vote
  was rejected with HTTP 400, a valid vote round-tripped through
  `poll/current` with consensus, and the test session was wiped afterwards.
- A `config.php` override placed in the `app-config` volume survived a
  container recreation and was applied by the entrypoint (`Using
  configuration from the config volume.`); removing it restored the
  image-built configuration.

### API and docs drift (`doc/swagger.yaml` vs. code)

- The `/session/create` response is declared as `NumericResponse`
  (`{"value": id}`) instead of a `Session` object, matching the endpoint.
- `/session/wipe/{id}` is documented as POST, matching the client call.
- `/jira/getIssues` is documented as POST with form data instead of GET.
- The `/session/check/{id}` request body property is named `password`
  (was `path`).
- `Session.membercount` is renamed to `memberCount`, the key the endpoint
  actually returns.
- The `PollResponse` and `TopicResponse` responses are declared as single
  objects; both endpoints return an object, not an array.
- Removed the hardcoded `host: www.scrumpoker.online`, so the spec resolves
  against any deployment.
- Added `.github/workflows/swagger-lint.yml`: a CI job that validates the
  spec with the Redocly CLI (minimal ruleset - the legacy Swagger 2.0
  document with cookie auth does not fit the recommended style rules)
  whenever the spec or the workflow changes.
- Fixed a startup bug found during verification: the Doctrine proxy classes
  live in the container filesystem but were only generated during the
  first-run schema creation, so a container recreated against an existing
  database (e.g. `docker compose up --build`) missed them and every session
  lookup died with a fatal proxy error. `entrypoint.sh` now regenerates the
  proxies on every start.

### Verification

- The updated spec passes the exact CI command
  (`npx @redocly/cli@2 lint --extends=minimal doc/swagger.yaml`) inside a
  Node 22 container.
- `docker compose up -d --build` recreates the app container against the
  existing database; the entrypoint regenerates the proxies and the app
  starts.
- End-to-end: session created (`{"value": id}`), member joined, poll
  started, vote placed and round-tripped through `poll/current`;
  `poll/current` and `poll/topic` return single objects, `session/active`
  reports `memberCount`, `session/check` accepts the `password` property,
  `jira/getIssues` dispatches as POST (invalid URL -> 400) and both test
  sessions were wiped via POST.

### Docs and config

- `AGENTS.md`: the model rows describe the shipped custom deck support - the
  `Vote` row says the value is the card label (not a card-set index) and the
  `Session` row mentions `customDeck` and the `CUSTOM_CARD_SET` sentinel; the
  card set note in the configuration section matches.
- `doc/adr/custom-card-decks.md`: steps 1, 2 and 5 are marked done - the
  feature shipped (PR #173) and the step-5 doc pass was the `AGENTS.md` fix
  above; `doc/Developer-Documentation.md` has no card set section, so there
  was nothing to amend there.
- `README.md`: removed the dead Gitter badge and the discontinued demo link
  (scrumpoker.online is shut down and the domain is for sale), replaced the
  Redmine-plugin YouTube demo reference with the current JIRA/GitHub/GitLab
  plugins and dropped the statistics tab from the roadmap (it shipped).
- The docs base (`$src`) is empty by default now and every external docs link
  is conditional: the cookie notice "Learn more" link, the statistics plugin
  source links (including the `master.js` row rendering and the "Want more?"
  footer) disappear when no docs base is configured, so on-prem forks no
  longer get wrong targets or 404s. This also fixes the cookie notice, which
  previously joined `$src` with `doc/Cookies.md` without a slash. Setting
  `$src` in `config.php` re-enables the links. The fork banner is untouched:
  it is switched by `enable_fork_banner` and points at the upstream repository
  by design.
- `.env` is no longer tracked: `.env.example` is the committed template and
  `.env` is gitignored; the README and `doc/Deployment.md` document the copy
  step.

### Verification

- `php -l` on the changed PHP files and `node --check` on `master.js` (via a
  `node:22-slim` container), inside WSL.
- `docker compose up --build`; the entrypoint skips schema creation on the
  existing database and regenerates the proxies.
- End-to-end: session created on a configured set, member joined, poll
  started, an invalid vote rejected with HTTP 400, a valid vote round-tripped
  through `poll/current` (closed with consensus) and a vote on the completed
  poll rejected; the same flow on a custom deck (`S,M,L,XL`, vote `L`, the
  cardset endpoint resolves the deck); both test sessions wiped afterwards.
- With the empty default `$src` the home and master pages render without the
  external links (`data-source-url` empty, no "Learn more"/"Want more?");
  with a `$src` override the cookie notice and statistics links point at the
  configured base and disappear again after the override is removed.

## Follow-up ideas

### Frontend

- [ ] `create-session.js`, `join-session.js` and `sessions.js` use raw `fetch`
  instead of `src/js/lib/api.js` (the AGENTS.md convention with its
  `.status`/`.data` error shape) - migrate for consistent error handling.
- [ ] Bootstrap 3 + glyphicons are EOL; a modern-CSS pass would remove the
  theme leftovers and the `ng-*` era entirely. Bigger effort, plan separately.
