# Migration Task 08 — Plugin registry and JIRA plugin

**Depends on:** Tasks 01, 04, 05
**Create:** `src/js/plugins/registry.js`, `src/js/plugins/jira.js`
**Read first:** `src/views/sources/jira.php`, `src/js/lib/api.js`,
`src/js/lib/dom.js`, `src/js/lib/markdown.js`, `src/js/lib/format.js`

## Goal

Give ticketing panels a small registration API and port the JIRA panel to it.

## Key implementation notes

**`registry.js`**

- `registerSource(id, init)` stores an initializer in a `Map`.
- `initSources(master)` selects `.source-panel[data-source-id]`, looks up the
  initializer, and calls `init({ root, master })`.
- Catch and `console.error` failures so other panels still initialize.
- No old `feedback`/`completed` hook.

The `master` facade has exactly: `sessionId`,
`startPoll(topic, description, url)`, `stopPoll()`, `showError(message)`.

**`jira.js`**

Register with `registerSource('jira', ({ root, master }) => { ... })`. Cache
elements with `root.querySelector('#...')`; return if a required form or
loaded-state element is missing.

State: `issues`, `selected`, `baseUrl`. `showError(message)` writes
`#jira-error` and toggles `hidden`.

`loadIssues()`:

- Read/trim base URL, project, username, JQL; read the password. Require base
  URL and project.
- `api.postForm('/api/jira/getIssues', { base_url, username, password, project, jql })`;
  require an `issues` array, else throw `response.error` or a fallback.
- Map each issue with
  `renderedDescription = renderJiraMarkup(issue.fields?.description || '')`.
- Select the first issue or `null`; normalize `baseUrl` (strip trailing
  slashes); hide `#jira-config`, show `#jira-loaded`, render list/detail.
- On error show the message and keep config visible.

`renderIssues()`: clear `#jira-issues`; add
`<a class="selectable list-group-item" href="#">` with
`${key}: ${summary}`; click selects, re-renders, moves `.active`; hide
`#jira-issue` when nothing is selected.

`renderSelected()`:

- Show `#jira-issue` or hide it.
- Avatar `safeUrl(fields.creator?.avatarUrls?.['48x48'] ?? '', '')`; hide and
  remove `src` when empty.
- Key link `${baseUrl}/browse/${encodeURIComponent(key)}` via `safeUrl`; set
  `#jira-key`.
- Set `#jira-summary`, `#jira-creator` display name, `#jira-created` via
  `formatDate(fields.created)`, `#jira-description` via `setSafeHtml`.

Wire `#jira-form` submit to `loadIssues()`; `#jira-reload` shows config, hides
loaded/issue, clears error; `#jira-start` calls
``master.startPoll(`${key} ${summary}`, renderedDescription, `${baseUrl}/browse/${key}`)``;
`#jira-stop` calls `master.stopPoll()`. Use shared helpers; no `alert()` or direct
HTML.

## Acceptance

- Registration is by source id; only existing panels initialize; one failure
  does not stop others.
- JIRA loads issues; descriptions are converted and sanitised.
- Selecting updates detail/active row; start/stop use the facade.
- Errors stay in the panel; no `feedback`/`completed` hook.

## Verify

```bash
node --input-type=module --check < src/js/plugins/registry.js
node --input-type=module --check < src/js/plugins/jira.js
```

Runtime needs Task 10, which calls `initSources(master)`. Open a master page,
switch to JIRA, load from a test instance; check console and Network.

## Commit

```text
feat(frontend): add plugin registry and jira plugin
```
