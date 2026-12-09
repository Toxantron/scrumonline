<?php
define('SCRUMONLINE', true);

// Basic security headers for the rendered page
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');
header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: http:; connect-src 'self' https: http:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/views/source-registry.php';
require_once __DIR__ . '/router.php';

// Resolve the route
$route = scrum_resolve_route($_SERVER['REQUEST_URI'] ?? '/');
$status = $route['status'];
$page = $route['page'];
$view = $route['view'];
$pageScript = $route['script'];
$title = $route['title'];
$sessionId = $route['sessionId'];
$memberId = $route['memberId'];
$joinId = $route['joinId'];

// Set the status code
http_response_code($status);

// Get plugin scripts
$sources = scrum_active_sources($plugins ?? []);
$pluginScripts = array_filter(array_column($sources, 'script'));

include 'views/layout.php';