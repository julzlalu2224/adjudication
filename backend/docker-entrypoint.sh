#!/bin/sh
set -e

cd /var/www/html

# Ensure dependencies exist when running with a mounted volume
if [ ! -d vendor ]; then
    composer install --no-interaction --prefer-dist --no-progress
fi

# Ensure php-fpm workers (www-data) can write to storage & cache. The dirs are
# bind/volume mounts owned by the host/root, so fix ownership + perms on boot.
mkdir -p storage/framework/{cache,sessions,views} storage/logs storage/app/private bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache 2>/dev/null || true
chmod -R 775 storage bootstrap/cache 2>/dev/null || true

# Generate app key if missing
if ! grep -q "^APP_KEY=base64" .env 2>/dev/null; then
    php artisan key:generate --force || true
fi

# Wait for MySQL to be ready
echo "Waiting for database..."
until php -r "try { new PDO('mysql:host=${DB_HOST};port=${DB_PORT}', '${DB_USERNAME}', '${DB_PASSWORD}'); exit(0);} catch (Exception \$e) { exit(1);}" 2>/dev/null; do
    sleep 2
done
echo "Database is up."

# Run migrations, then seed. Seeders are idempotent (firstOrCreate), so this is
# safe to run on every boot — and it correctly re-seeds a fresh database without
# relying on a filesystem marker (which would survive `docker compose down -v`).
# The scheduler container sets SKIP_MIGRATIONS=true so it doesn't race the
# backend container's own migrate/seed on simultaneous boot — the backend
# container is unaffected, since this variable is unset there.
if [ "$SKIP_MIGRATIONS" != "true" ]; then
    php artisan migrate --force
    php artisan db:seed --force
fi

php artisan storage:link || true

exec "$@"
