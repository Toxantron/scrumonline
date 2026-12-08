# Migration Task 24 — Documentation

**Depends on:** Task 23
**Modify:** `AGENTS.md`, `doc/Developer-Documentation.md`,
`doc/Deployment-Apache.md`
**Read first:** `AGENTS.md`, `doc/Developer-Documentation.md`,
`doc/Deployment-Apache.md`, `src/views/source-registry.php`,
`src/js/plugins/registry.js`, `src/js/plugins/jira.js`

## Goal

Document the new frontend so the next developer can extend it without reading
the migration plan.

## Do

### 1. `AGENTS.md`

- Change the frontend description from AngularJS to
  "server-rendered PHP views plus vanilla JavaScript ES modules".
- Update **Technologies Used**:
  - remove AngularJS 1.6 and jQuery
  - mention Bootstrap 3 CSS, vanilla ES modules, vendored Showdown and
    DOMPurify, and "no frontend build step"
  - correct the PHP and MySQL versions to the ones in `composer.json` and
    `docker-compose.yml` (`PHP 8.6`, `MySQL 8.0`)
- Update **Architecture**:
  - PHP router -> server-rendered views -> page ES modules
  - the REST API and database are unchanged
- Remove the old "AngularJS 1.6 to Angular 14+" migration statement.
- Replace the outdated migration paragraph with a short reference to
  `MigrationPlan.md` and the `MigrationTask-*.md` files.
- Keep the rest of the document, including the commit and file conventions.

### 2. `doc/Developer-Documentation.md`

Replace the AngularJS ticketing plugin section with the new structure:

1. Add a view in `src/views/sources/<id>.php`:
   - start with `<?php defined('SCRUMONLINE') || exit; ?>`
   - use a fixed root element or fixed IDs for the panel
   - keep Bootstrap classes
2. Add `src/js/plugins/<id>.js`:
   ```js
   import { registerSource } from './registry.js';
   import { api } from '../lib/api.js';
   import { setText } from '../lib/dom.js';

   registerSource('myplugin', ({ root, master }) => {
     const form = root.querySelector('#myplugin-form');
     if (!form) return;

     form.addEventListener('submit', async (event) => {
       event.preventDefault();
       const topic = root.querySelector('#myplugin-topic').value;
       master.startPoll(topic, '', '');
     });
   });
   ```
3. Add an entry to `src/views/source-registry.php` with `id`, `name`, `view`,
   and `script`.
4. Add the plugin display name to `$plugins` in `config.php`.

Document the `master` facade:

- `sessionId`
- `startPoll(topic, description, url)`
- `stopPoll()`
- `showError(message)`

Document the shared helpers:

- `api` (`get`, `post`, `put`, `delete`, `postForm`)
- `setText`, `setHidden`, `toggleClass`, `cloneTemplate`, `decodeEntities`,
  `safeUrl`
- `renderMarkdown`, `renderJiraMarkup`, `setSafeHtml`
- `createPoller`

State that the old `feedback` / `completed` hook is not ported and is not
needed by the configured plugins.

Do not document migration step numbers or history.

### 3. `doc/Deployment-Apache.md`

Find the comment about the "angular HTML mode rewrite" and replace it with a
neutral wording such as "The HTML5 route rewrite must be in the directory tag".
Do not change the actual rewrite rules.

### 4. Search for stale references

```bash
grep -R "Angular\|angular\|ng-\|jQuery\|jquery\|\$http\|ngInclude\|scrum\.sources" \
  AGENTS.md README.md doc
```

Update every obsolete reference. Do not rewrite the README.

## Acceptance

- No documentation claims the frontend is AngularJS.
- A developer can add a ticketing plugin using the four steps above.
- The documented plugin API matches `src/js/plugins/registry.js`.
- No migration history or step numbers are added.
- `doc/Deployment-Apache.md` no longer calls the route rewrite an Angular
  feature.

## Verify

Re-run the grep command. Review the rendered Markdown. Confirm the code example
inside the docs imports files that actually exist.

## Commit

```text
docs: describe vanilla frontend architecture
```
