# Deployment

Scrumonline is deployed with Docker. The `docker-compose.yml` in the repository
root starts everything that is needed: the app itself (PHP 8.6 with Apache),
the MySQL database and phpMyAdmin for database administration. There is no
manual PHP, Apache or Composer setup involved.

## Requirements

- Docker with the Compose plugin (`docker compose`)
- On Windows, run all commands inside WSL

## Quick start

1. Clone the repository and change into the directory.
2. Check the credentials in the `.env` file. They configure the database and
   are picked up by both the app and the database container. Change
   `MYSQL_PASSWORD` and `MYSQL_ROOT_PASSWORD` for anything beyond local use.
3. Build and start the stack:

   ```bash
   docker compose up --build -d
   ```

4. Watch the logs until `Scrumonline is now accessible. Have a nice time!`
   appears. On the first run the app container installs the PHP dependencies,
   waits for MySQL and creates the database schema automatically.
5. Open http://localhost:8001

| Service | URL | Purpose |
| --- | --- | --- |
| App | http://localhost:8001 | Scrumonline |
| phpMyAdmin | http://localhost:8000 | Database administration |
| MySQL | localhost:3306 | Database, reachable from the host for tooling |

## Configuration

The app reads its settings from `src/config.php`. The Dockerfile generates that
file from `src/sample-config.php` on every build and appends the database
connection from the environment, so for a standard deployment the `.env` file
is the only configuration you need to touch.

Deployment specific settings - card sets, ticketing plugins, JIRA credentials,
the token salt - live in `src/sample-config.php`. Adjust them before building
the image and rebuild with `docker compose up --build -d`. Set a unique
`$token_salt` for every public deployment.

Note: sessions reference the configured card sets by index. Changing or
reordering the `$cardSets` list affects existing sessions that point at a
removed index. Teams that need individual cards can define a custom deck when
creating a session, so the configured list is mainly a set of defaults.

### Existing databases

Card values, topics and member names are stored as UTF-8. Tables created by
older versions of the app use `utf8mb3`, which cannot store 4-byte characters
such as emoji - voting with such a card then fails with `Incorrect string
value`. Convert an existing database once with:

```bash
docker compose exec db sh -c 'for t in members polls sessions votes; do mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" -e "ALTER TABLE $t CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"; done'
```

Or recreate the database entirely with `docker compose down -v` if the data is
disposable.

## Common operations

```bash
# Stop the stack (keeps the database volume)
docker compose down

# Stop and delete all data, including the database volume
docker compose down -v

# Follow the app log
docker compose logs -f app-web

# Rebuild after pulling changes
docker compose up --build -d

# Run Doctrine CLI commands (schema updates, etc.) inside the app container
docker compose exec app-web php vendor/bin/doctrine <command>
```

After a schema change in the entities, apply it to an existing database volume
with:

```bash
docker compose exec app-web php vendor/bin/doctrine orm:schema-tool:update --force
```