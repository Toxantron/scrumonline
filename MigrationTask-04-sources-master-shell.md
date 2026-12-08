# Migration Task 04 — Source registry, source panels, and master shell

**Depends on:** Task 02
**Create:** `src/views/source-registry.php`, `src/views/sources/default.php`,
`src/views/sources/add.php`, `src/views/sources/jira.php`,
`src/views/sources/github.php`, `src/views/sources/gitlab.php`,
`src/views/master.php`
**Read first:** `src/templates/default_source.html`,
`src/templates/add_source.html`, `src/templates/jira_source.html`,
`src/templates/github_source.html`, `src/templates/gitlab_source.html`,
`src/templates/master.php`, `src/sample-config.php` (`$plugins`, `$host`,
`$src` only)

## Goal

Add the fixed source registry, the source panels, and the master shell. Source
selection uses fixed PHP maps, never user input.

## Key implementation notes

**`src/views/source-registry.php`**

Guard first. `scrum_source_registry()` returns fixed `id`, `name`, `view`,
`script` entries:

- `default`/`Default`/`default.php`/`null`
- `jira`/`JIRA`/`jira.php`/`/js/plugins/jira.js`
- `github`/`Github`/`github.php`/`/js/plugins/github.js`
- `gitlab`/`Gitlab`/`gitlab.php`/`/js/plugins/gitlab.js`
- `add`/`+`/`add.php`/`null`

`scrum_active_sources(array $plugins)` returns `default`, then configured
plugins in config order, then `add`. Trim/lowercase names before lookup; ignore
unknown and duplicate names.

**Source panels**

All source views guard, keep the old Bootstrap rows/columns, contain no Angular
attributes, and use blank target plus `rel="noopener noreferrer"` for external
links.

- `default.php`: `#default-form` classes `form-inline storysetter`;
  `#default-topic`, `#default-description`, `#default-start` submit,
  `#default-stop` type button.
- `add.php`: contribution paragraph and GitHub documentation link.
- `jira.php`: config `#jira-config`, `#jira-error` hidden danger alert,
  `#jira-form`, `#jira-base-url`, `#jira-project`, `#jira-username`,
  `#jira-password`, `#jira-jql` (default
  `issuetype=story and status=backlog`), `#jira-load` submit `Load issues`.
  Loaded `#jira-loaded` hidden, `#jira-reload`, `#jira-issues`, `#jira-issue`
  hidden, `#jira-avatar` (no `src`, hidden, empty alt), `#jira-key-link`
  (`href="#"`, blank target, noopener), `#jira-key`, `#jira-summary`,
  `#jira-creator`, `#jira-created`, `#jira-description` (`white-space: pre-line`),
  `#jira-start`, `#jira-stop`. Show base URL and project
  unconditionally; drop `disable_jira_fields`.
- `github.php`: config `#github-config`, `#github-error`, `#github-form`,
  `#github-repo`, `#github-private` checkbox, hidden `#github-auth`,
  `#github-user`, `#github-password`, `#github-load`. Loaded `#github-loaded`
  hidden, `#github-issues`, `#github-issue` hidden, `#github-avatar` (no `src`,
  hidden), `#github-title-link`, `#github-title`, `#github-labels`,
  `#github-creator`, `#github-created`, `#github-body` (`white-space: pre-line`),
  `#github-start`, `#github-stop`.
- `gitlab.php`: config `#gitlab-config`, `#gitlab-error`, `#gitlab-form`,
  `#gitlab-server` value `https://gitlab.com/`, `#gitlab-repo`,
  `#gitlab-private` checkbox, hidden `#gitlab-auth`, `#gitlab-token`,
  `#gitlab-load`; token help link. Loaded `#gitlab-loaded` hidden,
  `#gitlab-issues`, `#gitlab-issue` hidden, `#gitlab-avatar` (no `src`, hidden,
  `style="width: 100%"`), `#gitlab-title-link`, `#gitlab-title`,
  `#gitlab-labels`, `#gitlab-author`, `#gitlab-created`, `#gitlab-description`
  (`white-space: pre-line`), `#gitlab-start`, `#gitlab-stop`.

**`src/views/master.php`**

Guard first; defaults:
`$sources = $sources ?? scrum_active_sources($plugins ?? [])` (first active),
`$sessionId = $sessionId ?? ''`, `$host = $host ?? ''`,
`$src = $src ?? ''`, `$joinBase = rtrim($host, '/') . '/join/'`,
`$statisticsBase = rtrim($src, '/') . '/src/controllers/statistics'`.

- Headline: `#wipe-session` (`btn btn-lg btn-danger wipe`, type button),
  `#session-id`, `#session-name`, `#stopwatch` text `00:00`, `#master-error`
  hidden danger alert.
- Tabs: `<ul class="nav nav-tabs" id="source-tabs">`; one
  `<li data-source-id="...">` per source, first `active`; links
  `data-action="select-source"` and `href="#"`.
- `#ticketing`: one `<section class="source-panel" data-source-id="...">` per
  source, only first visible; include `sources/{$source['view']}`.
- `#live-poll` row hidden with `#vote-cards.card-overview`.
- `#invite` classes `hidden-xs hidden-sm col-md-5`, `data-join-base`; `Invite members`;
  session id in `<strong>`; `#join-qr` (no `src`, hidden, empty alt);
  `#join-link` `href="#"`.
- `#team-panel` `col-xs-12 col-md-5`, `#team-list` `list-group`,
  `#team-complete` `btn btn-success` type button.
- `#statistics-panel` `col-xs-12 col-md-7` hidden; `#statistics-empty` old
  text; `#statistics-table` `table table-striped` hidden with `Enabled`/`Name`/
  `Value`; `#statistics-body` with `data-source-url`; move "Want more?" into
  `<tfoot>`, link `$statisticsBase`, blank target, noopener.
- Templates: `#vote-card-template` with `.card-container`, `.deletable-card`,
  `.card-flip`, hidden `.card.front > .inner[data-role="front-inner"]` with `?`,
  `.card.back > .inner > [data-role="value"]`, hidden
  `[data-action="remove-member"]`, `h2[data-role="name"]`.
  `#statistic-row-template`: `<tr>` with `[data-role="enabled"]` checkbox,
  blank-target `[data-role="link"]` with noopener, hidden
  `[data-role="value"]`.
- Use `hidden`, not `ng-if`; no Angular syntax.

## Acceptance

- Registry order is default, configured plugins, add; duplicates/unknown ignored.
- Every configured source panel renders; only the first is visible.
- All IDs and template roles above exist exactly once.
- Invite base/session id/statistics base are escaped.
- Bootstrap grid matches the old master and source panels.

## Verify

```bash
for f in src/views/source-registry.php src/views/sources/default.php \
  src/views/sources/add.php src/views/sources/jira.php \
  src/views/sources/github.php src/views/sources/gitlab.php \
  src/views/master.php; do php -l "$f"; done
php -r "define('SCRUMONLINE', true); require 'src/views/source-registry.php'; print_r(array_column(scrum_active_sources(['GitHub','JIRA','Gitlab','JIRA']), 'id'));"
```

The last command prints `default`, `github`, `jira`, `gitlab`, `add`. Grep the
views for `ng-` and `{{`; both must be empty.

## Commit

```text
feat(frontend): add source registry and master shell
```
