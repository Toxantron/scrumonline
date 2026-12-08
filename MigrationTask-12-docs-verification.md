# Migration Task 12 — Documentation and final verification

**Depends on:** Tasks 06, 07, 08, 09, 10, 11
**Modify:** `AGENTS.md`, `doc/Developer-Documentation.md`,
`doc/Deployment-Apache.md`; if verification fails, fix only the responsible new
frontend file
**Read first:** `MigrationPlan.md`, `AGENTS.md`,
`doc/Developer-Documentation.md`, `doc/Deployment-Apache.md`,
`src/views/source-registry.php`, `src/js/plugins/registry.js`,
`src/js/plugins/jira.js`

## Goal

Document the new frontend and prove the migration is complete without task
history.

## Key implementation notes

**`AGENTS.md`**

- Overview: server-rendered PHP views plus vanilla JavaScript ES modules.
- Technologies: remove AngularJS/jQuery; list Bootstrap 3 CSS, vanilla ES
  modules, vendored Showdown/DOMPurify, no build step; PHP `^8.6`, MySQL
  `8.0.33` (match `composer.json`/`docker-compose.yml`).
- Architecture: PHP router -> views -> page modules; REST API/database
  unchanged.
- Remove the old Angular migration statement/paragraph; reference
  `MigrationPlan.md` and `MigrationTask-*.md` briefly.
- Keep commit/file conventions unchanged.

**`doc/Developer-Documentation.md`**

Replace the Angular ticketing section with:

1. Add `src/views/sources/<id>.php` (guard, fixed root/IDs, Bootstrap classes).
2. Add `src/js/plugins/<id>.js` using
   `registerSource('<id>', ({ root, master }) => { ... })`; minimal example
   importing `./registry.js`, `../lib/api.js`, and a DOM helper.
3. Add `id`, `name`, `view`, `script` to `src/views/source-registry.php`.
4. Add the display name to `$plugins` in `config.php`.

Document the `master` facade (`sessionId`, `startPoll(topic, description, url)`,
`stopPoll()`, `showError(message)`) and helpers (`api`, `setText`, `setHidden`,
`toggleClass`, `cloneTemplate`, `decodeEntities`, `safeUrl`, `renderMarkdown`,
`renderJiraMarkup`, `setSafeHtml`, `createPoller`). State that
`feedback`/`completed` is not ported. No task numbers or migration history.

**`doc/Deployment-Apache.md`**

Replace the "angular HTML mode rewrite" comment with neutral wording such as
"The HTML5 route rewrite must be in the directory tag"; keep the rewrite rules.

**Stale references**

Grep `AGENTS.md README.md doc` for
`Angular|angular|ng-|jQuery|jquery|\$http|ngInclude|scrum\.sources`; update
obsolete hits. Do not rewrite the README.

**Final verification**

Run the **Definition of done** and **Verification commands** in
`MigrationPlan.md`: route/status checks, CSP, master/member matrix, all configured
source panels, security greps, and browser console/Network checks.

If a check fails, fix only the responsible new frontend file and commit it
separately as `fix(frontend): ...`. Never change backend/API/database. Before the
documentation commit, confirm `git status` contains only documentation changes.

## Acceptance

- Docs no longer claim AngularJS/jQuery.
- A developer can add a plugin with the four steps.
- Facade/helper docs match code; no task history.
- Deployment doc no longer calls the rewrite Angular.
- Every plan definition-of-done item passes; no legacy/CDN script is served.

## Verify

```bash
grep -R "Angular\|angular\|ng-\|jQuery\|jquery\|\$http\|ngInclude\|scrum\.sources" \
  AGENTS.md README.md doc
find src -name "*.php" -print0 | xargs -0 -n1 php -l
curl -sI http://localhost:8001/ | grep -i '^content-security-policy:'
```

Review rendered Markdown; ensure the example imports exist and the steps match
`src/views/source-registry.php` and `src/js/plugins/registry.js`.

## Commit

```text
docs: describe vanilla frontend architecture
```
