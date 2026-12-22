<?php defined('SCRUMONLINE') || exit; ?>
<!-- Initial screen till static information was put in -->
<div id="jira-config">
  <div class="row">
    <div class="col-xs-12">
      <div id="jira-error" class="alert alert-danger" hidden></div>
    </div>
  </div>

  <form id="jira-form" role="form">
    <?php if (empty(($jiraConfiguration ?? [])['disable_jira_fields'])): ?>
    <div class="row">
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="jira-base-url">JIRA base url:</label>
          <input type="text" id="jira-base-url" class="form-control" placeholder="http://jira.atlassian.net">
        </div>
      </div>
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="jira-project">Project</label>
          <input type="text" id="jira-project" class="form-control" placeholder="MYPROJECT">
        </div>
      </div>
    </div>
    <?php endif; ?>

    <div class="row">
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="jira-username">Username:</label>
          <input type="text" id="jira-username" class="form-control" placeholder="username">
        </div>
      </div>
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="jira-password">Password</label>
          <input type="password" id="jira-password" class="form-control" placeholder="password">
        </div>
      </div>
    </div>
    <div class="row">
      <div class="col-xs-12 col-md-6">
        <div class="form-group">
          <label for="jira-jql">JQL</label>
          <input type="text" id="jira-jql" class="form-control" placeholder="JQL EXAMPLE TODO" value="issuetype=story and status=backlog">
        </div>
      </div>
    </div>
    <button type="submit" id="jira-load" class="btn btn-default">Load issues</button>
  </form>
</div>

<!-- Screen after static process was completed -->
<div id="jira-loaded" hidden>
  <div class="row form-group">
    <div class="col-xs-6 col-xs-offset-3 col-md-6 col-md-offset-3">
      <button type="button" id="jira-reload" class="btn btn-default btn-block">Reload</button>
    </div>
  </div>
  <div class="row">
    <div class="col-xs-4">
      <div id="jira-issues" class="list-group issue-list"></div>
    </div>
    <div class="col-xs-8">
      <div id="jira-issue" hidden>
        <div class="row">
          <div class="col-xs-1">
            <img id="jira-avatar" class="issue-avatar" alt="" hidden>
          </div>
          <div class="col-xs-11">
            <h2><a id="jira-key-link" href="#" target="_blank" rel="noopener noreferrer"><span id="jira-key"></span></a>: <span id="jira-summary"></span></h2>
          </div>
        </div>

        <div class="panel panel-default">
          <div class="panel-heading">
            <span id="jira-creator"></span> created issue on <span id="jira-created"></span>
          </div>
          <div id="jira-description" class="panel-body issue-description" style="white-space: pre-line"></div>
        </div>

        <button type="button" id="jira-start" class="btn btn-default">Start</button>
        <button type="button" id="jira-stop" class="btn btn-default">Stop</button>
      </div>
    </div>
  </div>
</div>
