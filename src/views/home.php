<?php defined('SCRUMONLINE') || exit; ?>
<?php
$sets = $cardSets ?? [];
?>
<!-- Introduction -->
<div class="row">
  <article class="col-xs-12 col-lg-10 col-lg-offset-1">
    <p>
      <h2>Scrum Online</h2>
      Welcome to my open source Planning Poker® web app. Use of this app is free of charge for everyone. As a scrum master just start a named session 
      and invite your team to join you. It is recommended to display the scrum master view on the big screen (TV or projector) and let everyone else 
      join via smartphone. To join a session just enter the id displayed in the heading of the scrum master view or use the QR-Code.
    </p>
  </article>
</div>

<div class="row">
  <h2 class="col-xs-12 col-lg-10 col-lg-offset-1">Create or join a session</h2>
      
  <!-- Create session panel -->
  <div class="col-xs-12 col-sm-6 col-lg-5 col-lg-offset-1">
    <div class="panel panel-default">
      <div class="panel-heading">Create session</div>
      <div class="panel-body">  
        <form id="create-session-form" role="form">
          <div class="form-group" id="create-name-group" ng-class="{'has-error': create.nameError}">
            <label for="create-name">Session name:</label>
            <div class="has-feedback">
              <input type="text" id="create-name" class="form-control" name="create-name" placeholder="My session">
              <span id="create-name-error" class="glyphicon glyphicon-remove form-control-feedback" aria-hidden="true" hidden></span>
            </div>
          </div>
          <div class="form-group">
            <div class="clearfix">
              <label class="pull-left">Cards: <a target="_blank" href="<?= $src ?>/src/sample-config.php#L17" rel="noopener noreferrer">?</a></label>
              <label class="pull-right"><input type="checkbox" id="create-custom"> Custom cards</label>
            </div>
            <div class="dropdown" id="create-card-set-dropdown">
              <button id="create-card-set" class="btn btn-default dropdown-toggle" type="button" data-action="toggle-dropdown" aria-haspopup="true" aria-expanded="false">
                <span id="create-card-set-label"><?= isset($sets[0]) ? htmlspecialchars(html_entity_decode(implode(',', $sets[0]), ENT_QUOTES | ENT_HTML5, 'UTF-8')) : 'No card sets available' ?></span>
                <span class="caret"></span>
              </button>
              <ul id="create-card-set-menu" class="dropdown-menu">
                <?php foreach ($sets as $index => $set): ?>
                  <li <?= $index === 0 ? 'class="active"' : '' ?>>
                    <a class="selectable" href="#" data-card-set="<?= $index ?>"><?= htmlspecialchars(html_entity_decode(implode(',', $set), ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?></a>
                  </li>
                <?php endforeach; ?>
              </ul>
            </div>
            <div id="create-custom-group" hidden>
              <div class="has-feedback">
                <input type="text" id="create-custom-deck" class="form-control" name="create-custom-deck" aria-label="Custom cards (comma separated)" placeholder="1, 2, 3, 5, 8, 13, 21, 34, 55, 89">
                <span id="create-custom-error" class="glyphicon glyphicon-remove form-control-feedback" aria-hidden="true" hidden></span>
              </div>
            </div>
          </div>
          <div class="form-group">
            <label><input type="checkbox" id="create-private"> is private</label> 
          </div>
          <div class="form-group" id="create-password-group" hidden>
            <label for="create-password">Password:</label>
            <div class="has-feedback">
              <input type="password" id="create-password" class="form-control" name="create-password">
              <span id="create-password-error" class="glyphicon glyphicon-remove form-control-feedback" aria-hidden="true" hidden></span>
            </div>
          </div>
          <div id="create-error" class="alert alert-danger" hidden></div>
          <input type="submit" id="create-submit" class="btn btn-default" value="Create">
        </form>
      </div>
    </div>        
  </div>
            
  <!-- Join session panel -->
  <div class="col-xs-12 col-sm-6 col-lg-5">
    <?php include 'partials/join-form.php'; ?>
  </div>
</div>