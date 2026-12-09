<?php defined('SCRUMONLINE') || exit; ?>
<div class="row">
  <div class="col-md-6 col-md-offset-3 col-sm-8 col-sm-offset-2 col-xs-12">
    <div class="panel panel-default">
      <div class="panel-heading">Join session</div>
      <div class="panel-body">
        <?php
        $joinId = $joinId ?? '';
        include 'partials/join-form.php';
        ?>
      </div>
    </div>        
  </div>
</div>