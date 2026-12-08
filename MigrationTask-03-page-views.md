# Migration Task 03 — Page views

**Depends on:** Task 02
**Create:** `src/views/home.php`, `src/views/join.php`,
`src/views/sessions.php`, `src/views/member.php`, `src/views/removal.php`,
`src/views/not-found.php`
**Read first:** `src/templates/home.php`, `src/templates/join.php`,
`src/templates/list.html`, `src/templates/member.php`,
`src/templates/removal.html`, `src/templates/404.html`,
`src/views/partials/join-form.php`

## Goal

Render every non-master page with PHP, preserving the Bootstrap grid, classes,
and copy while removing all Angular syntax.

## Key implementation notes

All six files start with the guard and escape dynamic output. No `ng-*` or
`{{ }}`.

**`home.php`**

- Keep the introduction and outer rows; `$sets = $cardSets ?? [];`.
- Create panel `col-xs-12 col-sm-6 col-lg-5 col-lg-offset-1`, heading
  `Create session`, form `#create-session-form`.
- `#create-name-group`, `#create-name`, hidden glyph `#create-name-error`.
- Help link from `$src` plus `/src/sample-config.php#L17`; blank target,
  `rel="noopener noreferrer"`.
- `.dropdown`; button `#create-card-set` classes `btn btn-default dropdown-toggle`,
  type button, `data-action="toggle-dropdown"`, `aria-haspopup="true"`,
  `aria-expanded="false"`; `#create-card-set-label` shows the first set plus
  `<span class="caret"></span>`.
- `#create-card-set-menu.dropdown-menu`: one `<li>` per set, first `active`;
  links `<a class="selectable" href="#" data-card-set="{index}">`.
- `#create-private`; hidden `#create-password-group` with `#create-password`
  and hidden `#create-password-error`.
- `#create-error` hidden alert; `#create-submit` submit, text `Create`.
- Empty sets: warning alert, label `No card sets`, disable submit.
- Labels: `html_entity_decode(implode(',', $cards), ENT_QUOTES | ENT_HTML5, 'UTF-8')`,
  then escape.
- Right column `col-xs-12 col-sm-6 col-lg-5`: `$joinId = '';` and include
  `partials/join-form.php`.

**`join.php`**

Row with `col-md-6 col-md-offset-3 col-sm-8 col-sm-offset-2 col-xs-12`; set
`$joinId` from the router and include `partials/join-form.php` once.

**`sessions.php`**

- Keep the header row with `session-private`/`session-list` classes and
  `Private`, `Name`, `Members`, `Options`.
- `#session-list-error` hidden danger alert; `#session-list-empty` hidden info
  alert, text `No active sessions found.`; `#session-list` `list-group`.
- `<template id="session-row-template">` with one `.list-group-item.slim`:
  hidden `[data-role="lock"]`; `[data-role="name"]` and
  `[data-role="member-count"]` as `<strong>`; `[data-action="open"]`,
  `[data-action="join"]`; hidden `[data-role="password-form"]` containing
  `<form data-role="password-form-element" class="form-inline">`,
  `[data-role="password-group"]`, `[data-role="password"]`, hidden
  `[data-role="password-error"]`, `[data-action="continue"]`, and
  `[data-action="cancel"]`.
- No `id` attributes inside the template. Keep old button/glyph classes.

**`member.php`**

- Panel with `#member-topic-link` (blank target, noopener), `#member-topic`
  (`h2`, `col-xs-10`), and `#member-leave` (`leave remove selectable`).
- `#member-description` in the body with `white-space: pre-line`.
- `#member-error` hidden danger alert; `#member-cards` row.
- `<template id="member-card-template">` with the old
  `col-lg-2 col-md-3 col-xs-4` column, a `card selectable` marked
  `data-role="card"`, and `[data-role="value"]`. No IDs inside.
- Keep the existing "How to:" text.

**`removal.php`**

Old warning alert class `removal`, text `You were removed from the session!`.

**`not-found.php`**

`<h1>Page Not Found</h1>` and the old text with a `/sessions` link.

## Acceptance

- Six guarded files with no Angular syntax.
- Home has the create panel, dropdown, private password group, errors, and
  shared join panel; empty sets show a warning and disabled submit.
- Join includes the shared panel once.
- Sessions has every alert, ID, and template data role above.
- Member has every listed ID and template role.
- Removal/not-found match the old copy; card labels are decoded then escaped.

## Verify

```bash
for f in src/views/home.php src/views/join.php src/views/sessions.php \
  src/views/member.php src/views/removal.php src/views/not-found.php; do
  php -l "$f"
done
```

Grep all six for `ng-` and `{{`; both must be empty. Check every dynamic value
goes through `htmlspecialchars`.

## Commit

```text
feat(frontend): add page views
```
