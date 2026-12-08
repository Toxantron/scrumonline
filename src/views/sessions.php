<?php defined('SCRUMONLINE') || exit; ?>
<div class="row">
  <div class="col-xs-12 col-md-8 col-md-offset-2">
    <span class="session-private"><strong class="hidden-xs">Private</strong></span>
    <span class="session-list left"><strong>Name</strong></span>
    <span class="session-list center"><strong>Members</strong></span>
    <span class="session-list right"><strong>Options</strong></span>
    <div id="session-list-error" class="alert alert-danger" style="display: none;"></div>
    <div id="session-list-empty" class="alert alert-info" style="display: none;">No active sessions found.</div>
    <div id="session-list" class="list-group">
      <!-- Session rows will be inserted here dynamically -->
    </div>
  </div>
</div>

<template id="session-row-template">
  <div class="list-group-item slim">
    <div>
      <span class="session-private"><span data-role="lock"></span></span>
      <span class="session-list left"><strong data-role="name"></strong></span>
      <span class="session-list center"><strong data-role="member-count"></strong></span>
      <span class="session-list right">
        <button type="button" class="btn btn-default" data-action="open">Open</button>
        <button type="button" class="btn btn-default" data-action="join">Join</button>
      </span>
    </div>
    <div data-role="password-form" style="display: none;">
      <form data-role="password-form-element" class="form-inline">
        <div class="form-group has-feedback" data-role="password-group">
          <label for="topic">Password:</label>
          <input type="password" class="form-control" data-role="password">
          <span class="glyphicon glyphicon-remove form-control-feedback" aria-hidden="true" data-role="password-error" style="display: none;"></span>
        </div>
        <button type="button" class="btn btn-default" data-action="continue">Continue</button>
        <button type="button" class="btn btn-default" data-action="cancel">Cancel</button>
      </form>
    </div>
  </div>
</template>