# Migration Task 05 — CSS rules, view guard, and shared partials

**Depends on:** Task 01
**Modify:** `src/css/scrumonline.css`
**Create:** `src/views/.htaccess`, `src/views/partials/cookie-notice.php`,
`src/views/partials/join-form.php`
**Read first:** `src/templates/home.php` (join panel),
`src/templates/join.php`, `src/templates/cookie_notice.php`,
`src/css/scrumonline.css`

## Goal

Add the two CSS rules the new frontend needs and the shared PHP fragments used
by the home and join pages. No page includes them yet.

## Part A — CSS

Append exactly these rules to the end of `src/css/scrumonline.css`. Do not change
any existing rule.

```css
/*
 * Keep the `hidden` attribute authoritative. Bootstrap sets display on
 * components such as .glyphicon and .btn, which would otherwise override
 * the browser's [hidden] rule.
 */
[hidden] {
  display: none !important;
}

/*
 * Local cookie notice (replaces the third-party cookieconsent banner)
 */
.cookie-notice {
  position: fixed;
  left: 10px;
  right: 10px;
  bottom: 10px;
  z-index: 1050;
  max-width: 700px;
  margin: 0 auto;
}
```

## Part B — View guard

Create `src/views/.htaccess` with:

```apache
Require all denied
```

This is Apache 2.4 syntax. The PHP guard constant remains the portable
protection on other web servers.

## Part C — `src/views/partials/join-form.php`

Create the shared join panel. Use exactly these IDs and keep the Bootstrap
classes from the old home/join panel.

```php
<?php
defined('SCRUMONLINE') || exit;
$joinId = $joinId ?? '';
$joinIdValue = ((int) $joinId) > 0 ? (string) ((int) $joinId) : '';
$memberName = (string) ($_COOKIE['scrum_member_name'] ?? '');
?>
<div class="panel panel-default">
  <div class="panel-heading">Join session</div>
  <div class="panel-body">
    <form id="join-form" role="form">
      <div class="form-group" id="join-id-group">
        <label for="join-id">Session id:</label>
        <div class="has-feedback">
          <input type="text" class="form-control" id="join-id"
                 value="<?= htmlspecialchars($joinIdValue, ENT_QUOTES, 'UTF-8') ?>"
                 placeholder="4711" inputmode="numeric" autocomplete="off">
          <span class="glyphicon glyphicon-remove form-control-feedback"
                id="join-id-error" hidden></span>
        </div>
      </div>

      <div class="form-group" id="join-name-group">
        <label for="join-name">Your name:</label>
        <div class="has-feedback">
          <input type="text" class="form-control" id="join-name"
                 value="<?= htmlspecialchars($memberName, ENT_QUOTES, 'UTF-8') ?>"
                 placeholder="John" autocomplete="name">
          <span class="glyphicon glyphicon-remove form-control-feedback"
                id="join-name-error" hidden></span>
        </div>
      </div>

      <div class="form-group" id="join-password-group" hidden>
        <label for="join-password">Password:</label>
        <div class="has-feedback">
          <input type="password" class="form-control" id="join-password"
                 autocomplete="current-password">
          <span class="glyphicon glyphicon-remove form-control-feedback"
                id="join-password-error" hidden></span>
        </div>
      </div>

      <div class="alert alert-danger" id="join-error" hidden></div>

      <button type="submit" class="btn btn-default" id="join-submit">Join</button>
    </form>
  </div>
</div>
```

## Part D — `src/views/partials/cookie-notice.php`

Create:

```php
<?php
defined('SCRUMONLINE') || exit;
$cookieDoc = rtrim((string) ($src ?? ''), '/');
$cookieDoc = $cookieDoc === '' ? '#' : $cookieDoc . '/doc/Cookies.md';
?>
<div id="cookie-notice" class="cookie-notice alert alert-info" hidden>
  <p>
    This site uses essential cookies to keep your session and your name
    between visits.
    <a href="<?= htmlspecialchars($cookieDoc, ENT_QUOTES, 'UTF-8') ?>"
       target="_blank" rel="noopener noreferrer">Learn more</a>.
    <button type="button" class="btn btn-default btn-xs"
            id="cookie-notice-dismiss">OK</button>
  </p>
</div>
```

## Acceptance

- `src/css/scrumonline.css` contains only the two new rules beyond the existing
  content.
- Both partials start with the guard constant.
- Every dynamic value is escaped.
- The join form has every ID listed above.
- The cookie notice uses no external CSS or JavaScript.
- No page includes these files yet.

## Verify

```bash
php -l src/views/partials/join-form.php
php -l src/views/partials/cookie-notice.php
git diff -- src/css/scrumonline.css
```

If PHP is not installed locally, use
`docker compose exec app-web php -l src/views/partials/join-form.php`.

## Commit

```text
feat(frontend): add view guard and shared partials
```
