<?php

/**
 * Guard first. Export `scrum_resolve_route(string $requestUri): array`. Normalize
 * with `parse_url($requestUri, PHP_URL_PATH)`, `rawurldecode`, then trim to one
 * leading `/`; ignore query strings.
 *
 * @param string $requestUri
 * @return array{page: string, view: string, script: ?string, title: string, sessionId: ?string, memberId: ?string, joinId: ?string, status: int}
 */
function scrum_resolve_route(string $requestUri): array
{
    // Normalize the URI
    $path = parse_url($requestUri, PHP_URL_PATH);
    $path = rawurldecode($path);
    $path = trim($path, '/');
    
    // Ensure it starts with a single slash
    if ($path !== '') {
        $path = '/' . $path;
    } else {
        $path = '/';
    }
    
    switch ($path) {
        case '/':
        case '/index.php':
            return [
                'page' => 'home',
                'view' => 'home.php',
                'script' => 'home.js',
                'title' => 'Scrum Online',
                'sessionId' => null,
                'memberId' => null,
                'joinId' => null,
                'status' => 200
            ];
            
        case '/sessions':
            return [
                'page' => 'sessions',
                'view' => 'sessions.php',
                'script' => 'sessions.js',
                'title' => 'Active sessions',
                'sessionId' => null,
                'memberId' => null,
                'joinId' => null,
                'status' => 200
            ];
            
        case '/join':
            return [
                'page' => 'join',
                'view' => 'join.php',
                'script' => 'join.js',
                'title' => 'Join session',
                'sessionId' => null,
                'memberId' => null,
                'joinId' => '',
                'status' => 200
            ];
            
        case '/removal':
            return [
                'page' => 'removal',
                'view' => 'removal.php',
                'script' => null,
                'title' => 'Removed from session',
                'sessionId' => null,
                'memberId' => null,
                'joinId' => null,
                'status' => 200
            ];
            
        default:
            // Check if it's a session path
            if (preg_match('/^\/session\/(\d+)$/', $path, $matches)) {
                return [
                    'page' => 'master',
                    'view' => 'master.php',
                    'script' => 'master.js',
                    'title' => 'Session',
                    'sessionId' => $matches[1],
                    'memberId' => null,
                    'joinId' => null,
                    'status' => 200
                ];
            }
            
            // Check if it's a member path
            if (preg_match('/^\/member\/(\d+)\/(\d+)$/', $path, $matches)) {
                return [
                    'page' => 'member',
                    'view' => 'member.php',
                    'script' => 'member.js',
                    'title' => 'Vote',
                    'sessionId' => $matches[1],
                    'memberId' => $matches[2],
                    'joinId' => null,
                    'status' => 200
                ];
            }
            
            // Check if it's a join with ID path
            if (preg_match('/^\/join\/(\d+)$/', $path, $matches)) {
                return [
                    'page' => 'join',
                    'view' => 'join.php',
                    'script' => 'join.js',
                    'title' => 'Join session',
                    'sessionId' => null,
                    'memberId' => null,
                    'joinId' => $matches[1],
                    'status' => 200
                ];
            }
            
            // Default to not-found
            return [
                'page' => 'not-found',
                'view' => 'not-found.php',
                'script' => null,
                'title' => 'Page not found',
                'sessionId' => null,
                'memberId' => null,
                'joinId' => null,
                'status' => 404
            ];
    }
}