<?php defined('SCRUMONLINE') || exit; ?>
<?php
require_once __DIR__ . '/source-registry.php';

$sources = $sources ?? scrum_active_sources($plugins ?? []);
$sessionId = $sessionId ?? '';
$host = $host ?? '';
$src = $src ?? '';
$joinBase = rtrim($host, '/') . '/join/';
// External statistics source links are only rendered when a docs base
// ($src) is configured; an empty base must not produce broken links.
$statisticsBase = $src === '' ? '' : rtrim($src, '/') . '/src/controllers/statistics';
?>
<!-- Headline -->
<div class="row">
  <div class="col-xs-12 col-sm-1">
    <button type="button" id="wipe-session" class="btn btn-lg btn-danger wipe">Wipe</button>
  </div>
  <div class="col-xs-10 col-sm-8 col-md-10">
    <h1><span id="session-id"><?= htmlspecialchars($sessionId, ENT_QUOTES, 'UTF-8') ?></span> - <span id="session-name"></span></h1>
  </div>
  <div class="hidden-xs col-sm-2 col-md-1">
    <h1 id="stopwatch">00:00</h1>
  </div>
</div>

<!-- Master errors -->
<div class="row">
  <div class="col-xs-12">
    <div id="master-error" class="alert alert-danger" hidden></div>
  </div>
</div>

<!-- Poll control -->
<div class="row topic">
  <div class="col-xs-12">
    <ul class="nav nav-tabs" id="source-tabs">
      <?php foreach ($sources as $index => $source): ?>
        <li data-source-id="<?= htmlspecialchars($source['id'], ENT_QUOTES, 'UTF-8') ?>"<?= $index === 0 ? ' class="active"' : '' ?>>
          <a class="selectable" href="#" data-action="select-source"><?= htmlspecialchars($source['name'], ENT_QUOTES, 'UTF-8') ?></a>
        </li>
      <?php endforeach; ?>
    </ul>
    <div id="ticketing" class="ticketing">
      <?php foreach ($sources as $index => $source): ?>
        <section class="source-panel" data-source-id="<?= htmlspecialchars($source['id'], ENT_QUOTES, 'UTF-8') ?>"<?= $index === 0 ? '' : ' hidden' ?>>
          <?php include __DIR__ . '/sources/' . $source['view']; ?>
        </section>
      <?php endforeach; ?>
    </div>
  </div>
</div>

<!-- Live poll view and statistics -->
<div class="row" id="live-poll" hidden>
  <div id="vote-cards" class="card-overview"></div>
</div>

<!-- Invite, team and statistics -->
<div class="row">
  <div id="invite" class="hidden-xs hidden-sm col-md-5" data-join-base="<?= htmlspecialchars($joinBase, ENT_QUOTES, 'UTF-8') ?>">
    <h2>Invite members</h2>
    <p>Invite members to join your session. Session id: <strong><?= htmlspecialchars($sessionId, ENT_QUOTES, 'UTF-8') ?></strong></p>
    <img id="join-qr" alt="" hidden>
    <p>Or send them this link: <a id="join-link" href="#"><?= htmlspecialchars($joinBase, ENT_QUOTES, 'UTF-8') ?></a></p>
  </div>

  <!-- Team list and complete button -->
  <div id="team-panel" class="col-xs-12 col-md-5">
    <h2>Team</h2>
    <ul id="team-list" class="list-group"></ul>
    <button type="button" id="team-complete" class="btn btn-success">Team complete</button>
  </div>

  <!-- Statistics column -->
  <div id="statistics-panel" class="col-xs-12 col-md-7" hidden>
    <div class="panel panel-default">
      <div class="panel-heading">Statistics</div>
      <div class="panel-body">
        <p id="statistics-empty">Statistics will appear as soon as the first poll is concluded!</p>
        <table id="statistics-table" class="table table-striped" hidden>
          <thead>
            <tr>
              <th>Enabled</th>
              <th>Name</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody id="statistics-body" data-source-url="<?= htmlspecialchars($statisticsBase, ENT_QUOTES, 'UTF-8') ?>"></tbody>
          <tfoot>
            <tr>
              <td></td>
              <td>
                <?php if ($statisticsBase !== ''): ?>
                <a href="<?= htmlspecialchars($statisticsBase, ENT_QUOTES, 'UTF-8') ?>" target="_blank" rel="noopener noreferrer">
                  Want more?
                </a>
                <?php endif; ?>
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  </div>
</div>

<template id="vote-card-template">
  <div class="card-container">
    <div class="deletable-card">
      <div class="card-flip">
        <div class="card front">
          <div class="inner" data-role="front-inner" hidden><span class="card-label">?</span></div>
        </div>
        <div class="card back">
          <div class="inner"><span class="card-label" data-role="value"></span></div>
        </div>
      </div>
      <div class="delete-member remove selectable" data-action="remove-member" hidden>
        <span class="glyphicon glyphicon-remove"></span>
      </div>
    </div>
    <h2 data-role="name"></h2>
  </div>
</template>

<template id="statistic-row-template">
  <tr>
    <td><input type="checkbox" data-role="enabled"></td>
    <td><a data-role="link" href="#" target="_blank" rel="noopener noreferrer"></a></td>
    <td><span data-role="value" hidden></span></td>
  </tr>
</template>
