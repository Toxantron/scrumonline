# Migration Task 23 — Cutover and legacy cleanup

**Depends on:** Tasks 01–22
**Modify:** `src/index.php`
**Delete:** `src/new-index.php`, legacy AngularJS files, `src/templates/`
**Read first:** `src/index.php`, `src/new-index.php`, `src/views/`,
`src/js/layout.js`, `src/js/pages/`, `src/js/plugins/`

## Goal

Make the new frontend the default entry point and remove the old AngularJS
frontend. The backend and API stay unchanged.

## Part A — Cutover

1. Replace the entire contents of `src/index.php` with the entire contents of
   `src/new-index.php`.

   On a shell:

   ```bash
   cp src/new-index.php src/index.php
   rm src/new-index.php
   ```

   On PowerShell:

   ```powershell
   Copy-Item src/new-index.php src/index.php -Force
   Remove-Item src/new-index.php
   ```

2. The temporary `?new=1` switch and the `scrum_frontend` cookie must not remain
   in `src/index.php`. Replacing the file already removes them.
3. Clear the `scrum_frontend` cookie in your browser.
4. Do not change the CSP headers, router include, source registry include, or
   layout include during the copy.

## Part B — Delete legacy files

Delete:

- `src/js/main.js`
- `src/js/bootstrap.js`
- `src/js/bootstrap.min.js`
- `src/js/npm.js`
- `src/js/modernizr-2.8.3.min.js`
- `src/js/J2M.js`
- `src/js/jira-plugin.js`
- `src/js/github-plugin.js`
- `src/js/gitlab-plugin.js`
- the whole `src/templates/` directory

Do **not** delete:

- `src/css/bootstrap*.css` or the font files
- `src/js/vendor/showdown.min.js` or `src/js/vendor/purify.min.js`
- `src/js/lib/`, `src/js/components/`, `src/js/pages/`, `src/js/plugins/`
- `src/views/`
- `src/api.php`, `src/bootstrap.php`, `src/controllers/`, `src/model/`

## Part C — Verify no references remain

Run these checks after the deletion:

```bash
grep -R "templates/\|main\.js\|bootstrap\.min\.js\|modernizr\|J2M\.js\|jira-plugin\|github-plugin\|gitlab-plugin" \
  src/index.php src/views src/js src/api.php
```

```bash
grep -R "angular\|ng-\|jquery\|\$http\|ngInclude\|scrum\.sources" \
  src --exclude-dir=vendor --exclude="*.css" --exclude="*.map"
```

Both commands must return no runtime references. If something remains, fix it
before committing.

Lint all PHP files:

```bash
find src -name "*.php" -print0 | xargs -0 -n1 php -l
```

If PHP is only available in the container, use:

```bash
docker compose exec app-web sh -c 'find src -name "*.php" -print0 | xargs -0 -n1 php -l'
```

## Part D — Test

1. Start the stack and open `/` without any query parameter.
2. Confirm the new frontend is served.
3. Test all routes and the main matrix again.
4. Confirm the served HTML contains no Angular script tags, no `ng-`
   attributes, and no CDN script tags.
5. Confirm the browser console has no errors, no 404s, and no CSP violations.

## Acceptance

- `src/index.php` is the new entry point and contains no temporary switch.
- `src/new-index.php` is gone.
- The legacy files and `src/templates/` are gone.
- The app still works and serves the new frontend by default.
- No runtime reference to a deleted file remains.
- CSS, fonts, vendor libraries, views, and new JavaScript modules are untouched.

## Commit

Use two commits:

```text
feat(frontend): serve new frontend by default
```

```text
refactor(frontend): remove legacy angularjs frontend
```
