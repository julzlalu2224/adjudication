# Adjudication Services — Laravel API (PHP-FPM)
FROM php:8.3-fpm-alpine

# System deps + PHP extensions
RUN apk add --no-cache \
        bash git curl libzip-dev libpng-dev oniguruma-dev icu-dev $PHPIZE_DEPS \
    && docker-php-ext-install pdo_mysql bcmath zip gd intl opcache \
    && pecl install redis \
    && docker-php-ext-enable redis \
    && apk del $PHPIZE_DEPS

# Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY . .

# Dependencies are installed by the entrypoint (or provided via the bind-mounted
# host vendor/) so the image build does not depend on network access to packagist
# / GitHub. This keeps `docker compose up --build` reliable on any network.
RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views \
        storage/logs storage/app/public bootstrap/cache \
    && chmod -R 775 storage bootstrap/cache

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 9000
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["php-fpm"]
