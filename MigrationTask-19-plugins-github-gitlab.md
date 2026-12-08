# Migration Task 19 — GitHub and GitLab plugins

**Depends on:** Task 03, Task 04, Task 08, Task 09, Task 13, Task 18
**Create:** `src/js/plugins/github.js`, `src/js/plugins/gitlab.js`
**Read first:** `src/js/github-plugin.js`, `src/js/gitlab-plugin.js`,
`src/views/sources/github.php`, `src/views/sources/gitlab.php`,
`src/js/plugins/registry.js`, `src/js/lib/api.js`, `src/js/lib/dom.js`,
`src/js/lib/markdown.js`, `src/js/lib/format.js`

## Goal

Port the GitHub and GitLab panels to the plugin registry. Both call their public
APIs directly from the browser.

## Part A — `src/js/plugins/github.js`

Implement `registerSource('github', ({ root, master }) => { ... })`:

1. Cache elements with `root.querySelector('#...')`. Return if a required
   element is missing.
2. `#github-private` toggles `#github-auth` with `hidden`.
3. `loadIssues()` (async):

   - read and trim the repo; require it
   - headers start as `{ Accept: 'application/vnd.github+json' }`
   - if private, require user and password and add
     `Authorization: Basic ${btoa(`${user}:${password}`)}`
   - `api.get('https://api.github.com/repos/' + repo + '/issues?state=open&per_page=100', { headers })`
   - if the response is not an array, throw an error
   - map each issue to include `renderedBody = renderMarkdown(issue.body || '')`
   - select the first issue
   - clear `#github-error`
   - hide `#github-config`, show `#github-loaded`, render list and detail
   - on error, show `error.data?.message || error.message` in `#github-error`

4. `renderIssues()`:

   - clear `#github-issues`
   - create `<a class="selectable list-group-item">` with
     `#${issue.number}: ${issue.title}`
   - click selects the issue and re-renders; toggle `.active`
   - hide `#github-issue` if no issue is selected

5. `renderSelected()`:

   - show `#github-issue` or hide it when nothing is selected
   - avatar: `safeUrl(issue.user?.avatar_url ?? '', '')`, then append `&s=50`
     when the URL already contains `?`, otherwise `?s=50`; hide and remove
     `src` when empty
   - title link: `safeUrl(issue.html_url)`, text `#${issue.number}`
   - title text: `issue.title`
   - labels: clear `#github-labels`; if there are labels, show the container and
     append `<span class="label label-default">` with `label.name`; hide the
     container when empty
   - creator: `issue.user?.login ?? ''`; created:
     `formatDate(issue.created_at)`
   - body: `setSafeHtml(#github-body, issue.renderedBody)`

6. Wire:

   - `#github-form` submit: prevent default, `loadIssues()`
   - `#github-start`: `master.startPoll(issue.title, issue.renderedBody, issue.html_url)`
   - `#github-stop`: `master.stopPoll()`

## Part B — `src/js/plugins/gitlab.js`

Implement `registerSource('gitlab', ({ root, master }) => { ... })`:

1. Cache elements. Return if a required element is missing.
2. `#gitlab-private` toggles `#gitlab-auth` with `hidden`.
3. `loadIssues()` (async):

   - read `server`, `repo`, `token`
   - require server and repo
   - normalize the server: trim, remove trailing slashes, add one `/`
   - build:
     ```js
     const uri = `${base}api/v4/projects/${encodeURIComponent(repo)}/issues?per_page=100`;
     const headers = {};
     if (privateCheckbox.checked) headers['Private-Token'] = token;
     ```
   - `api.get(uri, { headers })`
   - if the response is not an array, throw an error
   - map each issue to include
     `renderedDescription = renderMarkdown(issue.description || '')`
   - select the first issue
   - clear `#gitlab-error`
   - hide `#gitlab-config`, show `#gitlab-loaded`, render list and detail
   - on error, show `error.data?.message || error.message` in `#gitlab-error`

4. `renderIssues()`:

   - clear `#gitlab-issues`
   - create `<a class="selectable list-group-item">` with
     `#${issue.iid}: ${issue.title}`
   - click selects and re-renders; toggle `.active`

5. `renderSelected()`:

   - show/hide `#gitlab-issue`
   - avatar: `safeUrl(issue.author?.avatar_url ?? '', '')`; hide and remove
     `src` when empty
   - title link: `safeUrl(issue.web_url)`, text `#${issue.iid}`
   - title text: `issue.title`
   - labels: GitLab returns strings, but support objects too:
     `const name = typeof label === 'string' ? label : label.name;`
   - author: `issue.author?.name ?? ''`; created:
     `formatDate(issue.created_at)`
   - description: `setSafeHtml(#gitlab-description, issue.renderedDescription)`

6. Wire:

   - `#gitlab-form` submit: prevent default, `loadIssues()`
   - `#gitlab-start`: `master.startPoll(issue.title, issue.renderedDescription, issue.web_url)`
   - `#gitlab-stop`: `master.stopPoll()`

## Acceptance

- GitHub loads issues for a public repository.
- GitHub loads issues for a private repository with Basic auth.
- GitLab loads issues for gitlab.com.
- GitLab loads issues for a self-hosted server with a private token.
- Markdown bodies are sanitized.
- Issue selection updates the detail panel.
- Errors appear in the panel, not in an `alert()`.
- Switching sources does not lose entered values.

## Verify

After Task 20 and 21 are complete, open a master page with `?new=1`. Load a
public GitHub repository and a GitLab project. Check the console and the
Network tab for CORS and parsing errors.

## Commit

```text
feat(frontend): add github and gitlab plugins
```
