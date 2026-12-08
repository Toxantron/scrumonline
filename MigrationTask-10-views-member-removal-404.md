# Migration Task 10 — Member, removal, and not-found views

**Depends on:** Task 05
**Create:** `src/views/member.php`, `src/views/removal.php`,
`src/views/not-found.php`
**Read first:** `src/templates/member.php`, `src/templates/removal.html`,
`src/templates/404.html`

## Goal

Render the member voting page, the removal notice, and the 404 page with PHP.
Remove every Angular attribute.

## Part A — `src/views/member.php`

```php
<?php defined('SCRUMONLINE') || exit; ?>
<div class="panel panel-default">
  <div class="panel-heading">
    <div class="row">
      <a id="member-topic-link" href="#" target="_blank"
         rel="noopener noreferrer">
        <h2 class="col-xs-10" id="member-topic"></h2>
      </a>
      <div class="col-xs-2">
        <div id="member-leave" class="leave remove selectable">
          <span class="glyphicon glyphicon-remove"></span>
        </div>
      </div>
    </div>
  </div>
  <div class="panel-body" style="white-space: pre-line">
    <div id="member-description"></div>
  </div>
</div>

<div class="alert alert-danger" id="member-error" hidden></div>

<div class="row" id="member-cards"></div>

<template id="member-card-template">
  <div class="col-lg-2 col-md-3 col-xs-4">
    <div class="card-container">
      <div class="card selectable" data-role="card">
        <div class="inner">
          <span class="card-label" data-role="value"></span>
        </div>
      </div>
    </div>
  </div>
</template>

<div class="row">
  <h2 class="col-xs-12">How to:</h2>
  <p class="col-xs-12">
    Votes can only be placed during an active poll. That means as long as the
    master has not started a poll or all votes have been placed, you can not
    vote! When you select a card it is highlighted in red, meaning that your
    vote is processed by the server. If it was placed successfully the card is
    highlighted green as feedback. Until everyone has placed their vote you can
    still change it. When the last person votes the poll is closed.
  </p>
</div>
```

Keep the existing column and card classes. Do not add an `id` inside the
template.

## Part B — `src/views/removal.php`

```php
<?php defined('SCRUMONLINE') || exit; ?>
<div class="alert alert-warning removal">
  <p>You were removed from the session!</p>
</div>
```

## Part C — `src/views/not-found.php`

```php
<?php defined('SCRUMONLINE') || exit; ?>
<h1>Page Not Found</h1>
<p>
  Sorry, but the page you were trying to view does not exist. This can also
  happen when you tried to access a private session directly. Please use the
  <a href="/sessions">Sessions</a> view to enter the password and access the
  session.
</p>
```

## Acceptance

- All three files start with the guard.
- The member view has `#member-topic-link`, `#member-topic`,
  `#member-description`, `#member-leave`, `#member-error`, `#member-cards`, and
  `#member-card-template`.
- The card template contains `data-role="card"` and `data-role="value"`.
- No Angular attributes.
- The 404 view keeps the `/sessions` link.

## Verify

```bash
php -l src/views/member.php
php -l src/views/removal.php
php -l src/views/not-found.php
```

Grep for `ng-` and `{{`. The result must be empty.

## Commit

```text
feat(frontend): add member, removal and not-found views
```
