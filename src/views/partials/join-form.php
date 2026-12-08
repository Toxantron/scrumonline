<?php defined('SCRUMONLINE') || exit; ?>
<form id="join-form" role="form">
  <div class="form-group" id="join-id-group" ng-class="{'has-error': join.idError}">
    <label>Session id:</label>
    <div class="has-feedback">
      <input type="text" id="join-id" class="form-control" name="join-id" value="<?= htmlspecialchars($joinId ?? '', ENT_QUOTES, 'UTF-8') ?>" placeholder="4711">
      <span id="join-id-error" class="glyphicon glyphicon-remove form-control-feedback" aria-hidden="true" style="display: none;"></span>
    </div>
  </div>
  <div class="form-group" id="join-name-group" ng-class="{'has-error': join.nameError}">
    <label>Your name:</label>
    <div class="has-feedback">
      <input type="text" id="join-name" class="form-control" name="join-name" value="<?= htmlspecialchars($_COOKIE['scrum_member_name'] ?? '', ENT_QUOTES, 'UTF-8') ?>" placeholder="John">
      <span id="join-name-error" class="glyphicon glyphicon-remove form-control-feedback" aria-hidden="true" style="display: none;"></span>
    </div>
  </div>
  <div class="form-group" id="join-password-group" style="display: none;">
    <label>Password:</label>
    <div class="has-feedback">
      <input type="password" id="join-password" class="form-control" name="join-password">
      <span id="join-password-error" class="glyphicon glyphicon-remove form-control-feedback" aria-hidden="true" style="display: none;"></span>
    </div>
  </div>
  <div id="join-error" class="alert alert-danger" style="display: none;"></div>
  <input type="submit" id="join-submit" class="btn btn-default" value="Join">
</form>