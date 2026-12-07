#!/bin/sh
COUNT_LOOPS=0
MAX_LOOPS=120
WAIT_TIME=5

echo "Waiting for database service: checking database '${MYSQL_CHECK_DATABASE}'..."

ROWS=$(mysql -h "${MYSQL_HOST}" -uroot -p"${MYSQL_ROOT_PASSWORD}" "${MYSQL_CHECK_DATABASE}" -e "${MYSQL_CHECK_TABLE}" 2>/dev/null | grep -v ERROR | wc -l)
ROWS="${ROWS:-0}"

while [ "${ROWS}" -eq 0 ]
do
    COUNT_LOOPS=$((COUNT_LOOPS+1))

    echo "Waiting for database connection... (${COUNT_LOOPS}/${MAX_LOOPS})"
    sleep "${WAIT_TIME}"

    ROWS=$(mysql -h "${MYSQL_HOST}" -uroot -p"${MYSQL_ROOT_PASSWORD}" "${MYSQL_CHECK_DATABASE}" -e "${MYSQL_CHECK_TABLE}" 2>/dev/null | grep -v ERROR | wc -l)
    ROWS="${ROWS:-0}"

    if [ "${COUNT_LOOPS}" -gt "${MAX_LOOPS}" ]; then
        # loop limit reached
        echo "No database connection established. Abort."
        exit 1
    fi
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
