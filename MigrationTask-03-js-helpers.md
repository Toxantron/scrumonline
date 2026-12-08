# Migration Task 03 — Core JavaScript helpers

**Depends on:** Task 02
**Create:** `src/js/lib/dom.js`, `src/js/lib/api.js`, `src/js/lib/cookies.js`,
`src/js/lib/format.js`, `src/js/lib/polling.js`
**Read first:** `src/js/main.js` (polling scale and API usage),
`doc/swagger.yaml`

## Goal

Add small, dependency-free ES modules used by every new page. Nothing imports
them yet, so the old app is unaffected.

## Required files

### `src/js/lib/dom.js`

```js
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) =>
  Array.from(root.querySelectorAll(selector));

export function setText(element, value) {
  if (element) element.textContent = value ?? '';
}

export function setHidden(element, hidden) {
  if (element) element.hidden = Boolean(hidden);
}

export function toggleClass(element, className, force) {
  if (element) element.classList.toggle(className, Boolean(force));
}

export function cloneTemplate(id) {
  const template = document.getElementById(id);
  if (!template || !template.content.firstElementChild) {
    throw new Error(`Missing template: ${id}`);
  }
  return template.content.firstElementChild.cloneNode(true);
}

export function decodeEntities(value) {
  const textarea = document.createElement('textarea');
  textarea.innerHTML = String(value ?? '');
  return textarea.value;
}

export function safeUrl(value, fallback = '#') {
  const text = String(value ?? '').trim();
  if (!text || text === '#') return fallback;
  try {
    const url = new URL(text, window.location.href);
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.href
      : fallback;
  } catch {
    return fallback;
  }
}
```

### `src/js/lib/api.js`

```js
async function request(url, options = {}) {
  const headers = {
    Accept: 'application/json',
    ...(options.headers || {}),
  };

  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message =
      data && typeof data === 'object' && data.error
        ? data.error
        : `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  get: (url, options = {}) => request(url, { ...options, method: 'GET' }),
  post: (url, body, options = {}) =>
    request(url, {
      ...options,
      method: 'POST',
      body: JSON.stringify(body ?? {}),
    }),
  put: (url, body, options = {}) =>
    request(url, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(body ?? {}),
    }),
  delete: (url, options = {}) =>
    request(url, { ...options, method: 'DELETE' }),
  postForm: (url, data, options = {}) =>
    request(url, {
      ...options,
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        ...(options.headers || {}),
      },
      body: new URLSearchParams(data).toString(),
    }),
};
```

### `src/js/lib/cookies.js`

```js
export function getCookie(name) {
  const prefix = `${name}=`;
  const match = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(prefix));
  return match ? match.slice(prefix.length) : '';
}
```

### `src/js/lib/format.js`

```js
export function formatClock(milliseconds) {
  return new Date(milliseconds).toISOString().slice(14, 19);
}

export function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(date);
}

export function debounce(fn, wait = 300) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}
```

### `src/js/lib/polling.js`

```js
export function createPoller({ interval, request, onResult, onError }) {
  const min = 1.0;
  const max = 5.0;
  let current = 2.5;
  let stopped = false;
  let timer = null;

  async function tick() {
    if (stopped) return;

    try {
      const result = await request();
      if (stopped) return;
      current = Math.max(min, current - 0.05);
      if (onResult) {
        Promise.resolve(onResult(result)).catch((error) => {
          console.warn('Poll result handler failed', error);
        });
      }
    } catch (error) {
      if (stopped) return;
      current = Math.min(max, current + 0.2);
      if (onError) onError(error);
    }

    schedule();
  }

  function schedule() {
    if (stopped) return;
    let delay = interval * current;
    if (!document.hasFocus()) delay *= 4;
    timer = window.setTimeout(tick, delay);
  }

  return {
    start() {
      if (stopped) return;
      tick();
    },
    stop() {
      stopped = true;
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    },
  };
}
```

## Acceptance

- All five files are valid ES modules.
- `api.js` always sends `credentials: 'same-origin'`.
- `api.js` throws an `Error` with `.status` and `.data` on HTTP errors.
- `decodeEntities` is the only `innerHTML` use in `dom.js`.
- No file imports these modules yet.
- No `eval`, `new Function`, or `document.write`.

## Verify

If Node is installed:

```bash
node --input-type=module --check < src/js/lib/api.js
node --input-type=module --check < src/js/lib/dom.js
node --input-type=module --check < src/js/lib/polling.js
```

Otherwise review the files and check for syntax errors in the browser console
after a later task imports them.

## Commit

```text
feat(frontend): add javascript helper modules
```
