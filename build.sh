#!/bin/bash
cd /var/www/html
composer update --no-plugins --no-scripts
composer install --no-plugins --no-scripts
cp src/sample-config.php src/config.php
