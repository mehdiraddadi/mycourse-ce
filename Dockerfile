# --- 1. Site React ---
FROM node:22-alpine AS front
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
RUN npm run build

# --- 2. Bibliothèques PHP ---
FROM composer:2 AS vendor
WORKDIR /app
COPY server/composer.json server/composer.lock ./
RUN composer install --no-dev --optimize-autoloader --no-interaction --no-progress --ignore-platform-reqs

# --- 3. Serveur web (Apache + PHP) ---
FROM php:8.3-apache
RUN docker-php-ext-install pdo_mysql \
 && a2enmod headers rewrite \
 && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/php.ini $PHP_INI_DIR/conf.d/zz-premier-envol.ini
COPY docker/apache.conf /etc/apache2/conf-enabled/zz-premier-envol.conf

WORKDIR /var/www/html
COPY --chown=www-data:www-data --from=front /app/dist/ ./
COPY --chown=www-data:www-data --from=vendor /app/vendor ./vendor
COPY --chown=www-data:www-data server/api/index.php server/api/lib.php server/api/mail.php server/api/quota.php server/api/generate.php server/api/catalogue.php server/api/themes.php server/api/admin.php server/api/programme.php server/api/programme_admin.php server/api/programme_ce2.php server/api/programme_cm1.php server/api/programme_cm2.php server/api/.htaccess ./api/
COPY --chown=www-data:www-data docker/config.docker.php ./api/config.php
# Dans Docker, c'est Caddy qui passe en HTTPS : Apache ne redirige pas (sinon boucle, et pas de HTTP en local).
RUN sed -i '/^RewriteCond %{HTTPS}/d; /^RewriteRule \^ https/d' .htaccess

HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD curl -fsS http://localhost/ >/dev/null || exit 1
