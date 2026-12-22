<?php defined('SCRUMONLINE') || exit; ?>
<!-- Initial screen till static information was put in -->
<div id="github-config">
  <div class="row">
    <div class="col-xs-12">
      <div id="github-error" class="alert alert-danger" hidden></div>
    </div>
  </div>

  <form id="github-form" role="form">
    <div class="row">
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="github-repo">Repo:</label>
          <input type="text" id="github-repo" class="form-control" placeholder="Toxantron/scrumonline">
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
          <input type="text" id="github-user" class="form-control">
        </div>
      </div>
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="github-password">Password:</label>
          <input type="password" id="github-password" class="form-control">
        </div>
      </div>
    </div>
    <button type="submit" id="github-load" class="btn btn-default">Load issues</button>
  </form>
</div>

<!-- Screen after static process was completed -->
<div id="github-loaded" hidden>
  <div class="row">
    <div class="col-xs-4">
      <div id="github-issues" class="list-group issue-list"></div>
    </div>
    <div class="col-xs-8">
      <div id="github-issue" hidden>
        <div class="row">
          <div class="col-xs-1">
            <img id="github-avatar" class="issue-avatar" alt="" hidden>
          </div>
          <div class="col-xs-11">
            <h2><a id="github-title-link" href="#" target="_blank" rel="noopener noreferrer"><span id="github-title"></span></a></h2>
          </div>
        </div>
        <p id="github-labels"></p>

        <div class="panel panel-default">
          <div class="panel-heading">
            <span id="github-creator"></span> created issue on <span id="github-created"></span>
          </div>
          <div id="github-body" class="panel-body issue-description" style="white-space: pre-line"></div>
        </div>

        <button type="button" id="github-start" class="btn btn-default">Start</button>
        <button type="button" id="github-stop" class="btn btn-default">Stop</button>
      </div>
    </div>
  </div>
</div>
