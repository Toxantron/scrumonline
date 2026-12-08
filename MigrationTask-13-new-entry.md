# Migration Task 13 — New entry point and `?new=1` integration

**Depends on:** Task 09, Task 10, Task 11, Task 12
**Create:** `src/new-index.php`
**Read first:** `src/index.php`, `src/router.php`,
`src/views/source-registry.php`, `src/views/layout.php`

## Goal

Add a temporary entry point that serves the new frontend through the existing
`?new=1` switch. Static pages must render and the old app must stay the default.

## Do

Create `src/new-index.php`:

```php
<?php
define('SCRUMONLINE', true);

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');
header(
    "Content-Security-Policy: default-src 'self'; "
    . "script-src 'self'; "
    . "style-src 'self' 'unsafe-inline'; "
    . "img-src 'self' data: https: http:; "
    . "connect-src 'self' https: http:; "
    . "font-src 'self' data:; "
    . "object-src 'none'; base-uri 'self'; form-action 'self'; "
    . "frame-ancestors 'none'"
);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/views/source-registry.php';
require_once __DIR__ . '/router.php';

$route = scrum_resolve_route($_SERVER['REQUEST_URI'] ?? '/');
http_response_code($route['status'] ?? 200);

$page = $route['page'] ?? 'not-found';
$view = $route['view'] ?? 'not-found.php';
$pageScript = $route['script'] ?? null;
$title = $route['title'] ?? 'Scrum Online';
$sessionId = $route['sessionId'] ?? '';
$memberId = $route['memberId'] ?? '';
$joinId = $route['joinId'] ?? '';

$sources = scrum_active_sources($plugins ?? []);
$pluginScripts = [];
foreach ($sources as $source) {
    if (!empty($source['script'])) {
        $pluginScripts[] = $source['script'];
    }
}

include __DIR__ . '/views/layout.php';
```

Do not replace `src/index.php` yet. Do not delete `src/new-index.php`.

## Acceptance

- `php -l src/new-index.php` passes.
- The file has the CSP header and no inline script.
- `http://localhost:8001/?new=1` loads the new home view with the existing CSS,
  navbar, and cookie notice.
- `/sessions`, `/join`, `/session/<id>`, `/member/<id>/<mid>`, and `/removal`
  render their server-side markup.
- The old app still works without `?new=1` or with the `scrum_frontend` cookie
  removed.
- Page modules are not written yet, so the console may report missing
  `/js/pages/*.js` files. That is expected until Task 14 and later.

## Verify

```bash
php -l src/new-index.php
curl -s -D - -o /dev/null http://localhost:8001/?new=1
```

Check that the response contains the CSP header. In the browser, confirm the
navbar and static forms appear and the network tab requests only local assets
(except the existing Google Charts QR image on the master page).

## Commit

```text
feat(frontend): add temporary new frontend entry point
```
