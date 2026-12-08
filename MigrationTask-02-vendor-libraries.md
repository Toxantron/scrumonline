# Migration Task 02 — Vendor Showdown and DOMPurify

**Depends on:** Task 01
**Create:** `src/js/vendor/showdown.min.js`, `src/js/vendor/purify.min.js`,
`src/js/vendor/README.md`
**Read first:** `src/templates/jira_source.html`,
`src/templates/github_source.html`, `src/templates/gitlab_source.html`

## Goal

Remove the Showdown CDN dependency and add a local HTML sanitiser before any new
Markdown rendering code is written.

## Do

1. Download Showdown 2.1.0:

   ```text
   https://cdn.jsdelivr.net/npm/showdown@2.1.0/dist/showdown.min.js
   ```

2. Download a current DOMPurify 3.x build:

   ```text
   https://cdn.jsdelivr.net/npm/dompurify@3.2.6/dist/purify.min.js
   ```

   If that exact patch does not exist, use the latest 3.x release. The major
   version matters, not the patch version.

3. Save both files under `src/js/vendor/`.

4. Create `src/js/vendor/README.md` and record for each library:

   - name and version
   - source URL
   - license
   - SHA-256 checksum
   - the command used to download it

5. Do not reference these files from `src/index.php` yet. The old app keeps
   using its current CDN Showdown until cutover.

## Acceptance

- Both files exist and are larger than 10 KB.
- Each file contains JavaScript, not an HTML error page.
- `README.md` records both versions and checksums.
- No other file changes.

## Verify

```bash
Get-FileHash src/js/vendor/showdown.min.js -Algorithm SHA256
Get-FileHash src/js/vendor/purify.min.js -Algorithm SHA256
```

Open the first lines of each file and confirm they are minified JavaScript.

## Commit

```text
chore(frontend): vendor showdown and dompurify
```
