FROM php:8.6-apache

# Set PHP configuration for better compatibility
RUN echo "memory_limit = 256M" >> /usr/local/etc/php/php.ini
RUN echo "upload_max_filesize = 64M" >> /usr/local/etc/php/php.ini
RUN echo "post_max_size = 64M" >> /usr/local/etc/php/php.ini
RUN echo "max_execution_time = 300" >> /usr/local/etc/php/php.ini
RUN echo "display_errors = Off" >> /usr/local/etc/php/php.ini
RUN echo "log_errors = On" >> /usr/local/etc/php/php.ini

# propagate environment vars from .env file
ENV MYSQL_HOST $MYSQL_HOST \
    MYSQL_ROOT_PASSWORD $MYSQL_ROOT_PASSWORD \
    MYSQL_DATABASE $MYSQL_DATABASE \
    MYSQL_USER $MYSQL_USER \
    MYSQL_PASSWORD $MYSQL_PASSWORD \
    MYSQL_CHECK_DATABASE $MYSQL_CHECK_DATABASE

# update existing packages / install required packages / cleanup
RUN apt-get -y update \
    && apt-get -y install zip default-mysql-client \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/* \
    && a2enmod rewrite \
    && curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer

# Install the database connection extension; Doctrine uses pdo_mysql and
# neither mysqli nor pcntl is required by the application
RUN docker-php-ext-install pdo_mysql

# Install PHP dependencies before copying the sources so this layer is
# reused when only the application code changes; composer.lock pins the
# resolution and makes the build reproducible
WORKDIR /var/www/html
COPY composer.json composer.lock ./
RUN composer install
# Doctrine proxy generation and schema creation run in the entrypoint: both
# need the live database. The metadata factory asks the connection for the
# database platform while generating the proxy classes, which a build
# container has no way to answer.

#  create vhost
RUN printf "\n\
<VirtualHost *:80> \n\
        DocumentRoot /var/www/html/src \n\
 \n\
        <Directory /var/www/html/src> \n\
           AllowOverride All \n\
           Require all granted  \n\
        </Directory> \n\
 \n\
        ErrorLog \${APACHE_LOG_DIR}/error.log \n\
        CustomLog \${APACHE_LOG_DIR}/access.log combined \n\
</VirtualHost> \n\
" > /etc/apache2/sites-enabled/000-default.conf

# add project specific files
COPY . /var/www/html

# copy sample configuration
RUN cp /var/www/html/src/sample-config.php /var/www/html/src/config.php

# overwrite previous (sample) configuration (redundant definition of $conn feeded by environment)
RUN printf "\n\
\n\
// docker specific database configuration parameters \n\
\$conn = array( \n\
    'dbname' => \$_ENV['MYSQL_DATABASE'], \n\
    'user' => \$_ENV['MYSQL_USER'], \n\
    'password' => \$_ENV['MYSQL_PASSWORD'], \n\
    'host' => \$_ENV['MYSQL_HOST'], \n\
    'driver' => 'pdo_mysql', \n\
    'charset' => 'utf8mb4', \n\
); \n\
 \n\
\$layout_switch = [ \n\
    'enable_fork_banner' => \$_ENV['SCRUMONLINE_ENABLE_FORK_BANNER'], \n\
    'enable_qr_code' => \$_ENV['SCRUMONLINE_ENABLE_QR_CODE'] \n\
]; \n\
 \n\
" >> /var/www/html/src/config.php

# execute entrypoint
# strip CR so a CRLF checkout (Windows, core.autocrlf=true) still runs under sh
RUN sed -i 's/\r$//' /var/www/html/entrypoint.sh \
    && chmod +x /var/www/html/entrypoint.sh
CMD ["/var/www/html/entrypoint.sh"]