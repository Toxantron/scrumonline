<?php defined('SCRUMONLINE') || exit; ?>
<div class="panel panel-default">
  <div class="panel-heading">
    <div class="row">
      <a id="member-topic-link" target="_blank"><h2 id="member-topic" class="col-xs-10"></h2></a>
      <div class="col-xs-2">
        <div id="member-leave" class="leave remove selectable">
          <span class="glyphicon glyphicon-remove"></span>
        </div>
      </div>
    </div>
  </div>
  <div id="member-description" class="panel-body" style="white-space: pre-line"></div>
</div>

<div id="member-error" class="alert alert-danger" style="display: none;"></div>
<div id="member-cards" class="row"></div>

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
    Votes can only be placed during an active poll.That means as long as the master has not started a poll or all votes have been placed, you can not vote!
    When you select a card it is highlighted in red, meaning that you vote is processed by the server. If it was placed successfully the card is highlighted
    green as feedback. Until everyone has placed their vote you can still change it. When the last person votes the poll is closed.
  </p>
</div>