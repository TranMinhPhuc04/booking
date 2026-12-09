#  FROM komoroot/komobook:eds-package
FROM eyedesign/eds:eds-package
# Set working directory
WORKDIR /app/booking-service
ENV WEB_DOCUMENT_ROOT=/app/booking-service/public
# Copy existing application directory permissions
COPY --chown=application:application . /app/booking-service
# Install Composer dependencies
RUN git config --global --add safe.directory /app/eds-package && git config --global --add safe.directory /app/booking-service

RUN composer install
