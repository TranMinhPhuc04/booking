<?php

namespace Eds\EdsPackage;

use Eds\EdsPackage\Http\Middleware\ValidateTenant;
use Illuminate\Routing\Router;
use Illuminate\Support\ServiceProvider;

class EdsPackageServiceProvider extends ServiceProvider
{
    /**
     * Bootstrap the application services.
     */
    public function boot(Router $router)
    {
        /*
         * Optional methods to load your package assets
         */
        // $this->loadTranslationsFrom(__DIR__.'/../resources/lang', 'eds-package');
        // $this->loadViewsFrom(__DIR__.'/../resources/views', 'eds-package');
        // $this->loadMigrationsFrom(__DIR__.'/../database/migrations');
        // $this->loadRoutesFrom(__DIR__.'/routes.php');

        if ($this->app->runningInConsole()) {
            $this->publishes([
                __DIR__ . '/../config/config.php' => config_path('eds-package.php'),
            ], 'config');

            // Publishing the views.
            /*$this->publishes([
                __DIR__.'/../resources/views' => resource_path('views/vendor/eds-package'),
            ], 'views');*/

            // Publishing assets.
            /*$this->publishes([
                __DIR__.'/../resources/assets' => public_path('vendor/eds-package'),
            ], 'assets');*/

            // Publishing the translation files.
            /*$this->publishes([
                __DIR__.'/../resources/lang' => resource_path('lang/vendor/eds-package'),
            ], 'lang');*/

            // Registering package commands.
            // $this->commands([]);
        }

        $this->addCustomDatabaseConnection();
    }

    protected function addCustomDatabaseConnection()
    {
        config([
            'database.connections.tenant_manager' => config('eds-package.connection'),
            'multitenancy.landlord_database_connection_name' => config('eds-package.landlord_database_connection_name')
        ]);
    }

    /**
     * Register the application services.
     */
    public function register()
    {
        // Automatically apply the package configuration
        $this->mergeConfigFrom(__DIR__ . '/../config/config.php', 'eds-package');

        // Register the main class to use with the facade
        $this->app->singleton('eds-package', function () {
            return new EdsPackage;
        });
    }
}
