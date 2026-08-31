FROM php:8.4-cli-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends libpq-dev libzip-dev unzip git libicu-dev libonig-dev libxml2-dev librdkafka-dev \
    && docker-php-ext-install pdo_pgsql intl opcache mbstring sockets xml \
    && pecl install rdkafka-6.0.5 \
    && docker-php-ext-enable rdkafka \
    && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
ARG SERVICE
WORKDIR /app/services/${SERVICE}
COPY packages /app/packages
COPY services/${SERVICE}/composer.* ./
RUN composer install --no-dev --no-scripts --no-interaction --prefer-dist --optimize-autoloader
COPY services/${SERVICE}/ ./
RUN mkdir -p var && chown -R www-data:www-data var
USER www-data
EXPOSE 8000
CMD ["php", "-S", "0.0.0.0:8000", "-t", "public", "public/index.php"]
