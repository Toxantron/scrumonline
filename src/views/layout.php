<?php defined('SCRUMONLINE') || exit; ?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <base href="/">
  <meta http-equiv="x-ua-compatible" content="ie=edge">
  <title><?= htmlspecialchars($title ?? 'Scrum Online', ENT_QUOTES, 'UTF-8') ?></title>
  <meta name="description" content="Scrumpoker online is an open source web implementation of planning poker for scrum teams to determine the complexity of stories. It aims to integrate ticketing systems like JIRA, Github or Gitlab.">  
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <link rel="apple-touch-icon" href="apple-touch-icon.png">

  <!-- Style sheets -->
  <link rel="stylesheet" href="/css/bootstrap.min.css">
  <link rel="stylesheet" href="/css/main.css">
  <link rel="stylesheet" href="/css/normalize.css">
  <link rel="stylesheet" href="/css/scrumonline.css">
</head>
<body data-page="<?= htmlspecialchars($page ?? 'home', ENT_QUOTES, 'UTF-8') ?>" 
      data-session-id="<?= htmlspecialchars($sessionId ?? '', ENT_QUOTES, 'UTF-8') ?>" 
      data-member-id="<?= htmlspecialchars($memberId ?? '', ENT_QUOTES, 'UTF-8') ?>" 
      data-join-id="<?= htmlspecialchars($joinId ?? '', ENT_QUOTES, 'UTF-8') ?>">
  
<?php if($layout_switch['enable_fork_banner'] ?? false): ?>
  <!--Github Fork Badge -->
  <div class="github-fork-ribbon-wrapper hidden-xs">
    <div class="github-fork-ribbon">
      <a target="_blank" href="https://github.com/Toxantron/scrumonline" rel="noopener noreferrer">Fork me on GitHub</a>
    </div>
  </div>
<?php endif; ?>

<!-- Top navigation bar -->
<nav class="navbar navbar-inverse navbar-fixed-top">
  <div class="container-fluid navigation">
    <div class="navbar-header">
      <button type="button" id="navbar-toggle" class="navbar-toggle collapsed" aria-controls="navbar" aria-expanded="false">
        <span class="sr-only">Toggle navigation</span>
        <span class="icon-bar"></span>
        <span class="icon-bar"></span>
        <span class="icon-bar"></span>
      </button>
      <a class="navbar-brand" href="/">Scrum Poker</a>
    </div>
    <div id="navbar" class="collapse navbar-collapse">
      <ul class="nav navbar-nav">
        <li><a href="/sessions">Sessions</a></li>
      </ul>
    </div> <!--/.nav-collapse -->
  </div>
</nav>

<!-- Add your site or application content here -->
<main id="main" class="container-fluid main">
  <?php include __DIR__ . '/' . $view; ?>
</main>

<script src="/js/vendor/showdown.min.js"></script>
<script src="/js/vendor/purify.min.js"></script>
<script type="module" src="/js/layout.js"></script>
<?php foreach($pluginScripts ?? [] as $script): ?>
  <script type="module" src="<?= $script ?>"></script>
<?php endforeach; ?>
<?php if(isset($pageScript)): ?>
  <script type="module" src="/js/pages/<?= $pageScript ?>"></script>
<?php endif; ?>

<?php include __DIR__ . '/partials/cookie-notice.php'; ?>
</body>
</html>