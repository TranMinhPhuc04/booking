

#  FROM komoroot/komobook:eds-package
FROM eyedesign/eds:eds-package


# Set working directory
WORKDIR /app/admin-gateway
ENV WEB_DOCUMENT_ROOT=/app/admin-gateway/public

# Copy existing application directory permissions
COPY --chown=application:application . /app/admin-gateway

# Install Composer dependencies
RUN git config --global --add safe.directory /app/eds-package && git config --global --add safe.directory /app/admin-gateway
RUN composer install
