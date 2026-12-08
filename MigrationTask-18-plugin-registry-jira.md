# Migration Task 18 — Plugin registry and JIRA plugin

**Depends on:** Task 03, Task 04, Task 07, Task 09, Task 13
**Create:** `src/js/plugins/registry.js`, `src/js/plugins/jira.js`
**Read first:** `src/js/jira-plugin.js`, `src/views/sources/jira.php`,
`src/views/master.php`, `src/js/lib/api.js`, `src/js/lib/dom.js`,
`src/js/lib/markdown.js`, `src/js/lib/format.js`

## Goal

Give ticketing panels a small registration API and port the JIRA panel to it.

## Part A — `src/js/plugins/registry.js`

```js
const initializers = new Map();

export function registerSource(id, init) {
  initializers.set(id, init);
}

export function initSources(master) {
  document
    .querySelectorAll('.source-panel[data-source-id]')
    .forEach((root) => {
      const init = initializers.get(root.dataset.sourceId);
      if (!init) return;
      try {
        init({ root, master });
      } catch (error) {
        console.error(
          `Failed to initialise source ${root.dataset.sourceId}`,
          error
        );
      }
    });
}
```

The `master` facade passed to plugins provides:

- `sessionId`
- `startPoll(topic, description, url)`
- `stopPoll()`
- `showError(message)`

Do not implement the old `feedback` / `completed` hook. No configured plugin
uses it.

## Part B — `src/js/plugins/jira.js`

Implement `registerSource('jira', ({ root, master }) => { ... })`:

1. Cache elements with `root.querySelector('#...')`. If a required element is
   missing, return.
2. State: `issues = []`, `selected = null`, `baseUrl = ''`.
3. `showError(message)` writes to `#jira-error` and toggles `hidden`.
4. `loadIssues()` (async):

   - read and trim base URL, project, username, JQL; read password
   - require base URL and project; show an error otherwise
   - `api.postForm('/api/jira/getIssues', { base_url, username, password, project, jql })`
   - if the response has no `issues` array, throw with `response.error` or a
     fallback message
   - map each issue to include
     `renderedDescription = renderJiraMarkup(issue.fields?.description || '')`
   - set `selected = issues[0] ?? null`
   - store `baseUrl = base_url.replace(/\/+$/, '')`
   - hide `#jira-config`, show `#jira-loaded`, render the list and detail
   - on error, show `#jira-error` and keep the config visible

5. `renderIssues()`:

   - clear `#jira-issues`
   - for each issue, create `<a class="selectable list-group-item">` with text
     `${key}: ${summary}`
   - set `href="#"`, prevent default on click
   - on click: set `selected`, re-render list and detail, toggle `.active`
   - hide `#jira-issue` if no issue is selected

6. `renderSelected()`:

   - if no selected issue, hide `#jira-issue` and stop
   - show `#jira-issue`
   - avatar: `safeUrl(fields.creator?.avatarUrls?.['48x48'] ?? '', '')`;
     hide the image and remove `src` if empty
   - key link `href`: `safeUrl(`${baseUrl}/browse/${encodeURIComponent(key)}`)`;
     set `#jira-key` text to `key`
   - `#jira-summary` text, `#jira-creator` display name, and
     `#jira-created` `formatDate(fields.created)`
   - `setSafeHtml(#jira-description, selected.renderedDescription)`

7. Wire:

   - `#jira-form` submit: prevent default, `loadIssues()`
   - `#jira-reload`: show config, hide loaded, hide issue, clear error
   - `#jira-start`: if an issue is selected,
     `master.startPoll(`${key} ${summary}`, renderedDescription, `${baseUrl}/browse/${key}`)`
   - `#jira-stop`: `master.stopPoll()`

Use the shared helpers. Do not use `alert()`.

## Acceptance

- Plugin modules can register an initializer by source id.
- `initSources` only initializes panels that exist.
- An error in one plugin does not prevent other plugins from initializing.
- JIRA loads issues from a valid server.
- Descriptions are converted from JIRA markup and sanitized.
- Selecting an issue updates the detail panel.
- Start/stop call the master facade.
- Errors appear in the JIRA panel.

## Verify

After Task 20 and 21 are complete, open a master page with `?new=1`, switch to
the JIRA tab, and load issues from a test JIRA instance. Check the console.

## Commit

```text
feat(frontend): add plugin registry and jira plugin
```
