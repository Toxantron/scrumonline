# Migration Task 08 — GitHub and GitLab source views

**Depends on:** Task 05
**Create:** `src/views/sources/github.php`,
`src/views/sources/gitlab.php`
**Read first:** `src/templates/github_source.html`,
`src/templates/gitlab_source.html`

## Goal

Render the GitHub and GitLab panels with plain PHP. The master shell in Task 9
wraps these files in source panels.

## Part A — `src/views/sources/github.php`

```php
<?php defined('SCRUMONLINE') || exit; ?>
<div id="github-config">
  <div class="alert alert-danger" id="github-error" hidden></div>

  <form id="github-form" role="form">
    <div class="row">
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="github-repo">Repo:</label>
          <input type="text" class="form-control" id="github-repo"
                 placeholder="Toxantron/scrumonline" autocomplete="off">
        </div>
      </div>
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label><input type="checkbox" id="github-private"> is private</label>
        </div>
      </div>
    </div>

    <div class="row" id="github-auth" hidden>
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="github-user">User:</label>
          <input type="text" class="form-control" id="github-user"
                 autocomplete="username">
        </div>
      </div>
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="github-password">Password:</label>
          <input type="password" class="form-control" id="github-password"
                 autocomplete="current-password">
        </div>
      </div>
    </div>

    <button type="submit" class="btn btn-default" id="github-load">
      Load issues
    </button>
  </form>
</div>

<div id="github-loaded" hidden>
  <div class="row">
    <div class="col-xs-4">
      <div class="list-group issue-list" id="github-issues"></div>
    </div>

    <div class="col-xs-8">
      <div id="github-issue" hidden>
        <div class="row">
          <div class="col-xs-1">
            <img id="github-avatar" alt="" hidden>
          </div>
          <div class="col-xs-11">
            <h2>
              <a id="github-title-link" href="#" target="_blank"
                 rel="noopener noreferrer"></a>: <span id="github-title"></span>
            </h2>
          </div>
        </div>

        <p id="github-labels"></p>

        <div class="panel panel-default">
          <div class="panel-heading">
            <span id="github-creator"></span> created issue on <span id="github-created"></span>
          </div>
          <div class="panel-body" id="github-body"
               style="white-space: pre-line"></div>
        </div>

        <button type="button" class="btn btn-default" id="github-start">Start</button>
        <button type="button" class="btn btn-default" id="github-stop">Stop</button>
      </div>
    </div>
  </div>
</div>
```

## Part B — `src/views/sources/gitlab.php`

```php
<?php defined('SCRUMONLINE') || exit; ?>
<div id="gitlab-config">
  <div class="alert alert-danger" id="gitlab-error" hidden></div>

  <form id="gitlab-form" role="form">
    <div class="row">
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="gitlab-server">Server:</label>
          <input type="text" class="form-control" id="gitlab-server"
                 value="https://gitlab.com/" autocomplete="off">
        </div>
      </div>
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="gitlab-repo">Repo:</label>
          <input type="text" class="form-control" id="gitlab-repo"
                 placeholder="user/repo" autocomplete="off">
        </div>
      </div>
    </div>

    <div class="row">
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label><input type="checkbox" id="gitlab-private"> is private</label>
        </div>
      </div>
      <div class="col-xs-12 col-md-6" id="gitlab-auth" hidden>
        <div class="form-group">
          <label for="gitlab-token">Token:
            <a target="_blank" rel="noopener noreferrer"
               href="https://docs.gitlab.com/ee/user/profile/personal_access_tokens.html">?</a>
          </label>
          <input type="password" class="form-control" id="gitlab-token"
                 autocomplete="off">
        </div>
      </div>
    </div>

    <button type="submit" class="btn btn-default" id="gitlab-load">
      Load issues
    </button>
  </form>
</div>

<div id="gitlab-loaded" hidden>
  <div class="row">
    <div class="col-xs-4">
      <div class="list-group issue-list" id="gitlab-issues"></div>
    </div>

    <div class="col-xs-8">
      <div id="gitlab-issue" hidden>
        <div class="row">
          <div class="col-xs-1">
            <img id="gitlab-avatar" alt="" style="width: 100%" hidden>
          </div>
          <div class="col-xs-11">
            <h2>
              <a id="gitlab-title-link" href="#" target="_blank"
                 rel="noopener noreferrer"></a>: <span id="gitlab-title"></span>
            </h2>
          </div>
        </div>

        <p id="gitlab-labels"></p>

        <div class="panel panel-default">
          <div class="panel-heading">
            <span id="gitlab-author"></span> created issue on <span id="gitlab-created"></span>
          </div>
          <div class="panel-body" id="gitlab-description"
               style="white-space: pre-line"></div>
        </div>

        <button type="button" class="btn btn-default" id="gitlab-start">Start</button>
        <button type="button" class="btn btn-default" id="gitlab-stop">Stop</button>
      </div>
    </div>
  </div>
</div>
```

## Acceptance

- Both files start with the guard.
- Every ID above is present exactly once.
- No Angular attributes.
- Avatars start without a `src` attribute and hidden.
- External links use `rel="noopener noreferrer"`.
- The Bootstrap classes match the old panels.

## Verify

```bash
php -l src/views/sources/github.php
php -l src/views/sources/gitlab.php
```

Grep for `ng-` and `{{`. The result must be empty.

## Commit

```text
feat(frontend): add github and gitlab source views
```
