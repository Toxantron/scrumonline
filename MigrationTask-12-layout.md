# Migration Task 12 — Layout shell, navbar, and cookie notice

**Depends on:** Task 05
**Create:** `src/views/layout.php`, `src/js/layout.js`,
`src/js/components/cookie-notice.js`
**Read first:** `src/index.php` (head, navbar, footer scripts),
`src/views/partials/cookie-notice.php`, `src/css/scrumonline.css`

## Goal

Create the shared HTML shell for the new frontend and the small amount of
JavaScript needed for the navbar, dropdowns, and local cookie notice.

## Part A — `src/views/layout.php`

1. Start with defaults and the guard:

   ```php
   <?php
   defined('SCRUMONLINE') || exit;
   $page = $page ?? 'not-found';
   $title = $title ?? 'Scrum Online';
   $view = $view ?? 'not-found.php';
   $pageScript = $pageScript ?? null;
   $pluginScripts = $pluginScripts ?? [];
   $sessionId = $sessionId ?? '';
   $memberId = $memberId ?? '';
   $joinId = $joinId ?? '';
   $e = static fn($value): string => htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
   ?>
   ```

2. Output the HTML head. Keep the existing meta tags and CSS order:

   - `<!doctype html>`
   - `<html lang="en">` (no `no-js` class)
   - charset, `<base href="/">`, title, description, viewport, apple-touch-icon
   - `/css/bootstrap.min.css`, `/css/main.css`, `/css/normalize.css`,
     `/css/scrumonline.css`
   - no Modernizr

3. Body data attributes:

   ```html
   <body
     data-page="<?= $e($page) ?>"
     data-session-id="<?= $e($sessionId) ?>"
     data-member-id="<?= $e($memberId) ?>"
     data-join-id="<?= $e($joinId) ?>"
   >
   ```

4. Keep the fork banner when
   `!empty($layout_switch['enable_fork_banner'])`. Use the same markup and link
   as the old `index.php`.

5. Navbar:

   - same Bootstrap markup and classes
   - toggle button `#navbar-toggle`, `type="button"`, no `data-toggle`,
     `aria-controls="navbar"`, `aria-expanded="false"`
   - brand link `/`
   - `#navbar` with a static `<a href="/sessions">Sessions</a>` link
   - no other dynamic navigation

6. Main content:

   ```html
   <main id="main" class="container-fluid main">
     <?php include __DIR__ . '/' . $view; ?>
   </main>
   ```

7. Include the cookie notice partial before the scripts:

   ```php
   <?php include __DIR__ . '/partials/cookie-notice.php'; ?>
   ```

8. Scripts in this exact order:

   ```html
   <script src="/js/vendor/showdown.min.js"></script>
   <script src="/js/vendor/purify.min.js"></script>
   <script type="module" src="/js/layout.js"></script>
   <?php foreach ($pluginScripts as $script): ?>
     <script type="module" src="<?= $e($script) ?>"></script>
   <?php endforeach; ?>
   <?php if ($pageScript): ?>
     <script type="module" src="/js/pages/<?= $e($pageScript) ?>"></script>
   <?php endif; ?>
   ```

   The classic vendor scripts execute before the deferred modules. Plugin
   modules register before the page module runs.

9. Do not add inline scripts, inline event handlers, or CDN links.

## Part B — `src/js/components/cookie-notice.js`

```js
export function initCookieNotice() {
  const notice = document.getElementById('cookie-notice');
  if (!notice) return;

  let dismissed = false;
  try {
    dismissed = localStorage.getItem('scrum-cookie-notice') === 'dismissed';
  } catch {
    dismissed = false;
  }

  if (!dismissed) notice.hidden = false;

  const button = document.getElementById('cookie-notice-dismiss');
  if (button) {
    button.addEventListener('click', () => {
      notice.hidden = true;
      try {
        localStorage.setItem('scrum-cookie-notice', 'dismissed');
      } catch {
        // Storage can be unavailable in private mode; hiding is enough.
      }
    });
  }
}
```

## Part C — `src/js/layout.js`

Implement three functions and call them at the end of the module:

1. `initNavbar()`:

   - get `#navbar-toggle` and `#navbar`
   - on toggle click: toggle `.in` on the navbar, toggle `.collapsed` on the
     button, and set `aria-expanded` to the new state

2. `initDropdowns()`:

   - delegate clicks on `[data-action="toggle-dropdown"]`
   - toggle `.open` on the closest `.dropdown`
   - set `aria-expanded` on the toggle
   - call `event.preventDefault()`
   - close every `.dropdown.open` when clicking outside a dropdown
   - close every `.dropdown.open` on Escape

3. `initCookieNotice()` imported from `./components/cookie-notice.js`.

Use `event.target.closest(...)`. Do not use jQuery or Bootstrap JavaScript.

## Acceptance

- The layout contains no inline script and no CDN link.
- The script order is vendor -> layout -> plugins -> page.
- The navbar toggle works with the Bootstrap 3 `.in` class.
- Dropdowns open and close without Bootstrap JavaScript.
- The cookie notice can be dismissed and stays dismissed.
- `#main` contains the requested view.

## Verify

Syntax-check the PHP file and review the generated markup after Task 13. For the
JavaScript, confirm there are no syntax errors in the browser console.

```bash
php -l src/views/layout.php
```

## Commit

```text
feat(frontend): add layout shell and local cookie notice
```
