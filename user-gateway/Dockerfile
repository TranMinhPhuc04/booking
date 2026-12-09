# FROM komoroot/komobook:eds-package
FROM eyedesign/eds:eds-package
# Set working directory

WORKDIR /app/user-gateway
ENV WEB_DOCUMENT_ROOT=/app/user-gateway/public
# Copy existing application directory permissions
COPY --chown=application:application . /app/user-gateway
# Install Composer dependencies
RUN git config --global --add safe.directory /app/eds-package && git config --global --add safe.directory /app/user-gateway

RUN composer install
