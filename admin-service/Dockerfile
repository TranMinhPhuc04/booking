# FROM komoroot/komobook:eds-package
FROM eyedesign/eds:eds-package
# Set working directory

WORKDIR /app/admin-service
ENV WEB_DOCUMENT_ROOT=/app/admin-service/public
# Copy existing application directory permissions
COPY --chown=application:application . /app/admin-service
# Install Composer dependencies
RUN git config --global --add safe.directory /app/eds-package && git config --global --add safe.directory /app/admin-service
RUN composer install 