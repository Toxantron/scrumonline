# Migration Task 07 — Default, add, and JIRA source views

**Depends on:** Task 05
**Create:** `src/views/sources/default.php`,
`src/views/sources/add.php`, `src/views/sources/jira.php`
**Read first:** `src/templates/default_source.html`,
`src/templates/add_source.html`, `src/templates/jira_source.html`

## Goal

Render the default poll form, the contribution note, and the JIRA panel with
plain PHP. The master shell in Task 9 wraps these files in source panels.

## Part A — `src/views/sources/default.php`

```php
<?php defined('SCRUMONLINE') || exit; ?>
<form id="default-form" role="form" class="form-inline storysetter">
  <div class="form-group">
    <label for="default-topic">Story:</label>
    <input type="text" class="form-control" id="default-topic"
           placeholder="#4711 Create foo" autocomplete="off">
  </div>
  <div class="form-group">
    <label for="default-description">Description:</label>
    <input type="text" class="form-control" id="default-description"
           placeholder="The user can create an awesome foo" autocomplete="off">
  </div>
  <button type="submit" class="btn btn-default" id="default-start">Start</button>
  <button type="button" class="btn btn-default" id="default-stop">Stop</button>
</form>
```

## Part B — `src/views/sources/add.php`

```php
<?php defined('SCRUMONLINE') || exit; ?>
<p>
  Would like to contribute a ticketing system? Check out the
  <a target="_blank" rel="noopener noreferrer"
     href="https://github.com/Toxantron/scrumonline/blob/master/doc/Developer-Documentation.md">github repo.</a>
</p>
```

## Part C — `src/views/sources/jira.php`

Create the panel with exactly these states and IDs. Keep the old Bootstrap
row/column classes and placeholders.

```php
<?php defined('SCRUMONLINE') || exit; ?>
<div id="jira-config">
  <div class="alert alert-danger" id="jira-error" hidden></div>

  <form id="jira-form" role="form">
    <div class="row">
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="jira-base-url">JIRA base url:</label>
          <input type="text" class="form-control" id="jira-base-url"
                 placeholder="http://jira.atlassian.net" autocomplete="off">
        </div>
      </div>
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="jira-project">Project</label>
          <input type="text" class="form-control" id="jira-project"
                 placeholder="MYPROJECT" autocomplete="off">
        </div>
      </div>
    </div>

    <div class="row">
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="jira-username">Username:</label>
          <input type="text" class="form-control" id="jira-username"
                 placeholder="username" autocomplete="username">
        </div>
      </div>
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="jira-password">Password</label>
          <input type="password" class="form-control" id="jira-password"
                 placeholder="password" autocomplete="current-password">
        </div>
      </div>
    </div>

    <div class="row">
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="jira-jql">JQL</label>
          <input type="text" class="form-control" id="jira-jql"
                 value="issuetype=story and status=backlog" autocomplete="off">
        </div>
      </div>
    </div>

    <button type="submit" class="btn btn-default" id="jira-load">
      Load issues
    </button>
  </form>
</div>

<div id="jira-loaded" hidden>
  <div class="row form-group">
    <div class="col-xs-6 col-xs-offset-3 col-md-6 col-md-offset-3">
      <button type="button" class="btn btn-default btn-block" id="jira-reload">
        Reload
      </button>
    </div>
  </div>

  <div class="row">
    <div class="col-xs-4">
      <div class="list-group issue-list" id="jira-issues"></div>
    </div>

    <div class="col-xs-8">
      <div id="jira-issue" hidden>
        <div class="row">
          <div class="col-xs-1">
            <img id="jira-avatar" alt="" hidden>
          </div>
          <div class="col-xs-11">
            <h2>
              <a id="jira-key-link" href="#" target="_blank"
                 rel="noopener noreferrer"><span id="jira-key"></span></a>: <span id="jira-summary"></span>
            </h2>
          </div>
        </div>

        <div class="panel panel-default">
          <div class="panel-heading">
            <span id="jira-creator"></span> created issue on <span id="jira-created"></span>
          </div>
          <div class="panel-body" id="jira-description"
               style="white-space: pre-line"></div>
        </div>

        <button type="button" class="btn btn-default" id="jira-start">Start</button>
        <button type="button" class="btn btn-default" id="jira-stop">Stop</button>
      </div>
    </div>
  </div>
</div>
```

Do not keep `ng-*`, `ga-track-event`, or the old `disable_jira_fields`
condition. Show the base URL and project fields always. The avatar must start
without a `src` attribute and hidden.

## Acceptance

- All three files start with the guard.
- Every ID above is present exactly once.
- No Angular attributes.
- The layout and Bootstrap classes match the old panels.
- External links use `rel="noopener noreferrer"`.

## Verify

```bash
php -l src/views/sources/default.php
php -l src/views/sources/add.php
php -l src/views/sources/jira.php
```

Grep for `ng-` and `{{`. The result must be empty.

## Commit

```text
feat(frontend): add default, add and jira source views
```
