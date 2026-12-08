<?php defined('SCRUMONLINE') || exit; ?>
<?php
/**
 * Fixed registry of ticketing sources. The view and script names are never
 * derived from user input.
 *
 * @return list<array{id: string, name: string, view: string, script: ?string}>
 */
function scrum_source_registry(): array
{
    return [
        ['id' => 'default', 'name' => 'Default', 'view' => 'default.php', 'script' => null],
        ['id' => 'jira', 'name' => 'JIRA', 'view' => 'jira.php', 'script' => '/js/plugins/jira.js'],
        ['id' => 'github', 'name' => 'Github', 'view' => 'github.php', 'script' => '/js/plugins/github.js'],
        ['id' => 'gitlab', 'name' => 'Gitlab', 'view' => 'gitlab.php', 'script' => '/js/plugins/gitlab.js'],
        ['id' => 'add', 'name' => '+', 'view' => 'add.php', 'script' => null],
    ];
}

/**
 * Resolve the configured plugin names to active sources.
 *
 * Order is always default, configured plugins in config order, add.
 * Names are matched case-insensitively after trimming; unknown and duplicate
 * names are ignored.
 *
 * @param list<string> $plugins
 * @return list<array{id: string, name: string, view: string, script: ?string}>
 */
function scrum_active_sources(array $plugins): array
{
    $registry = [];
    foreach (scrum_source_registry() as $source) {
        $registry[$source['id']] = $source;
    }

    $active = [$registry['default']];
    $seen = ['default' => true, 'add' => true];

    foreach ($plugins as $plugin) {
        if (!is_string($plugin)) {
            continue;
        }

        $id = strtolower(trim($plugin));
        if (!isset($registry[$id]) || isset($seen[$id])) {
            continue;
        }

        $active[] = $registry[$id];
        $seen[$id] = true;
    }

    $active[] = $registry['add'];

    return $active;
}
