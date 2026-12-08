# Migration Task 05 — Router, entry point, and legacy removal

**Depends on:** Tasks 02, 03, 04
**Create:** `src/router.php`
**Modify:** `src/index.php` (replace the entire file)
**Delete:** `src/js/main.js`, `src/js/bootstrap.js`, `src/js/bootstrap.min.js`,
`src/js/npm.js`, `src/js/modernizr-2.8.3.min.js`, `src/js/J2M.js`,
`src/js/jira-plugin.js`, `src/js/github-plugin.js`, `src/js/gitlab-plugin.js`,
and the entire `src/templates/` directory
**Read first:** `src/index.php`, `src/.htaccess`, `src/views/layout.php`,
`src/views/source-registry.php`

## Goal

Make the server-rendered frontend the only frontend: replace the entry point and
delete the AngularJS assets in the same commit. There is no feature switch or
parallel entry point.

## Key implementation notes

**`src/router.php`**

Guard first. Export `scrum_resolve_route(string $requestUri): array`. Normalize
with `parse_url($requestUri, PHP_URL_PATH)`, `rawurldecode`, then trim to one
leading `/`; ignore query strings.

| Path | Page | View | Script | Extra | Status |
| --- | --- | --- | --- | --- | --- |
| `/`, `/index.php` | home | `home.php` | `home.js` | – | 200 |
| `/sessions` | sessions | `sessions.php` | `sessions.js` | – | 200 |
| `/join`, `/join/{digits}` | join | `join.php` | `join.js` | `joinId` int, `0` becomes `''` | 200 |
| `/session/{digits}` | master | `master.php` | `master.js` | `sessionId` | 200 |
| `/member/{digits}/{digits}` | member | `member.php` | `member.js` | `sessionId`, `memberId` | 200 |
| `/removal` | removal | `removal.php` | `null` | – | 200 |
| everything else, including `/404.html` | not-found | `not-found.php` | `null` | – | 404 |

Every result also has `title`: `Scrum Online`, `Active sessions`,
`Join session`, `Session`, `Vote`, `Removed from session`, `Page not found`.
`/join/0` and `/join/00` show an empty id; do not redirect.

**`src/index.php`**

Replace the old file completely; no Angular includes, inline `cardSets`, CDN
scripts, `ng-app`, or `Template` class.

- `define('SCRUMONLINE', true);` before other requires.
- Send `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`.
- Send exactly:
  `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: http:; connect-src 'self' https: http:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`
- Require `__DIR__ . '/config.php'`, `__DIR__ . '/views/source-registry.php'`,
  and `__DIR__ . '/router.php'` with `require_once`.
- Resolve `$_SERVER['REQUEST_URI'] ?? '/'`, set status, and assign `$page`,
  `$view`, `$pageScript`, `$title`, `$sessionId`, `$memberId`, `$joinId`.
- `$sources = scrum_active_sources($plugins ?? [])`; collect non-empty
  `script` values into `$pluginScripts`.
- Include `views/layout.php` only. No output before headers; start with `<?php`.

**Deletion (same commit)**

Delete only the header list. Keep `src/css/`, `src/js/vendor/`,
`src/js/lib/`, `src/js/components/`, `src/js/pages/`, `src/js/plugins/`,
`src/views/`, `src/api.php`, `src/bootstrap.php`, `src/controllers/`,
`src/model/`, `src/sample-config.php`, and the entry point.
`src/views/.htaccess` and the existing `.htaccess` rewrite rules stay unchanged.

**Intermediate state**

Page/plugin modules for Tasks 6–11 are missing; 404s for `/js/pages/*.js` and
`/js/plugins/*.js` are expected. Do not add a switch, `new-index.php`, or
Angular fallback. Do not merge until Task 12 passes.

## Acceptance

- Router returns the listed page, view, script, title, ids, and status.
- `/join` and `/join/0` give an empty `joinId`; unknown paths return not-found
  with 404.
- `src/index.php` sends the CSP and has no inline script or CDN reference.
- Legacy files and `src/templates/` are gone; no runtime reference remains.
- All PHP files pass `php -l`.

## Verify

```bash
php -l src/router.php
php -l src/index.php
php -r "define('SCRUMONLINE', true); require 'src/router.php'; print_r(scrum_resolve_route('/session/42'));"
php -r "define('SCRUMONLINE', true); require 'src/router.php'; print_r(scrum_resolve_route('/join/0'));"
php -r "define('SCRUMONLINE', true); require 'src/router.php'; print_r(scrum_resolve_route('/unknown'));"
find src -name "*.php" -print0 | xargs -0 -n1 php -l
grep -R "templates/\|main\.js\|bootstrap\.min\.js\|modernizr\|J2M\.js\|jira-plugin\|github-plugin\|gitlab-plugin" src/index.php src/views src/js src/api.php --exclude-dir=vendor
grep -R "angular\|ng-\|jquery\|ngInclude\|scrum\.sources" src --exclude-dir=vendor --exclude="*.css" --exclude="*.map"
```

Repeat the route checks for `/`, `/sessions`, `/join`, `/join/42`,
`/member/42/7`, and `/removal`. Both greps must be empty. Start the stack: `/`
returns 200 with CSP, `/does-not-exist` returns 404 with the view, and the HTML
has no Angular, jQuery, Modernizr, Bootstrap JS, or CDN script.

## Commit

```text
feat(frontend): replace entry point and remove angularjs
```
