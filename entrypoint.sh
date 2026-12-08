#!/bin/sh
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

# check if first run
CONTAINER_ALREADY_STARTED="CONTAINER_ALREADY_STARTED_PLACEHOLDER"
if [ ! -e "${CONTAINER_ALREADY_STARTED}" ]; then
    touch "${CONTAINER_ALREADY_STARTED}"
    echo "Container started first time. Initializing Scrumonline..."
    # wait 
    composer install
    # Use modern Doctrine commands for PHP 8.1+ compatibility
    php vendor/bin/doctrine orm:generate-proxies
    php vendor/bin/doctrine orm:schema-tool:create
fi

echo "Starting web service..."
echo ""
echo "################################################################"
echo "#####                                                      #####"
echo "#####   Scrumonline is now accessible. Have a nice time!   #####"
echo "#####                                                      #####"
echo "################################################################"
/usr/sbin/apache2ctl -D FOREGROUND
