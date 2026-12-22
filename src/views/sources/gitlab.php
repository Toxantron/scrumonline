<?php defined('SCRUMONLINE') || exit; ?>
<!-- Initial screen till static information was put in -->
<div id="gitlab-config">
  <div class="row">
    <div class="col-xs-12">
      <div id="gitlab-error" class="alert alert-danger" hidden></div>
    </div>
  </div>

  <form id="gitlab-form" role="form">
    <div class="row">
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="gitlab-server">Server:</label>
          <input type="text" id="gitlab-server" class="form-control" placeholder="https://gitlab.com/" value="https://gitlab.com/">
        </div>
      </div>
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="gitlab-repo">Repo:</label>
          <input type="text" id="gitlab-repo" class="form-control" placeholder="user/repo">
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
          <label for="gitlab-token">Token: <a target="_blank" href="https://docs.gitlab.com/ee/user/profile/personal_access_tokens.html" rel="noopener noreferrer">?</a></label>
          <input type="text" id="gitlab-token" class="form-control">
        </div>
      </div>
    </div>
    <button type="submit" id="gitlab-load" class="btn btn-default">Load issues</button>
  </form>
</div>

<!-- Screen after static process was completed -->
<div id="gitlab-loaded" hidden>
  <div class="row">
    <div class="col-xs-4">
      <div id="gitlab-issues" class="list-group issue-list"></div>
    </div>
    <div class="col-xs-8">
      <div id="gitlab-issue" hidden>
        <div class="row">
          <div class="col-xs-1">
            <img id="gitlab-avatar" class="issue-avatar" alt="" hidden>
          </div>
          <div class="col-xs-11">
            <h2><a id="gitlab-title-link" href="#" target="_blank" rel="noopener noreferrer"><span id="gitlab-title"></span></a></h2>
          </div>
        </div>
        <p id="gitlab-labels"></p>

        <div class="panel panel-default">
          <div class="panel-heading">
            <span id="gitlab-author"></span> created issue on <span id="gitlab-created"></span>
          </div>
          <div id="gitlab-description" class="panel-body issue-description" style="white-space: pre-line"></div>
        </div>

        <button type="button" id="gitlab-start" class="btn btn-default">Start</button>
        <button type="button" id="gitlab-stop" class="btn btn-default">Stop</button>
      </div>
    </div>
  </div>
</div>
