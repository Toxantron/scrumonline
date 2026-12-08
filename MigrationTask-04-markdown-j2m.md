# Migration Task 04 — ES-module J2M and Markdown helper

**Depends on:** Task 02, Task 03
**Create:** `src/js/lib/j2m.js`, `src/js/lib/markdown.js`
**Read first:** `src/js/J2M.js`, `src/js/vendor/README.md`

## Goal

Make the existing JIRA-to-Markdown converter an ES module and add one safe
Markdown rendering helper. The old Angular app keeps using `src/js/J2M.js`.

## Part A — `src/js/lib/j2m.js`

1. Copy `src/js/J2M.js` to `src/js/lib/j2m.js`.
2. Remove the outer `(function() {` and the final export block that assigns
   `window.J2M` / `module.exports`.
3. Export both functions:

   ```js
   export function toM(input) { ... }
   export function toJ(input) { ... }
   ```

4. ES modules are strict mode. The copied code has implicit globals that would
   throw. Declare them at the top of each function:

   In `toM`:

   ```js
   let lines;
   let lines_to_remove;
   let line_content;
   let seperators;
   let header_line;
   ```

   In `toJ`:

   ```js
   let lines;
   let lines_to_remove;
   let line_content;
   ```

5. Remove the `console.log(seperators)` line.
6. Keep the rest of the conversion logic unchanged. Do not "improve" it.
7. Leave `src/js/J2M.js` in place; it is deleted at cutover.

## Part B — `src/js/lib/markdown.js`

Create:

```js
import { toM } from './j2m.js';

let converter = null;

function getConverter() {
  if (!converter) {
    converter = new window.showdown.Converter();
  }
  return converter;
}

export function sanitizeHtml(html) {
  return window.DOMPurify.sanitize(String(html ?? ''), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'],
  });
}

export function renderMarkdown(markdown) {
  return sanitizeHtml(getConverter().makeHtml(String(markdown ?? '')));
}

export function renderJiraMarkup(jiraText) {
  return renderMarkdown(toM(String(jiraText ?? '')));
}

export function setSafeHtml(element, html) {
  if (element) element.innerHTML = sanitizeHtml(html);
}
```

`window.showdown` and `window.DOMPurify` are provided by the vendored classic
scripts from Task 2. They must be loaded before any page module runs. The layout
in Task 12 guarantees that order.

## Acceptance

- `toM('*bold*')` returns the expected Markdown equivalent.
- `toM` and `toJ` do not throw on representative JIRA/Markdown input.
- No `window.J2M` assignment remains in `src/js/lib/j2m.js`.
- `setSafeHtml` is the only place in the new code that assigns HTML.
- `renderMarkdown` strips `<script>` and event handlers.
- No `eval`, `new Function`, or `document.write`.

## Verify

If Node is installed:

```bash
node --input-type=module -e "import {toM,toJ} from './src/js/lib/j2m.js'; console.log(toM('*bold*')); console.log(toJ('**bold**'));"
```

Otherwise review the files. Runtime Markdown testing happens after Task 13.

## Commit

```text
feat(frontend): add es module markdown and jira converter
```
