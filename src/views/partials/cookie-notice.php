<?php defined('SCRUMONLINE') || exit; ?>
<?php
// The documentation link is external and only rendered when a docs base
// ($src) is configured. A relative fallback would 404 because the document
// root is src/, which does not contain the doc/ directory.
$docsBase = rtrim($src ?? '', '/');
$cookieDocsUrl = $docsBase === '' ? '' : $docsBase . '/doc/Cookies.md';
?>
<div id="cookie-notice" class="cookie-notice alert alert-info hidden">
  <p>This website uses cookies to ensure you get the best experience on our website. 
  <?php if ($cookieDocsUrl !== ''): ?>
  <a href="<?= htmlspecialchars($cookieDocsUrl, ENT_QUOTES, 'UTF-8') ?>" target="_blank" rel="noopener noreferrer">Learn more</a>.
  <?php endif; ?></p>
  <button type="button" id="cookie-notice-dismiss" class="btn btn-primary">OK</button>
</div>
