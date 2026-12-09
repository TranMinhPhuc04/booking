#!/bin/bash

echo "🔄 Updating eds-package config from source..."

# Step 1: Backup current config
cp config/eds-package.php config/eds-package.php.backup
echo "✅ Backed up current config to eds-package.php.backup"

# Step 2: Publish new config from package
php artisan vendor:publish --provider="Eds\EdsPackage\EdsPackageServiceProvider" --tag="config" --force
echo "✅ Published new config from eds-package"

# Step 3: Apply local customizations
echo "🔧 Applying local customizations..."

# Customize for local environment
sed -i "s|http://localhost:3002|http://127.0.0.1:3000|g" config/eds-package.php
echo "   → Updated user_base_uri to local setup"

# Add more customizations here as needed
# sed -i "s|old_value|new_value|g" config/eds-package.php

# Step 4: Clear config cache
php artisan config:clear
echo "✅ Cleared config cache"

# Step 5: Verify changes
echo ""
echo "📋 Updated config values:"
php artisan tinker --execute="
echo 'user_base_uri: ' . config('eds-package.user_base_uri') . PHP_EOL;
echo 'booking_base_uri: ' . config('eds-package.booking_base_uri') . PHP_EOL;
echo 'admin_base_uri: ' . config('eds-package.admin_base_uri') . PHP_EOL;
"

echo ""
echo "🎉 Config update completed!"
echo "💡 If you need to rollback: cp config/eds-package.php.backup config/eds-package.php"
