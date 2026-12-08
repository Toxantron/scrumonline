# Migration Task 09 — GitHub and GitLab plugins

**Depends on:** Tasks 01, 04, 08
**Create:** `src/js/plugins/github.js`, `src/js/plugins/gitlab.js`
**Read first:** `src/views/sources/github.php`, `src/views/sources/gitlab.php`,
`src/js/plugins/registry.js`, `src/js/lib/dom.js`, `src/js/lib/markdown.js`,
`src/js/lib/format.js`

## Goal

Port the GitHub and GitLab panels to the plugin registry, calling their public
APIs directly from the browser.

## Key implementation notes

Both use `registerSource('<id>', ({ root, master }) => { ... })`, cache elements
with `root.querySelector('#...')`, and return if a required form/loaded element
is missing. Keep errors in the panel; no `alert()`.

**`github.js`**

- `#github-private` toggles `#github-auth.hidden`.
- `loadIssues()`: require trimmed repo; if private, require user/password.
  Headers `{ Accept: 'application/vnd.github+json' }`, plus
  `Authorization: Basic ${btoa(`${user}:${password}`)}` when private.
  `GET https://api.github.com/repos/{repo}/issues?state=open&per_page=100`.
  Require an array; map `renderedBody = renderMarkdown(issue.body || '')`.
  Select first issue, clear error, hide `#github-config`, show `#github-loaded`,
  render. On error show `error.data?.message || error.message` in
  `#github-error`.
- `renderIssues()`: clear `#github-issues`; links
  `<a class="selectable list-group-item" href="#">` with
  `#${issue.number}: ${issue.title}`; click selects, re-renders, moves
  `.active`; hide `#github-issue` when none.
- `renderSelected()`: avatar `issue.user?.avatar_url ?? ''` via `safeUrl`; if
  empty hide/remove `src`, else append `&s=50` when it already has `?`, otherwise
  `?s=50`. Title link `safeUrl(issue.html_url)` with `#${issue.number}`; title
  `issue.title`. Clear `#github-labels`; if labels exist show it and append
  `<span class="label label-default">` with `label.name`, else hide. Creator
  `issue.user?.login ?? ''`; created `formatDate(issue.created_at)`; body
  `setSafeHtml(#github-body, issue.renderedBody)`.
- Wire form submit to `loadIssues()`, `#github-start` to
  `master.startPoll(issue.title, issue.renderedBody, issue.html_url)`,
  `#github-stop` to `master.stopPoll()`.

**`gitlab.js`**

- `#gitlab-private` toggles `#gitlab-auth.hidden`.
- `loadIssues()`: read server/repo/token; require server and repo. Normalize
  server (trim, strip trailing slashes, add one `/`). Build
  `${base}api/v4/projects/${encodeURIComponent(repo)}/issues?per_page=100`.
  Add `Private-Token: token` when private. Require an array; map
  `renderedDescription = renderMarkdown(issue.description || '')`. Select first,
  clear error, hide `#gitlab-config`, show `#gitlab-loaded`, render. On error
  show `error.data?.message || error.message` in `#gitlab-error`.
- `renderIssues()`: clear `#gitlab-issues`; links `#${issue.iid}: ${issue.title}`;
  click selects, re-renders, moves `.active`.
- `renderSelected()`: avatar `issue.author?.avatar_url ?? ''` via `safeUrl`;
  hide/remove `src` when empty. Title link `safeUrl(issue.web_url)` with
  `#${issue.iid}`; title `issue.title`. Labels may be strings or objects:
  `const name = typeof label === 'string' ? label : label.name;`. Author
  `issue.author?.name ?? ''`; created `formatDate(issue.created_at)`;
  description `setSafeHtml(#gitlab-description, issue.renderedDescription)`.
- Wire form/start/stop like GitHub, using `issue.web_url` for the poll URL.

Switching source tabs must preserve values and loaded lists; the master only
toggles `hidden`.

## Acceptance

- GitHub loads public/private repos (Basic auth); GitLab loads gitlab.com and
  self-hosted, public or token.
- Markdown bodies are sanitised; labels are Bootstrap labels.
- Selection updates detail/active row; errors stay in the panel.
- Switching preserves state; no `innerHTML` outside `setSafeHtml`, no `eval`,
  `new Function`, or `document.write`.

## Verify

```bash
node --input-type=module --check < src/js/plugins/github.js
node --input-type=module --check < src/js/plugins/gitlab.js
```

Runtime needs Task 10. Load a public and private GitHub repo, a gitlab.com
project, and a self-hosted GitLab project. Check console/Network for CORS and
parsing errors.

## Commit

```text
feat(frontend): add github and gitlab plugins
```
