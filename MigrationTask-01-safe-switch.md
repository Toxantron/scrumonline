# Migration Task 01 — Safe switch and baseline

**Depends on:** nothing
**Modify:** `src/index.php`
**Read first:** `src/index.php`, `src/.htaccess`

## Goal

Keep the Angular app working while allowing the new frontend to be tested behind
a temporary cookie switch. No new frontend files exist yet.

## Do

1. Use a dedicated branch. If the current branch is already the Phase 2
   migration branch, stay on it. Otherwise create one:

   ```bash
   git switch -c feat/phase-2-frontend
   ```

2. Start the current stack and test the old app: home, sessions, create session,
   join, master, member, and one poll. This is the rollback baseline.

3. At the very top of `src/index.php`, immediately after `<?php` and **before**
   the existing `header()` calls, insert exactly this block:

   ```php
   // TEMPORARY Phase 2 switch. Removed when index.php is replaced in Task 23.
   $useNewFrontend = isset($_GET['new'])
       || (($_COOKIE['scrum_frontend'] ?? '') === 'new');
   if ($useNewFrontend && is_file(__DIR__ . '/new-index.php')) {
       if (!headers_sent()) {
           setcookie('scrum_frontend', 'new', [
               'expires' => time() + 3600,
               'path' => '/',
               'samesite' => 'Lax',
           ]);
       }
       require __DIR__ . '/new-index.php';
       exit;
   }
   ```

4. Change nothing else in `src/index.php`.

## Acceptance

- Without `?new=1`, the old Angular app works exactly as before.
- `?new=1` has no effect yet because `src/new-index.php` does not exist.
- No output or whitespace appears before the existing `header()` calls.

## Verify

Open `/`, `/sessions`, `/join`, `/session/<id>`, and `/member/<id>/<mid>`.
Check the browser console. Confirm the old app still loads its CDN scripts.

## Commit

```text
chore(frontend): add temporary phase 2 frontend switch
```
