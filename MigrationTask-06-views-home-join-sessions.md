# Migration Task 06 — Home, join, and sessions views

**Depends on:** Task 05
**Create:** `src/views/home.php`, `src/views/join.php`,
`src/views/sessions.php`
**Read first:** `src/templates/home.php`, `src/templates/join.php`,
`src/templates/list.html`, `src/views/partials/join-form.php`

## Goal

Render the home, join, and session-list pages with PHP. Remove every Angular
attribute. These files are not included by an entry point yet.

## Part A — `src/views/home.php`

1. Start with the guard and prepare the card sets:

   ```php
   <?php
   defined('SCRUMONLINE') || exit;
   $sets = $cardSets ?? [];
   $firstSet = $sets[0] ?? [];
   $cardLabel = static function (array $cards): string {
       $text = html_entity_decode(
           implode(',', $cards),
           ENT_QUOTES | ENT_HTML5,
           'UTF-8'
       );
       return htmlspecialchars($text, ENT_QUOTES, 'UTF-8');
   };
   $srcUrl = htmlspecialchars((string) ($src ?? ''), ENT_QUOTES, 'UTF-8');
   ?>
   ```

2. Copy the introduction and the outer `row` from the old home template.
   Remove all `ng-*` attributes.

3. Build the create panel with the old Bootstrap columns
   (`col-xs-12 col-sm-6 col-lg-5 col-lg-offset-1`) and:

   - form `#create-session-form`
   - name group `#create-name-group`, input `#create-name`, error
     `#create-name-error` (hidden)
   - a `<div class="dropdown">` wrapper
   - dropdown button `#create-card-set` with class
     `btn btn-default dropdown-toggle`, type `button`,
     `data-action="toggle-dropdown"`, `aria-haspopup="true"`,
     `aria-expanded="false"`, and label span `#create-card-set-label`:
     ```html
     <span id="create-card-set-label"><?= $sets ? $cardLabel($firstSet) : 'No card sets' ?></span>
     <span class="caret"></span>
     ```
   - menu `#create-card-set-menu` with class `dropdown-menu`; one `<li>` per set:
     ```html
     <li class="<?= $index === 0 ? 'active' : '' ?>">
       <a class="selectable" href="#" data-card-set="<?= (int) $index ?>">
         <?= $cardLabel($cards) ?>
       </a>
     </li>
     ```
   - checkbox `#create-private`
   - password group `#create-password-group` with `hidden`, input
     `#create-password`, error `#create-password-error` with `hidden`
   - general error alert `#create-error` with `hidden`
   - submit button `#create-submit`, `type="submit"`, text `Create`

4. Keep the existing `?` help link using `$srcUrl` and
   `/src/sample-config.php#L17`.

5. If `$sets` is empty, show a Bootstrap warning alert in the panel and add
   `disabled` to the submit button. The label should read `No card sets`.

6. In the right column (`col-xs-12 col-sm-6 col-lg-5`), set `$joinId = '';`
   and include the shared partial:

   ```php
   <?php include __DIR__ . '/partials/join-form.php'; ?>
   ```

## Part B — `src/views/join.php`

```php
<?php
defined('SCRUMONLINE') || exit;
$joinId = $joinId ?? '';
?>
<div class="row">
  <div class="col-md-6 col-md-offset-3 col-sm-8 col-sm-offset-2 col-xs-12">
    <?php include __DIR__ . '/partials/join-form.php'; ?>
  </div>
</div>
```

Do not add an outer panel; the partial already renders the complete panel.

## Part C — `src/views/sessions.php`

1. Start with the guard.
2. Copy the old header row with `Private`, `Name`, `Members`, `Options`, and the
   existing `session-private` / `session-list` classes.
3. Add:

   ```html
   <div class="alert alert-danger" id="session-list-error" hidden></div>
   <div class="alert alert-info" id="session-list-empty" hidden>
     No active sessions found.
   </div>
   <div class="list-group" id="session-list"></div>
   ```

4. Add `<template id="session-row-template">` containing one
   `.list-group-item.slim` row with:

   - `data-role="lock"` on the lock glyph, `hidden`
   - `data-role="name"` on the name `<strong>`
   - `data-role="member-count"` on the member count `<strong>`
   - `data-action="open"` and `data-action="join"` on the two buttons
   - `data-role="password-form"` on the expandable container, `hidden`
   - a `<form data-role="password-form-element" class="form-inline">`
   - `data-role="password-group"` on the form group
   - `data-role="password"` on the password input
   - `data-role="password-error"` on the error glyph, `hidden`
   - `data-action="continue"` on a `type="submit"` button
   - `data-action="cancel"` on a `type="button"` button

5. Do not put `id` attributes inside the template; it is cloned for every row.
6. Keep the old button classes and glyph classes.

## Acceptance

- None of the three files contains `ng-` attributes or `{{ }}`.
- Home shows the create panel and the shared join panel.
- The create form and join form have all IDs from Tasks 5 and 6.
- Sessions contains the empty/error states and all required data roles.
- Card labels are decoded from HTML entities and escaped for output.

## Verify

```bash
php -l src/views/home.php
php -l src/views/join.php
php -l src/views/sessions.php
```

Grep the three files for `ng-` and `{{`. The result must be empty.

## Commit

```text
feat(frontend): add home, join and sessions views
```
