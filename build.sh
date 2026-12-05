#!/bin/bash
cd /var/www/html
/usr/local/bin/php ./bin/composer update --no-plugins --no-scripts
/usr/local/bin/php ./bin/composer install --no-plugins --no-scripts
cp src/sample-config.php src/config.php
