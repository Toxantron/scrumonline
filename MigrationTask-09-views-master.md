# Migration Task 09 — Source registry and master shell

**Depends on:** Task 07, Task 08
**Create:** `src/views/source-registry.php`, `src/views/master.php`
**Read first:** `src/templates/master.php`,
`src/views/sources/*.php`, `src/sample-config.php`

## Goal

Add the fixed PHP registry of ticketing sources and the server-rendered master
page shell. The master shell includes every configured source panel.

## Part A — `src/views/source-registry.php`

```php
<?php
defined('SCRUMONLINE') || exit;

function scrum_source_registry(): array
{
    return [
        'default' => [
            'id' => 'default',
            'name' => 'Default',
            'view' => 'default.php',
            'script' => null,
        ],
        'jira' => [
            'id' => 'jira',
            'name' => 'JIRA',
            'view' => 'jira.php',
            'script' => '/js/plugins/jira.js',
        ],
        'github' => [
            'id' => 'github',
            'name' => 'Github',
            'view' => 'github.php',
            'script' => '/js/plugins/github.js',
        ],
        'gitlab' => [
            'id' => 'gitlab',
            'name' => 'Gitlab',
            'view' => 'gitlab.php',
            'script' => '/js/plugins/gitlab.js',
        ],
        'add' => [
            'id' => 'add',
            'name' => '+',
            'view' => 'add.php',
            'script' => null,
        ],
    ];
}

function scrum_active_sources(array $plugins): array
{
    $registry = scrum_source_registry();
    $active = [$registry['default']];
    $seen = ['default' => true];

    foreach ($plugins as $name) {
        $id = strtolower(trim((string) $name));
        if ($id === '' || isset($seen[$id]) || !isset($registry[$id])) {
            continue;
        }
        $seen[$id] = true;
        $active[] = $registry[$id];
    }

    $active[] = $registry['add'];
    return $active;
}
```

Notes:

- `$plugins` in `config.php` contains display names such as `GitHub`, `JIRA`,
  `Gitlab`. Lowercase comparison keeps existing configs working.
- The order follows `$plugins`, with `Default` first and `+` last.
- Unknown and duplicate plugin names are ignored.
- The `view` and `script` values are a fixed server-side map, never user input.

## Part B — `src/views/master.php`

Create the master shell with the exact IDs below. Keep the old Bootstrap grid
and classes.

1. Start with:

   ```php
   <?php
   defined('SCRUMONLINE') || exit;
   $sources = $sources ?? scrum_active_sources($plugins ?? []);
   $activeSourceId = $sources[0]['id'] ?? 'default';
   $sessionId = $sessionId ?? '';
   $joinBase = rtrim((string) ($host ?? ''), '/') . '/join/';
   $statisticsBase = rtrim((string) ($src ?? ''), '/') . '/src/controllers/statistics';
   $e = static fn($value): string => htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
   ?>
   ```

2. Headline row:

   - wipe button `#wipe-session`, `type="button"`, class `btn btn-lg btn-danger wipe`
   - `<h1><span id="session-id"><?= $e($sessionId) ?></span> - <span id="session-name"></span></h1>`
   - stopwatch `#stopwatch` with `00:00`
   - global error alert `#master-error`, `hidden`

3. Poll control:

   ```html
   <ul class="nav nav-tabs" id="source-tabs">
     <?php foreach ($sources as $source): ?>
       <li data-source-id="<?= $e($source['id']) ?>"
           class="<?= $source['id'] === $activeSourceId ? 'active' : '' ?>">
         <a class="selectable" href="#"
            data-action="select-source"><?= $e($source['name']) ?></a>
       </li>
     <?php endforeach; ?>
   </ul>
   ```

   ```html
   <div class="ticketing" id="ticketing">
     <?php foreach ($sources as $source): ?>
       <section class="source-panel"
                data-source-id="<?= $e($source['id']) ?>"
                <?= $source['id'] === $activeSourceId ? '' : 'hidden' ?>>
         <?php include __DIR__ . '/sources/' . $source['view']; ?>
       </section>
     <?php endforeach; ?>
   </div>
   ```

4. Live poll:

   ```html
   <div class="row" id="live-poll" hidden>
     <div class="card-overview" id="vote-cards"></div>
   </div>
   ```

5. Invite column:

   - wrapper `#invite` with
     `data-join-base="<?= $e($joinBase) ?>"`,
     class `hidden-xs hidden-sm col-md-5`
   - heading `Invite members`
   - session id text in a `<strong>`
   - `<img id="join-qr" alt="Join session" title="Join session" hidden>`
     with no `src` attribute
   - `<a id="join-link" href="#"></a>`

6. Team column `#team-panel` (`col-xs-12 col-md-5`):

   - `<ul class="list-group" id="team-list"></ul>`
   - `<button type="button" class="btn btn-success" id="team-complete">Team complete</button>`

7. Statistics column `#statistics-panel` (`col-xs-12 col-md-7`, `hidden`):

   - `#statistics-empty` with the old text
   - `<table class="table table-striped" id="statistics-table" hidden>`
   - `<tbody id="statistics-body" data-source-url="<?= $e($statisticsBase) ?>"></tbody>`
   - move the existing "Want more?" row into `<tfoot>` inside the table

8. Add the templates at the end of the view:

   ```html
   <template id="vote-card-template">
     <div class="card-container">
       <div class="deletable-card">
         <div class="card-flip">
           <div class="card front">
             <div class="inner" data-role="front-inner" hidden>
               <span class="card-label">?</span>
             </div>
           </div>
           <div class="card back">
             <div class="inner">
               <span class="card-label" data-role="value"></span>
             </div>
           </div>
         </div>
         <div class="delete-member remove selectable"
              data-action="remove-member" hidden>
           <span class="glyphicon glyphicon-remove"></span>
         </div>
       </div>
       <h2 data-role="name"></h2>
     </div>
   </template>

   <template id="statistic-row-template">
     <tr>
       <td><input type="checkbox" data-role="enabled"></td>
       <td>
         <a href="#" target="_blank" rel="noopener noreferrer"
            data-role="link"></a>
       </td>
       <td><span data-role="value" hidden></span></td>
     </tr>
   </template>
   ```

9. Keep the grid: invite `hidden-xs hidden-sm col-md-5`, team
   `col-xs-12 col-md-5`, statistics `col-xs-12 col-md-7`.
10. Use `hidden`, not `ng-if`. No Angular attributes.

## Acceptance

- The registry returns `default`, the configured plugins in order, then `add`.
- Duplicates and unknown plugin names are ignored.
- The master shell renders all source panels.
- The first source is `default` and only it is visible.
- The vote and statistic templates exist.
- `#invite` contains the join base URL.
- No Angular attributes or `{{ }}`.

## Verify

```bash
php -l src/views/source-registry.php
php -l src/views/master.php
php -r "define('SCRUMONLINE', true); require 'src/views/source-registry.php'; print_r(array_column(scrum_active_sources(['GitHub','JIRA','Gitlab','JIRA']), 'id'));"
```

The last command should print `default`, `github`, `jira`, `gitlab`, `add`.

## Commit

```text
feat(frontend): add source registry and master shell
```
