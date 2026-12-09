FROM webdevops/php-nginx:8.3-alpine

# Set working directory
WORKDIR /app/eds-package
# Install system dependencies
RUN apk add oniguruma-dev libxml2-dev
# Install PHP extensions
RUN apk update && apk add oniguruma-dev \
&&  docker-php-ext-install pdo_mysql mbstring bcmath ctype fileinfo xml

# Enable Apache mod_rewrite
#RUN a2enmod rewrite

# Install Composer directly without pulling from external image
RUN apk add --no-cache curl git zip unzip
RUN curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer

# Copy existing application directory permissions
COPY --chown=application:application . /app/eds-package

# Install Composer dependencies
RUN git config --global --add safe.directory /app/eds-package
RUN composer install