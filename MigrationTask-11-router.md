# Migration Task 11 — PHP router

**Depends on:** Task 09, Task 10
**Create:** `src/router.php`
**Read first:** `src/.htaccess`, `src/index.php`,
`src/js/main.js` (route configuration)

## Goal

Resolve request paths to a page, view, page script, and route parameters without
a client-side router.

## Do

Create `src/router.php` with exactly this behaviour:

```php
<?php
defined('SCRUMONLINE') || exit;

function scrum_resolve_route(string $requestUri): array
{
    $path = parse_url($requestUri, PHP_URL_PATH) ?: '/';
    $path = rawurldecode($path);
    $path = '/' . trim($path, '/');

    if ($path === '/' || $path === '/index.php') {
        return [
            'page' => 'home',
            'view' => 'home.php',
            'script' => 'home.js',
            'title' => 'Scrum Online',
            'status' => 200,
        ];
    }

    if ($path === '/sessions') {
        return [
            'page' => 'sessions',
            'view' => 'sessions.php',
            'script' => 'sessions.js',
            'title' => 'Active sessions',
            'status' => 200,
        ];
    }

    if (preg_match('#^/join(?:/(\d+))?$#', $path, $matches)) {
        $id = isset($matches[1]) ? (int) $matches[1] : 0;
        return [
            'page' => 'join',
            'view' => 'join.php',
            'script' => 'join.js',
            'title' => 'Join session',
            'joinId' => $id > 0 ? $id : '',
            'status' => 200,
        ];
    }

    if (preg_match('#^/session/(\d+)$#', $path, $matches)) {
        return [
            'page' => 'master',
            'view' => 'master.php',
            'script' => 'master.js',
            'title' => 'Session',
            'sessionId' => (int) $matches[1],
            'status' => 200,
        ];
    }

    if (preg_match('#^/member/(\d+)/(\d+)$#', $path, $matches)) {
        return [
            'page' => 'member',
            'view' => 'member.php',
            'script' => 'member.js',
            'title' => 'Vote',
            'sessionId' => (int) $matches[1],
            'memberId' => (int) $matches[2],
            'status' => 200,
        ];
    }

    if ($path === '/removal') {
        return [
            'page' => 'removal',
            'view' => 'removal.php',
            'script' => null,
            'title' => 'Removed from session',
            'status' => 200,
        ];
    }

    return [
        'page' => 'not-found',
        'view' => 'not-found.php',
        'script' => null,
        'title' => 'Page not found',
        'status' => 404,
    ];
}
```

Notes:

- Query strings are ignored for routing.
- `/join` and `/join/0` both show an empty session id. No redirect is needed.
- `/404.html`, `/404`, and every unknown path render the not-found view with
  HTTP status 404.
- Do not include this file from the old `src/index.php`.

## Acceptance

- `/` and `/index.php` -> home.
- `/sessions` -> sessions.
- `/join` and `/join/0` -> join with an empty id.
- `/join/42` -> join with id 42.
- `/session/42` -> master, session 42.
- `/member/42/7` -> member, session 42, member 7.
- `/removal` -> removal.
- Unknown paths -> not-found with status 404.

## Verify

If PHP is available:

```bash
php -r "define('SCRUMONLINE', true); require 'src/router.php'; print_r(scrum_resolve_route('/session/42'));"
```

Repeat for `/`, `/sessions`, `/join`, `/join/42`, `/member/42/7`, `/removal`,
and `/unknown`. Otherwise review the function and test after Task 13.

## Commit

```text
feat(frontend): add php router
```
