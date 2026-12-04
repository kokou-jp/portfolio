# syntax=docker/dockerfile:1.7
#
# Image de production du backend Laravel (API portfolio).
# Prévue pour Coolify : Base Directory = /backend, Dockerfile = /Dockerfile.
#
# Le conteneur expose Nginx + PHP-FPM sur le port 8080 et sert
# l'application depuis /var/www/html/public.

###############################################################################
# 1. Dépendances Composer (sans les paquets de développement)
###############################################################################
FROM composer:2 AS vendor

WORKDIR /app

# On copie d'abord les fichiers Composer pour profiter du cache Docker :
# cette couche n'est reconstruite que lorsque composer.json/lock changent.
COPY composer.json composer.lock ./

RUN composer install \
    --no-dev \
    --no-interaction \
    --no-progress \
    --prefer-dist \
    --no-scripts \
    --no-autoloader \
    --ignore-platform-reqs

# Le code applicatif (vendor/ et .env sont exclus par .dockerignore).
COPY . .

RUN composer dump-autoload \
    --no-dev \
    --no-interaction \
    --optimize \
    --classmap-authoritative \
    --no-scripts

###############################################################################
# 2. Image d'exécution : PHP-FPM + Nginx + Supervisor
###############################################################################
FROM php:8.4-fpm-alpine AS runtime

ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    COMPOSER_ALLOW_SUPERUSER=1

# Bibliothèques d'exécution.
RUN apk add --no-cache \
        nginx \
        supervisor \
        su-exec \
        curl \
        tzdata \
        icu-libs \
        libjpeg-turbo \
        libpng \
        freetype \
        libxml2 \
        libzip \
        oniguruma \
        libpq

# Dépendances de compilation + extensions PHP.
RUN apk add --no-cache --virtual .build-deps \
        $PHPIZE_DEPS \
        icu-dev \
        libjpeg-turbo-dev \
        libpng-dev \
        freetype-dev \
        libxml2-dev \
        libzip-dev \
        oniguruma-dev \
        postgresql-dev \
    && docker-php-ext-configure gd --with-jpeg --with-freetype \
    && docker-php-ext-install -j"$(nproc)" \
        bcmath \
        gd \
        intl \
        mbstring \
        opcache \
        pcntl \
        pdo \
        pdo_pgsql \
        xml \
        zip \
    && apk del .build-deps \
    && rm -rf /var/cache/apk/*

# Configuration PHP de production.
RUN mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

COPY <<'EOF' /usr/local/etc/php/conf.d/zz-app.ini
expose_php = Off
memory_limit = 256M
upload_max_filesize = 25M
post_max_size = 30M
max_execution_time = 60
max_input_vars = 5000
date.timezone = UTC
EOF

COPY <<'EOF' /usr/local/etc/php/conf.d/zz-opcache.ini
opcache.enable = 1
opcache.enable_cli = 1
opcache.memory_consumption = 256
opcache.interned_strings_buffer = 16
opcache.max_accelerated_files = 20000
opcache.validate_timestamps = 0
opcache.revalidate_freq = 0
opcache.save_comments = 1
EOF

# Configuration Nginx : API Laravel servie depuis public/.
COPY <<'EOF' /etc/nginx/http.d/default.conf
server {
    listen 8080;
    server_name _;

    root /var/www/html/public;
    index index.php;

    charset utf-8;
    client_max_body_size 25m;

    # Compression des réponses JSON (et éventuels assets PHP) : réduit
    # fortement le poids des payloads API sur les connexions mobiles.
    gzip on;
    gzip_comp_level 5;
    gzip_min_length 512;
    gzip_proxied any;
    gzip_vary on;
    gzip_types
        application/json
        application/javascript
        application/xml
        text/css
        text/javascript
        text/plain
        text/xml;

    access_log /dev/stdout;
    error_log  /dev/stderr warn;

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    location ~ \.php$ {
        fastcgi_pass 127.0.0.1:9000;
        fastcgi_index index.php;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        fastcgi_param PATH_INFO $fastcgi_path_info;
        fastcgi_hide_header X-Powered-By;
        fastcgi_read_timeout 60s;
    }

    location ~* \.(?:css|js|mjs|jpg|jpeg|gif|png|svg|ico|webp|avif|woff|woff2|ttf|otf)$ {
        expires 30d;
        access_log off;
        add_header Cache-Control "public";
        try_files $uri =404;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
EOF

# Supervisor démarre PHP-FPM et Nginx dans le même conteneur.
COPY <<'EOF' /etc/supervisord.conf
[supervisord]
nodaemon=true
user=root
logfile=/dev/null
logfile_maxbytes=0
pidfile=/run/supervisord.pid

[program:php-fpm]
command=php-fpm -F
autostart=true
autorestart=true
priority=5
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0

[program:nginx]
command=nginx -g "daemon off;"
autostart=true
autorestart=true
priority=10
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0
EOF

# Script de démarrage : permissions, lien storage et caches Laravel.
COPY <<'EOF' /usr/local/bin/docker-entrypoint
#!/bin/sh
set -eu

cd /var/www/html

# Dossiers runtime de Nginx / Supervisor.
mkdir -p /run/nginx /var/log/nginx

# Dossiers d'écriture (le volume Coolify peut être vide au premier démarrage).
mkdir -p \
    storage/app/private \
    storage/app/public \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    bootstrap/cache

chown -R www-data:www-data storage bootstrap/cache
chmod -R ug+rwX storage bootstrap/cache

# public/storage -> storage/app/public (uploads, CV, médias).
ln -sfn /var/www/html/storage/app/public /var/www/html/public/storage

if [ -z "${APP_KEY:-}" ]; then
    echo "[entrypoint] ATTENTION : APP_KEY n'est pas défini. Générez-le avec 'php artisan key:generate --show' et renseignez-le dans Coolify." >&2
fi

# Les variables d'environnement sont injectées par Coolify au démarrage :
# on reconstruit donc les caches à chaque lancement du conteneur.
su-exec www-data php artisan config:cache
su-exec www-data php artisan view:cache

# Migrations optionnelles (à activer au premier déploiement) :
#   RUN_MIGRATIONS=true
if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
    if [ -z "${DB_HOST:-}" ] && [ -z "${DB_URL:-}" ]; then
        echo "[entrypoint] RUN_MIGRATIONS=true mais aucune base n'est configurée (DB_HOST/DB_URL). Migrations ignorées." >&2
    else
        echo "[entrypoint] Exécution des migrations..."
        su-exec www-data php artisan migrate --force --no-interaction
    fi
fi

# Seeders optionnels (à activer une seule fois, jamais sur chaque redémarrage) :
#   RUN_SEEDERS=true
if [ "${RUN_SEEDERS:-false}" = "true" ]; then
    echo "[entrypoint] Exécution des seeders..."
    su-exec www-data php artisan db:seed --force --no-interaction
fi

exec "$@"
EOF

RUN chmod +x /usr/local/bin/docker-entrypoint

COPY --from=vendor /app /var/www/html

WORKDIR /var/www/html

# Manifeste des packages Laravel (accélère le premier démarrage).
RUN mkdir -p \
        storage/app/private \
        storage/app/public \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
        bootstrap/cache \
    && php artisan package:discover --ansi \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod -R ug+rwX storage bootstrap/cache

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -fsS http://127.0.0.1:8080/up >/dev/null || exit 1

STOPSIGNAL SIGTERM

ENTRYPOINT ["/usr/local/bin/docker-entrypoint"]
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisord.conf"]
