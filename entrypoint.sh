#!/bin/sh
# Abort on any error: starting Apache on top of a failed setup would hide
# the real problem behind a broken app.
set -e

COUNT_LOOPS=0
MAX_LOOPS=120
WAIT_TIME=5

PROBE_ERR=/tmp/mysql-probe.err

# Probe the database by exit status rather than by counting output rows.
# The check is deliberately schema-free: on a first run the schema does not
# exist yet, because this script creates it further down. Gating startup on a
# table that startup itself creates can never succeed.
# --skip-ssl: this is an internal bridge-network check, and the MariaDB client
# shipped by Debian verifies certificates by default, which fails against the
# self-signed CA that MySQL generates on first init.
db_probe() {
    mysql --skip-ssl --connect-timeout=5 \
        -h "${MYSQL_HOST}" -uroot -p"${MYSQL_ROOT_PASSWORD}" \
        "${MYSQL_CHECK_DATABASE}" -e "SELECT 1" \
        >/dev/null 2>"${PROBE_ERR}"
}

# True when the application schema already exists in the database. The
# schema lives in MYSQL_DATABASE (the connection configured for the app).
schema_ready() {
    mysql --skip-ssl --connect-timeout=5 \
        -h "${MYSQL_HOST}" -uroot -p"${MYSQL_ROOT_PASSWORD}" \
        "${MYSQL_DATABASE}" -e "SHOW TABLES LIKE 'sessions'" 2>/dev/null \
        | grep -qx sessions
}

echo "Waiting for database service: checking database '${MYSQL_CHECK_DATABASE}'..."

while ! db_probe
do
    COUNT_LOOPS=$((COUNT_LOOPS+1))

    if [ "${COUNT_LOOPS}" -gt "${MAX_LOOPS}" ]; then
        # loop limit reached
        echo "No database connection established after ${MAX_LOOPS} attempts. Abort."
        echo "Last error: $(cat "${PROBE_ERR}")"
        exit 1
    fi

    echo "Waiting for database connection... (${COUNT_LOOPS}/${MAX_LOOPS}): $(cat "${PROBE_ERR}")"
    sleep "${WAIT_TIME}"
done

echo "Database connection established! Proceeding..."

# A config.php in the config volume (see docker-compose.yml) overrides the
# image-built configuration and survives image rebuilds.
if [ -f /etc/scrumonline/config.php ]; then
    echo "Using configuration from the config volume."
    cp /etc/scrumonline/config.php /var/www/html/src/config.php
fi

# Create the schema only when it is missing. The old first-run marker was
# an unsubstituted template placeholder, so every fresh container re-ran
# the whole setup and orm:schema-tool:create failed against an existing
# schema (the error was swallowed). Checking for a real table also copes
# with pre-populated databases; set -e makes any failure visible.
if schema_ready; then
    echo "Database schema already present. Skipping schema creation."
else
    echo "Initializing Scrumonline: dependencies and schema..."
    composer install
    # Use modern Doctrine commands for PHP 8.1+ compatibility
    php vendor/bin/doctrine orm:schema-tool:create
fi

# The proxy classes live in the container filesystem while the schema lives
# in the database volume, so they must be regenerated on every start: a
# container recreated against an existing schema (e.g. after
# docker compose up --build) would otherwise miss them and die on the
# first lazy proxy load.
php vendor/bin/doctrine orm:generate-proxies

echo "Starting web service..."
echo ""
echo "################################################################"
echo "#####                                                      #####"
echo "#####   Scrumonline is now accessible. Have a nice time!   #####"
echo "#####                                                      #####"
echo "################################################################"
/usr/sbin/apache2ctl -D FOREGROUND
