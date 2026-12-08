# Migration Task 02 — Layout, partials, and page chrome

**Depends on:** Task 01
**Create:** `src/views/partials/join-form.php`,
`src/views/partials/cookie-notice.php`, `src/views/layout.php`,
`src/js/layout.js`, `src/js/components/cookie-notice.js`
**Read first:** `src/index.php` (head, navbar, footer scripts),
`src/templates/home.php` (join panel), `src/templates/join.php`,
`src/templates/cookie_notice.php`

## Goal

Build the server-rendered shell, the shared join and cookie partials, and the
navbar/dropdown/cookie behaviour. No page includes the shell yet.

## Key implementation notes

All PHP files start with `<?php defined('SCRUMONLINE') || exit; ?>` and escape
dynamic output. No inline scripts or handlers, CDN links, Angular, or Bootstrap
JavaScript.

**`src/views/partials/join-form.php`**

- `#join-form`; `#join-id` default `$joinId = $joinId ?? ''` and prefilled for
  positive integers; `#join-id-error` hidden.
- `#join-name` prefilled from `$_COOKIE['scrum_member_name']`;
  `#join-name-error` hidden.
- `#join-password-group` hidden; `#join-password`; `#join-password-error`
  hidden.
- `#join-error` hidden alert; `#join-submit` submit.
- Keep `has-feedback`, `glyphicon-remove`, and the old join-panel markup.

**`src/views/partials/cookie-notice.php`**

- `#cookie-notice` classes `cookie-notice alert alert-info`, `hidden`.
- Link `$src/doc/Cookies.md`, or `#` when `$src` is empty; `target="_blank"` and
  `rel="noopener noreferrer"`.
- `#cookie-notice-dismiss` type button, text `OK`.

**`src/views/layout.php`**

- Defaults: `$page = $page ?? 'home'`, `$title = $title ?? 'Scrum Online'`,
  `$view = $view ?? 'not-found.php'`, `$pageScript = $pageScript ?? null`,
  `$pluginScripts = $pluginScripts ?? []`, `$sessionId = $sessionId ?? ''`,
  `$memberId = $memberId ?? ''`, `$joinId = $joinId ?? ''`.
- Head: doctype, `lang="en"`, charset, `<base href="/">`, title, old
  description, viewport, apple-touch-icon.
- CSS: bootstrap.min, main, normalize, scrumonline. No Modernizr.
- Body data: `data-page`, `data-session-id`, `data-member-id`, `data-join-id`;
  escape all.
- Fork banner when `$layout_switch['enable_fork_banner']` is set; old markup,
  blank target, `rel="noopener noreferrer"`.
- Navbar: `#navbar-toggle` type button, no `data-toggle`/`data-target`,
  `aria-controls="navbar"`, `aria-expanded="false"`; brand `/`; `#navbar`
  contains a static `/sessions` link.
- `<main id="main" class="container-fluid main">` includes
  `__DIR__ . '/' . $view`.
- Include the cookie notice before the scripts.
- Scripts, exactly: `/js/vendor/showdown.min.js`,
  `/js/vendor/purify.min.js` (classic), `/js/layout.js` (module), each
  `$pluginScripts` (module), `/js/pages/{$pageScript}` (module) when set.

**`src/js/components/cookie-notice.js`**

`initCookieNotice()` reads `scrum-cookie-notice` from `localStorage`; show
`#cookie-notice` unless `dismissed`. `#cookie-notice-dismiss` hides it and stores
`dismissed`. Catch storage errors and hide anyway.

**`src/js/layout.js`**

- `initNavbar()`: toggle `.in` on `#navbar`, `.collapsed` on `#navbar-toggle`,
  and `aria-expanded` to the new state.
- `initDropdowns()`: delegate `[data-action="toggle-dropdown"]`, prevent default,
  toggle `.open` on the closest `.dropdown`, update `aria-expanded`; close all
  on outside click or Escape.
- Import/call `initCookieNotice()`, then run all three initializers. Use
  `closest`, not jQuery.

## Acceptance

- No inline script/handler or CDN link; script order vendor, layout, plugins,
  page.
- Navbar toggles `.in`; dropdowns and cookie notice work without Bootstrap JS.
- `#main` includes the view; both partials are guarded and escaped.
- The join form contains every ID above.

## Verify

```bash
php -l src/views/layout.php
php -l src/views/partials/join-form.php
php -l src/views/partials/cookie-notice.php
```

Grep the PHP for `ng-` and `{{`. Every `<script>` must have `src`; the only
inline content may be the PHP script loop.

## Commit

```text
feat(frontend): add layout and shared partials
```
