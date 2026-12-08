# Migration Task 01 — Foundation: vendors, CSS, and client helpers

**Depends on:** nothing
**Create:** `src/js/vendor/showdown.min.js`, `src/js/vendor/purify.min.js`,
`src/js/vendor/README.md`, `src/js/lib/dom.js`, `src/js/lib/api.js`,
`src/js/lib/cookies.js`, `src/js/lib/format.js`, `src/js/lib/polling.js`,
`src/js/lib/j2m.js`, `src/js/lib/markdown.js`, `src/views/.htaccess`
**Modify:** `src/css/scrumonline.css`
**Read first:** `src/js/J2M.js` only. The helper behaviour below is complete;
do not load `src/js/main.js` or `doc/swagger.yaml`. Append to the CSS without
reading the whole file.

## Goal

Add the only new static assets and the shared modules every page imports. No
page loads them yet, so the legacy frontend is unaffected until Task 5 replaces
the entry point.

## Key implementation notes

**Vendored libraries**

- Showdown 2.1.0 from
  `https://cdn.jsdelivr.net/npm/showdown@2.1.0/dist/showdown.min.js`.
- DOMPurify 3.x from
  `https://cdn.jsdelivr.net/npm/dompurify@3.2.6/dist/purify.min.js` (latest 3.x
  patch is fine; the major version matters).
- Save both as minified JavaScript under `src/js/vendor/`. They must be larger
  than 10 KB and must not be an HTML error page.
- `README.md` records name, version, source URL, license, SHA-256, and the
  download command for each file.
- Do not add script tags yet. The layout in Task 2 loads them before modules.

**CSS**

Append exactly two rules to the end of `src/css/scrumonline.css`; do not change
an existing rule:

- `[hidden] { display: none !important; }` so Bootstrap's `display` rules cannot
  override the attribute.
- `.cookie-notice` fixed at the bottom, centred, `z-index: 1050`,
  `max-width: 700px`.

**View guard**

`src/views/.htaccess` contains `Require all denied` (Apache 2.4). The PHP guard
constant remains the portable protection on other servers.

**`dom.js`**

Export `$`, `$$`, `setText`, `setHidden`, `toggleClass`, `cloneTemplate`,
`decodeEntities`, and `safeUrl`.

- `cloneTemplate(id)` clones the first element child of a `<template>` and
  throws `Missing template: <id>` when absent.
- `decodeEntities` may use a temporary `<textarea>` and `innerHTML`; this is the
  only allowed `innerHTML` use outside `setSafeHtml`.
- `safeUrl(value, fallback = '#')` resolves relative URLs against the page and
  returns only `http:` or `https:` URLs.

**`api.js`**

- Export `api.get`, `api.post`, `api.put`, `api.delete`, and `api.postForm`.
- Always send `credentials: 'same-origin'`.
- JSON-encode object bodies and set `Content-Type: application/json`;
  `postForm` sends `application/x-www-form-urlencoded` for the JIRA endpoint.
- Parse the response as JSON when possible, otherwise as text.
- On non-2xx, throw an `Error` whose message is `data.error` when present,
  otherwise `Request failed (<status>)`; attach `.status` and `.data`.

**`cookies.js`**

`getCookie(name)` returns the raw cookie value or `''`. Do not decode it; the
master builder encodes the token when composing the invite URL.

**`format.js`**

- `formatClock(milliseconds)` returns zero-padded `mm:ss` using
  `new Date(ms).toISOString().slice(14, 19)`.
- `formatDate(value)` returns a localized medium date and time, or `''` for an
  empty or invalid value.
- `debounce(fn, wait = 300)` clears and restarts the timer.

**`polling.js`**

`createPoller({ interval, request, onResult, onError })`:

- Start the scale at 2.5, minimum 1.0, maximum 5.0.
- On success subtract 0.05; on failure add 0.2.
- Multiply the delay by 4 when `document.hasFocus()` is false.
- Schedule the next tick only after the current request settles; never overlap.
- `start()` performs an immediate tick. `stop()` is terminal and clears the
  timer. A handler rejection is logged and does not stop polling.

**`j2m.js`**

Port `src/js/J2M.js`:

- Remove the IIFE and the `window.J2M` / `module.exports` block.
- Export named `toM` and `toJ`.
- ES modules are strict. Declare the implicit locals at the top of each
  function: `toM` needs `lines`, `lines_to_remove`, `line_content`,
  `seperators`, `header_line`; `toJ` needs `lines`, `lines_to_remove`,
  `line_content`.
- Remove `console.log(seperators)`. Keep the conversion logic and its `var`
  statements unchanged. Do not delete the legacy `src/js/J2M.js` in this task.

**`markdown.js`**

- Import `toM` from `./j2m.js`.
- Create the Showdown converter lazily from `window.showdown.Converter`.
- `sanitizeHtml(html)` calls `window.DOMPurify.sanitize` with the HTML profile
  and forbids `script`, `style`, `iframe`, `object`, and `embed`.
- Export `renderMarkdown`, `renderJiraMarkup`, and `setSafeHtml`. Only
  `setSafeHtml` may assign `innerHTML`.
- `window.showdown` and `window.DOMPurify` come from the classic vendor scripts;
  Task 2's layout guarantees they run before the module scripts.

## Acceptance

- Both vendor files are JavaScript larger than 10 KB; `README.md` records
  versions and checksums.
- The CSS diff contains only the two new rules.
- `src/views/.htaccess` denies direct access.
- The helper modules are valid ES modules with the signatures above.
- `api.js` sends same-origin credentials and exposes `.status` / `.data`.
- `toM` and `toJ` export correctly and do not throw on representative input.
- The sanitiser strips `<script>` and event handlers.
- No `eval`, `new Function`, or `document.write`; no `innerHTML` outside
  `decodeEntities` and `setSafeHtml`.
- No page imports these modules yet.

## Verify

```bash
Get-FileHash src/js/vendor/showdown.min.js -Algorithm SHA256
Get-FileHash src/js/vendor/purify.min.js -Algorithm SHA256
git diff -- src/css/scrumonline.css
```

If Node is installed:

```bash
node --input-type=module --check < src/js/lib/api.js
node --input-type=module --check < src/js/lib/dom.js
node --input-type=module -e "import {toM,toJ} from './src/js/lib/j2m.js'; console.log(toM('*bold*')); console.log(toJ('**bold**'));"
```

Otherwise review the files and check the browser console after Task 5 loads
them. Grep the new code only:

```bash
grep -R "innerHTML\|eval\|new Function\|document.write" src/js --exclude-dir=vendor
```

## Commit

```text
feat(frontend): add vendors and shared client helpers
```
